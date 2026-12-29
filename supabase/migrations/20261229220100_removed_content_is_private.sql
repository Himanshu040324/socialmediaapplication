-- The content of posts and comments can only be read through readable_posts and
-- readable_comments, which leave it out when something was removed (see
-- 20261229210000_readable_content_and_totals.sql).
--
-- When the app starts reading a new column, add it to this list or to the view, or
-- the database answers "permission denied". `select *` no longer works here.
revoke select on public.posts, public.comments from anon, authenticated;

grant select (
  id, title, type, community_id, author_id, flair_id, created_at, edited_at,
  deleted_at, is_removed, is_pinned, score, hot_rank
) on public.posts to anon, authenticated;

grant select (
  id, post_id, author_id, parent_comment_id, created_at, edited_at, deleted_at,
  is_removed, score
) on public.comments to anon, authenticated;

-- People can only list their own images, which uploading and deleting them needs.
-- Showing an image doesn't use this rule, because the bucket is public.
drop policy "Public read post images" on storage.objects;

create policy "Users list own post images" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
