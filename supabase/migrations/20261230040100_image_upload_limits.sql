-- What people can upload, and where. The app checks the same things first, to show a
-- message (lib/images/rules.js), but a request can skip the app.

-- Only ordinary pictures. SVG and HTML files can carry code.
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/gif', 'image/webp']
where id in ('avatars', 'banners', 'post-images', 'community-icons', 'community-banners');

update storage.buckets
set file_size_limit = 5 * 1024 * 1024
where id in ('avatars', 'banners', 'community-icons', 'community-banners');

-- The storage service checks those limits for an upload, but not when someone copies a
-- file and gives the copy another type. Every new file goes through this rule. The type
-- or size is missing in the service's first check of some uploads, so that passes here.
create function public.fits_bucket_limits(bucket text, file jsonb)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from storage.buckets
    where id = bucket
      and coalesce(file ->> 'mimetype' = any (allowed_mime_types), true)
      and coalesce((file ->> 'size')::numeric <= file_size_limit, true)
  );
$$;

-- Signed-in people need it for the rule below.
revoke all on function public.fits_bucket_limits(text, jsonb) from public, anon;

create policy "files must fit the limits of their bucket" on storage.objects
  as restrictive for insert to authenticated
  with check (public.fits_bucket_limits(bucket_id, metadata));

-- People can only add images to the folder with their own id. The other buckets for
-- profiles already have this rule.
drop policy "Auth users upload post images" on storage.objects;

create policy "Users upload own post images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- The app has no pictures for communities yet. When it does, they go to a folder with
-- the id of the community, and only the person who created it can add or delete them.
drop policy "Auth users upload community icons" on storage.objects;
drop policy "Auth users upload community banners" on storage.objects;

create policy "Creators upload community images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('community-icons', 'community-banners')
    and exists (
      select 1 from public.communities
      where communities.id::text = (storage.foldername(objects.name))[1]
        and communities.created_by = (select auth.uid())
    )
  );

create policy "Creators delete community images" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('community-icons', 'community-banners')
    and exists (
      select 1 from public.communities
      where communities.id::text = (storage.foldername(objects.name))[1]
        and communities.created_by = (select auth.uid())
    )
  );
