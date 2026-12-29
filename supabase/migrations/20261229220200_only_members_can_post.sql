-- Rules for new posts that only the app checked. Posts that already exist are not
-- affected, also when their author left the community.

create policy "only members can post" on public.posts
  as restrictive for insert to authenticated
  with check (
    exists (
      select 1 from public.community_members
      where community_members.community_id = posts.community_id
        and community_members.user_id = (select auth.uid())
    )
    or exists (
      select 1 from public.communities
      where communities.id = posts.community_id
        and communities.created_by = (select auth.uid())
    )
  );

create policy "a flair belongs to its community" on public.posts
  as restrictive for insert to authenticated
  with check (
    flair_id is null
    or exists (
      select 1 from public.flairs
      where flairs.id = posts.flair_id and flairs.community_id = posts.community_id
    )
  );
