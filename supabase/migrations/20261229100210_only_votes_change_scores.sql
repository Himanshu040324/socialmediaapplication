-- Only votes decide the score of a post or comment.

-- Voters may not edit posts or comments, so when these ran with the voter's own
-- permissions the score was left unchanged without an error. `security definer`
-- runs them with the permissions of the function's owner instead.
create or replace function public.update_post_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set score = score + new.value where id = new.post_id;
  elsif tg_op = 'UPDATE' then
    update public.posts set score = score - old.value + new.value where id = new.post_id;
  else
    update public.posts set score = score - old.value where id = old.post_id;
  end if;

  return null;
end;
$$;

create or replace function public.update_comment_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.comments set score = score + new.value where id = new.comment_id;
  elsif tg_op = 'UPDATE' then
    update public.comments set score = score - old.value + new.value where id = new.comment_id;
  else
    update public.comments set score = score - old.value where id = old.comment_id;
  end if;

  return null;
end;
$$;

-- Corrects the existing scores once. The lock makes new votes wait until the
-- recount is done, so none of them is missed or counted twice.
do $$
begin
  lock table public.votes, public.comment_votes in share row exclusive mode;

  update public.posts
  set score = counted.total
  from (
    select posts.id, coalesce(sum(votes.value), 0) as total
    from public.posts
    left join public.votes on votes.post_id = posts.id
    group by posts.id
  ) as counted
  where posts.id = counted.id and posts.score <> counted.total;

  update public.comments
  set score = counted.total
  from (
    select comments.id, coalesce(sum(comment_votes.value), 0) as total
    from public.comments
    left join public.comment_votes on comment_votes.comment_id = comments.id
    group by comments.id
  ) as counted
  where comments.id = counted.id and comments.score <> counted.total;
end;
$$;

-- People may create posts and comments, and moderators may edit them, but their
-- requests may not set a score. The two functions above run as their owner, so
-- this does not stop them.
create function public.protect_score()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'Only votes can change a score'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger protect_score_on_insert before insert on public.posts
  for each row when (new.score <> 0)
  execute function public.protect_score();

create trigger protect_score_on_update before update on public.posts
  for each row when (new.score <> old.score)
  execute function public.protect_score();

create trigger protect_score_on_insert before insert on public.comments
  for each row when (new.score <> 0)
  execute function public.protect_score();

create trigger protect_score_on_update before update on public.comments
  for each row when (new.score <> old.score)
  execute function public.protect_score();

-- Moving a vote would leave its point behind on the first post. This is a trigger
-- because the app's upsert also writes `post_id`, so taking away the permission to
-- update that column would block ordinary votes as well.
create function public.reject_moved_vote()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'A vote cannot be moved'
    using errcode = '42501';
end;
$$;

create trigger reject_moved_vote before update on public.votes
  for each row when (new.post_id <> old.post_id)
  execute function public.reject_moved_vote();

create trigger reject_moved_vote before update on public.comment_votes
  for each row when (new.comment_id <> old.comment_id)
  execute function public.reject_moved_vote();
