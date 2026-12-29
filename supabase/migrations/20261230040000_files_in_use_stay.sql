-- The app deletes a picture when nothing uses it any more. This rule makes sure that
-- a mistake there, or a request that skips the app, can't delete one that is in use.

-- Whether a post, profile, community or open report shows this file. An address ends
-- with the bucket and the name of the file. A space is the only character in a name
-- that looks different in an address.
create function public.is_file_in_use(bucket text, file_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with file as (select '/' || bucket || '/' || replace(file_name, ' ', '%20') as address)
  select exists (
      select 1 from public.profiles, file
      where strpos(avatar_url, address) > 0 or strpos(banner_url, address) > 0
    )
    or exists (
      select 1 from public.communities, file
      where strpos(avatar_url, address) > 0 or strpos(banner_url, address) > 0
    )
    or exists (
      select 1 from public.posts, file where strpos(image_url, address) > 0
    )
    or exists (
      select 1 from public.reports, file
      where status = 'open' and strpos(image_url, address) > 0
    );
$$;

-- Signed-in people need it for the rule below.
revoke all on function public.is_file_in_use(text, text) from public, anon;

create policy "files in use cannot be deleted" on storage.objects
  as restrictive for delete to authenticated
  using (not public.is_file_in_use(bucket_id, name));

-- Photos from a phone are often larger than the 5 MB that this was.
update storage.buckets set file_size_limit = 10 * 1024 * 1024 where id = 'post-images';
