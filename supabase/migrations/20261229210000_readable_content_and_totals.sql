-- What the app reads instead of whole tables: the content of posts and comments
-- as the signed-in user may see it, and totals of votes.

-- Posts and comments with the columns of their tables, but `body`, `image_url` and
-- `link_url` are empty when something was removed. Only its author, the community's
-- creator and admins can still read those. The rows stay, because the replies to a
-- removed comment and the numbers still need them.
--
-- Like public_profiles, these views skip the access rules of their tables on
-- purpose. A rule about who may read a post or comment has to be added here too,
-- and so does every new column that the app reads.
--
-- The checks in brackets run once for the whole list instead of once per row.
create view public.readable_posts
  with (security_invoker = off) as
  select
    id, title, type, community_id, author_id, flair_id, created_at, edited_at,
    deleted_at, is_removed, is_pinned, score, hot_rank,
    -- A deleted comment that is only kept for its replies doesn't count.
    (
      select count(*) from public.comments
      where comments.post_id = posts.id and comments.deleted_at is null
    ) as comment_count,
    case when can_read_content then body end as body,
    case when can_read_content then image_url end as image_url,
    case when can_read_content then link_url end as link_url
  from public.posts
  cross join lateral (
    select
      not posts.is_removed
      or posts.author_id = (select auth.uid())
      or posts.community_id in (
        select id from public.communities where created_by = (select auth.uid())
      )
      or (select public.is_platform_admin()) as can_read_content
  ) as access;

create view public.readable_comments
  with (security_invoker = off) as
  select
    id, post_id, author_id, parent_comment_id, created_at, edited_at, deleted_at,
    is_removed, score,
    case when can_read_content then body end as body
  from public.comments
  cross join lateral (
    select
      not comments.is_removed
      or comments.author_id = (select auth.uid())
      or (select community_id from public.posts where posts.id = comments.post_id) in (
        select id from public.communities where created_by = (select auth.uid())
      )
      or (select public.is_platform_admin()) as can_read_content
  ) as access;

-- Supabase gives everyone full access to a new view, and a change made through
-- these would skip the rules as well. Signed-in users may only read them.
revoke all on public.readable_posts, public.readable_comments from anon, authenticated;
grant select on public.readable_posts, public.readable_comments to authenticated;

-- Karma is the sum of all votes on someone's posts, and `score` is that sum for
-- each post.
create function public.get_karma(target_id uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(score), 0) from public.posts where author_id = target_id;
$$;

-- How many votes on posts there are, for the admin dashboard. Nobody else gets a
-- number.
create function public.get_vote_count()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.is_platform_admin() then (select count(*) from public.votes)
  end;
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.get_karma(uuid) from public, anon;
revoke all on function public.get_vote_count() from public, anon;
