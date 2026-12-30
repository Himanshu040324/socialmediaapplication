-- People can block someone. They then no longer see that person's posts and comments, and
-- get no notifications about their comments.
--
-- Nothing changes for the person who was blocked: they see and can do the same as before.
-- Refusing a reply or hiding a profile would tell them. So nothing in the database may
-- behave differently for someone because another person blocked them.

create table public.user_blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_not_yourself check (blocker_id <> blocked_id)
);

-- For deleting an account. Postgres doesn't index foreign keys by itself.
create index user_blocks_blocked_id_idx on public.user_blocks (blocked_id);

alter table public.user_blocks enable row level security;

-- Supabase gives everyone full access to a new table. The database fills in who blocks and
-- when, so nobody can even try to add a block for someone else.
revoke all on public.user_blocks from anon, authenticated;
grant select, insert (blocked_id), delete on public.user_blocks to authenticated;

create policy "Users read own blocks" on public.user_blocks
  for select to authenticated
  using (blocker_id = (select auth.uid()));

create policy "Users add own blocks" on public.user_blocks
  for insert to authenticated
  with check (blocker_id = (select auth.uid()));

create policy "Users remove own blocks" on public.user_blocks
  for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- The same three rules as on every other table (see
-- 20261229084616_banned_users_are_read_only.sql).
create policy "banned users cannot insert" on public.user_blocks
  as restrictive for insert to authenticated
  with check (not (select public.is_banned_user()));

create policy "banned users cannot update" on public.user_blocks
  as restrictive for update to authenticated
  using (true) with check (not (select public.is_banned_user()));

create policy "banned users cannot delete" on public.user_blocks
  as restrictive for delete to authenticated
  using (not (select public.is_banned_user()));

-- Triggers run in the order of their names, so this one is first. It also makes two blocks
-- by the same person wait for each other, which the next one needs to count them.
create trigger limit_blocks before insert on public.user_blocks
  for each row execute function public.enforce_rate_limit('block', '60', '1 hour');

create function public.enforce_block_total()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- The same number as BLOCK_LIMIT in lib/blocks.js.
  block_limit constant integer := 1000;
begin
  -- Blocking someone twice changes nothing, so that is fine with a full list too.
  if (select count(*) from public.user_blocks where blocker_id = new.blocker_id) >= block_limit
    and not exists (
      select 1 from public.user_blocks
      where blocker_id = new.blocker_id and blocked_id = new.blocked_id
    )
  then
    raise exception 'This person has blocked too many people' using errcode = 'PT409';
  end if;

  return new;
end;
$$;

create trigger limit_blocks_total before insert on public.user_blocks
  for each row execute function public.enforce_block_total();

-- The people that the signed-in person has blocked.
--
-- Write `(author_id in (select public.blocked_people())) is true` in an access rule or a
-- view. That runs once for a whole list instead of once per row, and it is false when the
-- author's account was deleted.
create function public.blocked_people()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select blocked_id from public.user_blocks where blocker_id = (select auth.uid());
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.blocked_people() from public, anon;
revoke all on function public.enforce_block_total() from public, anon, authenticated;

-- The two views are the same as in 20261230090000_community_moderators.sql, except for what
-- people have blocked. `can_moderate` is for moderators in their communities and for admins:
-- they still get what they blocked, with `author_is_blocked`, so that the app can close it
-- until they want to see it.
--
-- For everyone else, posts by people they blocked are left out here, and don't count.
create or replace view public.readable_posts
  with (security_invoker = off) as
  select
    id, title, type, community_id, author_id, flair_id, created_at, edited_at,
    deleted_at, is_removed, is_pinned, score, hot_rank,
    (
      select count(*) from public.comments
      where comments.post_id = posts.id
        and comments.deleted_at is null
        and (
          (comments.author_id in (select public.blocked_people())) is not true
          or can_moderate
        )
    ) as comment_count,
    case when can_read_content then body end as body,
    case when can_read_content then image_url end as image_url,
    case when can_read_content then link_url end as link_url,
    author_is_blocked
  from public.posts
  cross join lateral (
    select
      (posts.author_id in (select public.blocked_people())) is true as author_is_blocked,
      posts.community_id in (select public.moderated_communities())
        or (select public.is_platform_admin()) as can_moderate
  ) as viewer
  cross join lateral (
    select
      not posts.is_removed
      or posts.author_id = (select auth.uid())
      or can_moderate as can_read_content
  ) as access
  where not author_is_blocked or can_moderate;

-- A comment by someone they blocked stays here without its text, because other people may
-- have replied to it.
create or replace view public.readable_comments
  with (security_invoker = off) as
  select
    id, post_id, author_id, parent_comment_id, created_at, edited_at, deleted_at,
    is_removed, score,
    case when can_read_content then body end as body,
    author_is_blocked
  from public.comments
  cross join lateral (
    select
      (comments.author_id in (select public.blocked_people())) is true as author_is_blocked,
      (select community_id from public.posts where posts.id = comments.post_id)
        in (select public.moderated_communities())
        or (select public.is_platform_admin()) as can_moderate
  ) as viewer
  cross join lateral (
    select
      (
        not comments.is_removed
        or comments.author_id = (select auth.uid())
        or can_moderate
      )
      and (not author_is_blocked or can_moderate) as can_read_content
  ) as access;

-- Old notifications about someone's comments disappear after blocking that person and come
-- back after unblocking them. Two kinds always stay:
-- - An upvote doesn't say who gave it. If it disappeared, it would.
-- - People have to know that they became a moderator, whoever chose them.
alter policy "Users read own notifications" on public.notifications
  using (
    (select auth.uid()) = user_id
    and (
      type in ('post_upvote', 'moderator_added')
      or (actor_id in (select public.blocked_people())) is not true
    )
  );

-- The same as in 20261230080000_who_gets_notified.sql, except that nobody is notified about
-- a comment by someone they blocked. notify_post_upvote stays as it is, for the reason above.
create or replace function public.notify_on_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_author uuid;
  parent_author uuid;
begin
  select author_id into post_author from public.posts where id = new.post_id;

  if new.parent_comment_id is not null then
    select author_id into parent_author from public.comments where id = new.parent_comment_id;
  end if;

  insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
  select recipients.id, new.author_id, recipients.type, new.post_id, new.id
  from (
    select post_author as id, 'post_comment' as type
    where post_author != new.author_id

    union all

    -- The post's author already gets the one above. There is none when that account was
    -- deleted, and then a comparison with != would never be true.
    select parent_author, 'comment_reply'
    where parent_author != new.author_id and parent_author is distinct from post_author

    union all

    -- The first 3 people that the comment mentions. The same as for usernames, capitals
    -- make no difference. The @ can't be part of an email address (a@john.com) or a link
    -- (site.com/@john), and the name has to end where the word ends.
    --
    -- The two people above already know about this comment, and someone who is banned can't
    -- open it. People who blocked its author still count as one of the 3: otherwise a
    -- fourth person would get a notification because of a block.
    (
      select profiles.id, 'mention'
      from (
        select lower(parts[1]) as username, min(place) as first_place
        from regexp_matches(new.body, '(?<![\w/@])@([A-Za-z0-9_]+)(?![\w@])', 'g')
          with ordinality as found(parts, place)
        group by lower(parts[1])
      ) as mentions
      join public.profiles on lower(profiles.username) = mentions.username
      where profiles.id != new.author_id
        and profiles.id is distinct from post_author
        and profiles.id is distinct from parent_author
        and not profiles.is_banned
      order by mentions.first_place
      limit 3
    )
  ) as recipients
  where not exists (
    select 1 from public.user_blocks
    where blocker_id = recipients.id and blocked_id = new.author_id
  );

  return new;
end;
$$;
