-- Limits on how fast and how much one account can write. The app shows the
-- message, but the database counts, because a request can skip the app.

-- When each person last did each action. Only the times that still count are kept,
-- so a row never holds more than the limit. Deleting a comment doesn't change it.
create table public.rate_limits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  recent timestamptz[] not null,
  primary key (user_id, action)
);

-- Only the function below uses this table.
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

-- Refuses a new row when the person already reached the limit. The trigger gives
-- the action, the number allowed and the period.
--
-- The refusal has code PT429, which reaches the app as "429 Too Many Requests".
-- lib/rateLimits.js turns it into a message: `detail` is the action and `hint` is
-- the number of seconds to wait. A refused attempt is not counted.
create function public.enforce_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  limited_action constant text := tg_argv[0];
  max_actions constant integer := tg_argv[1];
  period constant interval := tg_argv[2];
  used timestamptz[];
begin
  -- The Supabase dashboard and server keys have no signed-in user.
  if auth.uid() is null then
    return new;
  end if;

  -- Changing a vote in the app is an insert that turns into an update, which runs
  -- this twice. The last line makes it count once.
  insert into public.rate_limits as limits (user_id, action, recent)
  values (auth.uid(), limited_action, array[now()])
  on conflict (user_id, action) do update
    set recent = array(
      select used_at from unnest(limits.recent) as used_at
      where used_at > now() - period
      order by used_at
    ) || now()
    where tg_op = 'INSERT' or now() <> all (limits.recent)
  returning recent into used;

  if cardinality(used) > max_actions then
    raise exception 'Too many actions: %', limited_action
      using errcode = 'PT429',
        detail = limited_action,
        hint = ceil(extract(epoch from used[1] + period - now()))::text;
  end if;

  return new;
end;
$$;

create trigger limit_posts before insert on public.posts
  for each row execute function public.enforce_rate_limit('post', '5', '1 hour');

create trigger limit_comments before insert on public.comments
  for each row execute function public.enforce_rate_limit('comment', '5', '1 minute');

create trigger limit_votes before insert or update on public.votes
  for each row execute function public.enforce_rate_limit('vote', '30', '1 minute');

create trigger limit_votes before insert or update on public.comment_votes
  for each row execute function public.enforce_rate_limit('vote', '30', '1 minute');

create trigger limit_communities before insert on public.communities
  for each row execute function public.enforce_rate_limit('community', '2', '1 day');

create trigger limit_reports before insert on public.reports
  for each row execute function public.enforce_rate_limit('report', '10', '1 hour');

-- The same numbers as COMMENT_MAX_LENGTH and POST_BODY_MAX_LENGTH in
-- lib/validation.js. Titles already have a limit of 300.
alter table public.comments add constraint comments_body_check
  check (char_length(body) <= 10000);
alter table public.posts add constraint posts_body_check
  check (char_length(body) <= 40000);

-- One comment could notify any number of people. Now only the first 3 people it
-- mentions are notified. The rest of the function works as before.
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

  if post_author is not null and post_author != new.author_id then
    insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
    values (post_author, new.author_id, 'post_comment', new.post_id, new.id);
  end if;

  if new.parent_comment_id is not null then
    select author_id into parent_author from public.comments where id = new.parent_comment_id;

    -- The post's author has already been notified above.
    if parent_author is not null
      and parent_author != new.author_id
      and parent_author != post_author
    then
      insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
      values (parent_author, new.author_id, 'comment_reply', new.post_id, new.id);
    end if;
  end if;

  insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
  select profiles.id, new.author_id, 'mention', new.post_id, new.id
  from (
    select parts[1] as username, min(place) as first_place
    from regexp_matches(new.body, '@([A-Za-z0-9_]+)', 'g') with ordinality as found(parts, place)
    group by parts[1]
  ) as mentions
  join public.profiles on profiles.username = mentions.username
  where profiles.id != new.author_id
  order by mentions.first_place
  limit 3;

  return new;
end;
$$;
