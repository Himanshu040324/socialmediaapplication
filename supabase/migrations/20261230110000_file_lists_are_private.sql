-- Everyone could list all files in these four folders, even without an account. That also
-- showed pictures that nothing uses any more.
--
-- The folders are public, so everyone can still open a picture with its address. That
-- doesn't go through these rules.
drop policy "Public read avatars" on storage.objects;
drop policy "Public read banners" on storage.objects;
drop policy "Public read community icons" on storage.objects;
drop policy "Public read community banners" on storage.objects;

-- To replace or delete a file, people have to be able to see it in the list. "Users list
-- own post images" does the same for pictures in posts.
create policy "Users list own profile images" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('avatars', 'banners')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Creators list community images" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('community-icons', 'community-banners')
    and exists (
      select 1 from public.communities
      where communities.id::text = (storage.foldername(objects.name))[1]
        and communities.created_by = (select auth.uid())
    )
  );
