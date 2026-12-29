-- Someone who is banned from a community can't vote on its posts and comments,
-- and can't change or take back the votes they already gave there.

-- The rules below use these two functions, and the app calls them to tell the
-- user why a vote was refused. They only answer for the user who is asking.
create function public.is_banned_from_post(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.posts
    join public.community_bans on community_bans.community_id = posts.community_id
    where posts.id = target_id and community_bans.user_id = auth.uid()
  );
$$;

create function public.is_banned_from_comment(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.comments
    where comments.id = target_id and public.is_banned_from_post(comments.post_id)
  );
$$;

-- "Restrictive" rules come on top of the existing ones instead of adding
-- another way in.
create policy "community bans block new votes" on public.votes
  as restrictive for insert to authenticated
  with check (not public.is_banned_from_post(post_id));

-- `with check` makes a refused update an error instead of silently doing nothing.
create policy "community bans block changed votes" on public.votes
  as restrictive for update to authenticated
  using (true) with check (not public.is_banned_from_post(post_id));

create policy "community bans block removed votes" on public.votes
  as restrictive for delete to authenticated
  using (not public.is_banned_from_post(post_id));

create policy "community bans block new votes" on public.comment_votes
  as restrictive for insert to authenticated
  with check (not public.is_banned_from_comment(comment_id));

create policy "community bans block changed votes" on public.comment_votes
  as restrictive for update to authenticated
  using (true) with check (not public.is_banned_from_comment(comment_id));

create policy "community bans block removed votes" on public.comment_votes
  as restrictive for delete to authenticated
  using (not public.is_banned_from_comment(comment_id));
