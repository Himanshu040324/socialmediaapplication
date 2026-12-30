-- A community can have moderators besides the person who created it.

-- Only members can be moderators, and the last foreign key keeps it that way: whoever
-- leaves the community stops being one. So does someone who is banned from it, because
-- the ban ends the membership (see remove_banned_member).
create table public.community_moderators (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint community_moderators_one_per_person unique (user_id, community_id),
  constraint community_moderators_are_members foreign key (user_id, community_id)
    references public.community_members (user_id, community_id) on delete cascade
);

create index community_moderators_community_id_idx on public.community_moderators (community_id);

alter table public.community_moderators enable row level security;

-- Signed-in people can see who moderates, but not who added them. Nobody can write here:
-- add_moderator and remove_moderator below are the only way. Without permission to write,
-- the three "banned users cannot" rules that other tables have would do nothing.
revoke all on public.community_moderators from anon, authenticated;
grant select (id, community_id, user_id, created_at)
  on public.community_moderators to authenticated;

create policy "Users see who moderates" on public.community_moderators
  for select to authenticated using (true);

-- The rule for who moderates which community: the person who created it, and the ones who
-- were made a moderator. Everything that depends on it asks one of the two functions below,
-- so change it only here.
create view public.all_moderators
  with (security_invoker = off) as
  select id as community_id, created_by as user_id
  from public.communities
  where created_by is not null
  union all
  select community_id, user_id from public.community_moderators;

-- Only the functions below use this view.
revoke all on public.all_moderators from anon, authenticated;

-- Without this, finding the communities that someone created reads all of them.
create index communities_created_by_idx on public.communities (created_by);

-- The communities where the signed-in person may moderate. Someone who is banned from sma
-- moderates nothing.
--
-- Write `community_id in (select public.moderated_communities())` in an access rule or a
-- view. That runs once for a whole list instead of once per row.
create function public.moderated_communities()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select community_id from public.all_moderators
  where user_id = auth.uid() and not public.is_banned_user();
$$;

-- The same for one community. The app calls this one.
create function public.moderates_community(target_community uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.all_moderators
    where community_id = target_community and user_id = auth.uid()
  ) and not public.is_banned_user();
$$;

-- Moderators can ban everyone except the creator, each other and admins. The creator can
-- also ban a moderator, who then loses the role.
create function public.can_ban_from_community(target_community uuid, target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.communities
    where id = target_community
      and public.moderates_community(id)
      and created_by is distinct from target_user
      and (
        created_by = auth.uid()
        or not exists (
          select 1 from public.community_moderators
          where community_id = target_community and user_id = target_user
          union all
          select 1 from public.profiles
          where id = target_user and role = 'admin'
        )
      )
  );
$$;

-- Moderators can't choose other moderators. Admins can, in every community, because some
-- communities have no creator any more.
create function public.can_manage_moderators(target_community uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() or (
    not public.is_banned_user()
    and exists (
      select 1 from public.communities
      where id = target_community and created_by = auth.uid()
    )
  );
$$;

-- The community of a notification that isn't about a post.
alter table public.notifications
  add column community_id uuid references public.communities (id) on delete cascade;

grant select (community_id) on public.notifications to authenticated;

create index notifications_community_id_idx on public.notifications (community_id)
  where community_id is not null;

-- Makes a member a moderator and tells them. When that isn't possible, the error's
-- `detail` says why, and lib/moderators.js turns it into a message.
create function public.add_moderator(target_community uuid, target_username text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  -- The same number as MODERATOR_LIMIT in lib/moderators.js.
  moderator_limit constant integer := 20;
  creator uuid;
  target_user uuid;
  refusal text;
begin
  if not public.can_manage_moderators(target_community) then
    raise exception 'You cannot choose moderators here' using errcode = '42501';
  end if;

  -- When two people do this at the same moment, one of them waits here.
  select created_by into creator from public.communities
  where id = target_community
  for no key update;

  if not found then
    raise exception 'This community no longer exists' using errcode = 'PT404';
  end if;

  select id into target_user from public.profiles
  where lower(username) = lower(target_username);

  refusal := case
    when target_user is null then 'unknown'
    when target_user = creator then 'creator'
    when exists (
      select 1 from public.community_moderators
      where community_id = target_community and user_id = target_user
    ) then 'moderator'
    when target_user = auth.uid() then 'yourself'
    when exists (
      select 1 from public.community_bans
      where community_id = target_community and user_id = target_user
    ) then 'banned'
    when exists (
      select 1 from public.profiles where id = target_user and is_banned
    ) then 'unavailable'
    when not exists (
      select 1 from public.community_members
      where community_id = target_community and user_id = target_user
    ) then 'not_member'
    when (
      select count(*) from public.community_moderators where community_id = target_community
    ) >= moderator_limit then 'full'
  end;

  if refusal is not null then
    raise exception 'This person cannot become a moderator: %', refusal
      using errcode = 'PT409', detail = refusal;
  end if;

  insert into public.community_moderators (community_id, user_id, added_by)
  values (target_community, target_user, auth.uid());

  insert into public.notifications (user_id, actor_id, type, community_id)
  values (target_user, auth.uid(), 'moderator_added', target_community);
end;
$$;

-- Ends someone's role as a moderator. Moderators can only do this to themselves.
create function public.remove_moderator(target_community uuid, target_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_banned_user() or not (
    target_user is not distinct from auth.uid()
    or public.can_manage_moderators(target_community)
  ) then
    raise exception 'You cannot remove this moderator' using errcode = '42501';
  end if;

  delete from public.community_moderators
  where community_id = target_community and user_id = target_user;

  if not found then
    raise exception 'This person is not a moderator here' using errcode = 'PT404';
  end if;
end;
$$;

-- Each one sends a notification.
create trigger limit_moderators before insert on public.community_moderators
  for each row execute function public.enforce_rate_limit('moderator', '10', '1 hour');

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.moderated_communities() from public, anon;
revoke all on function public.moderates_community(uuid) from public, anon;
revoke all on function public.can_ban_from_community(uuid, uuid) from public, anon;
revoke all on function public.can_manage_moderators(uuid) from public, anon, authenticated;
revoke all on function public.add_moderator(uuid, text) from public, anon;
revoke all on function public.remove_moderator(uuid, uuid) from public, anon;

-- The rules below only allowed the person who created the community.

alter policy "posts_mod_update" on public.posts
  to authenticated
  using (community_id in (select public.moderated_communities()))
  with check (community_id in (select public.moderated_communities()));

alter policy "comments_mod_update" on public.comments
  to authenticated
  using (
    (select community_id from public.posts where posts.id = comments.post_id)
      in (select public.moderated_communities())
  )
  with check (
    (select community_id from public.posts where posts.id = comments.post_id)
      in (select public.moderated_communities())
  );

alter policy "flairs_insert" on public.flairs
  to authenticated
  with check (community_id in (select public.moderated_communities()));

alter policy "flairs_update" on public.flairs
  to authenticated
  using (community_id in (select public.moderated_communities()));

alter policy "flairs_delete" on public.flairs
  to authenticated
  using (community_id in (select public.moderated_communities()));

alter policy "community_bans_select" on public.community_bans
  using (
    user_id = (select auth.uid())
    or (select public.is_platform_admin())
    or community_id in (select public.moderated_communities())
  );

alter policy "community_bans_insert" on public.community_bans
  to authenticated
  with check (
    banned_by = (select auth.uid())
    and public.can_ban_from_community(community_id, user_id)
  );

-- `banned_by` stays the person who gave the ban when another moderator changes the
-- reason, so the database fills it in.
alter table public.community_bans alter column banned_by set default auth.uid();

alter policy "community_bans_update" on public.community_bans
  using (community_id in (select public.moderated_communities()))
  with check (public.can_ban_from_community(community_id, user_id));

alter policy "community_bans_delete" on public.community_bans
  to authenticated
  using (community_id in (select public.moderated_communities()));

-- Admins can review every report. Moderators can review the ones from their communities,
-- except those about their own content.
create or replace function public.can_review_reports(target_community uuid, target_author uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() or (
    target_author is distinct from auth.uid()
    and public.moderates_community(target_community)
  );
$$;

-- The two views are the same as in 20261229210000_readable_content_and_totals.sql, except
-- that every moderator can read what was removed.
create or replace view public.readable_posts
  with (security_invoker = off) as
  select
    id, title, type, community_id, author_id, flair_id, created_at, edited_at,
    deleted_at, is_removed, is_pinned, score, hot_rank,
    (
      select count(*) from public.comments
      where comments.post_id = posts.id and comments.deleted_at is null
    ) as comment_count,
    case when can_read_content then body end as body,
    case when can_read_content then image_url end as image_url,
    case when can_read_content then link_url end as link_url
  from public.posts
  cross join lateral (
    select
      not posts.is_removed
      or posts.author_id = (select auth.uid())
      or posts.community_id in (select public.moderated_communities())
      or (select public.is_platform_admin()) as can_read_content
  ) as access;

create or replace view public.readable_comments
  with (security_invoker = off) as
  select
    id, post_id, author_id, parent_comment_id, created_at, edited_at, deleted_at,
    is_removed, score,
    case when can_read_content then body end as body
  from public.comments
  cross join lateral (
    select
      not comments.is_removed
      or comments.author_id = (select auth.uid())
      or (select community_id from public.posts where posts.id = comments.post_id)
        in (select public.moderated_communities())
      or (select public.is_platform_admin()) as can_read_content
  ) as access;
