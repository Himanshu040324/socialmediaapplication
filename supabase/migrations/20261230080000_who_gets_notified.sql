-- Who gets a notification, and about what. The two functions run as before, except for the
-- changes that their comments explain.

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

    -- The post's author has already been notified above. There is none when that account was
    -- deleted, and then a comparison with != would never be true.
    if parent_author is not null
      and parent_author != new.author_id
      and parent_author is distinct from post_author
    then
      insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
      values (parent_author, new.author_id, 'comment_reply', new.post_id, new.id);
    end if;
  end if;

  -- The first 3 people that the comment mentions. The same as for usernames, capitals make
  -- no difference. The @ can't be part of an email address (a@john.com) or a link
  -- (site.com/@john), and the name has to end where the word ends.
  --
  -- The two people above already know about this comment, and someone who is banned can't
  -- open it.
  insert into public.notifications (user_id, actor_id, type, post_id, comment_id)
  select profiles.id, new.author_id, 'mention', new.post_id, new.id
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
  limit 3;

  return new;
end;
$$;

-- Works as before. `set search_path` is new: a function with extra rights should not look
-- for its tables in places that the caller can choose.
create or replace function public.notify_post_upvote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  post_author uuid;
begin
  if new.value != 1 then
    return new;
  end if;

  select author_id into post_author from public.posts where id = new.post_id;

  if post_author is null or post_author = new.user_id then
    return new;
  end if;

  -- Taking an upvote back and giving it again doesn't notify twice.
  if not exists (
    select 1 from public.notifications
    where type = 'post_upvote' and post_id = new.post_id and actor_id = new.user_id
  ) then
    insert into public.notifications (user_id, actor_id, type, post_id)
    values (post_author, new.user_id, 'post_upvote', new.post_id);
  end if;

  return new;
end;
$$;
