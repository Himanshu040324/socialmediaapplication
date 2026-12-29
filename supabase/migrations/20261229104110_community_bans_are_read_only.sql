-- Someone who is banned from a community can still read it, but can't post,
-- comment or join. Voting is already blocked.

create function public.is_banned_from_community(target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.community_bans
    where community_id = target_id and user_id = auth.uid()
  );
$$;

create policy "community bans block new posts" on public.posts
  as restrictive for insert to authenticated
  with check (not public.is_banned_from_community(community_id));

create policy "community bans block new comments" on public.comments
  as restrictive for insert to authenticated
  with check (not public.is_banned_from_post(post_id));

create policy "community bans block joining" on public.community_members
  as restrictive for insert to authenticated
  with check (not public.is_banned_from_community(community_id));

-- People may only remove their own membership, so the creator's attempt to remove
-- a banned member was skipped without an error. Now the ban itself does it.
create function public.remove_banned_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.community_members
  where community_id = new.community_id and user_id = new.user_id;

  return null;
end;
$$;

create trigger remove_banned_member
  after insert or update on public.community_bans
  for each row execute function public.remove_banned_member();

-- Points at the profile, like the other tables do, so that a list of bans can
-- include the usernames.
alter table public.community_bans
  drop constraint community_bans_user_id_fkey,
  add constraint community_bans_user_id_fkey
    foreign key (user_id) references public.profiles(id) on delete cascade;

-- Lets a creator ban someone again or change the reason.
create policy "community_bans_update" on public.community_bans
  for update to authenticated
  using (exists (
    select 1 from public.communities
    where communities.id = community_bans.community_id
      and communities.created_by = (select auth.uid())
  ))
  with check (
    banned_by = (select auth.uid())
    and exists (
      select 1 from public.communities
      where communities.id = community_bans.community_id
        and communities.created_by = (select auth.uid())
    )
  );

-- Any signed-in user could look up who is banned and why. Now only the banned
-- person, the community's creator and admins can.
drop policy "community_bans_select" on public.community_bans;

create policy "community_bans_select" on public.community_bans
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_platform_admin())
    or exists (
      select 1 from public.communities
      where communities.id = community_bans.community_id
        and communities.created_by = (select auth.uid())
    )
  );
