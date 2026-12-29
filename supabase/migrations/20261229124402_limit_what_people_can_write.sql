-- The access rules decide which rows people may write, but not which columns.
-- The app only sends the right ones, but a request that skips the app could send
-- anything.

-- Anyone could send a notification to anyone, in any name and without an account.
-- The triggers that create notifications run as the table's owner, so they don't
-- need this rule.
drop policy "Service role can insert notifications" on public.notifications;

-- A community's creator could rewrite other people's posts and comments, and
-- anyone could create a post that was already pinned or dated in the future.
--
-- People may only write the columns listed here. When the app starts saving a new
-- column, add it to the list, or the database answers "permission denied".
revoke insert, update on public.posts, public.comments from anon, authenticated;

grant
  insert (title, body, image_url, link_url, type, community_id, author_id, flair_id),
  update (is_removed, is_pinned)
  on public.posts to authenticated;

grant
  insert (body, post_id, author_id, parent_comment_id),
  update (is_removed)
  on public.comments to authenticated;
