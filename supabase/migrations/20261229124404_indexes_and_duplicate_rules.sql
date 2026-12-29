-- Postgres doesn't index foreign keys by itself, so these lookups read the whole
-- table every time.
create index comments_post_id_idx on public.comments (post_id, created_at);
create index comments_parent_comment_id_idx on public.comments (parent_comment_id);
create index posts_community_id_idx on public.posts (community_id, created_at desc);
create index posts_author_id_idx on public.posts (author_id, created_at desc);
create index votes_post_id_idx on public.votes (post_id);
create index community_members_community_id_idx on public.community_members (community_id);
create index notifications_post_id_idx on public.notifications (post_id);

-- For the feed: Hot and New, then Top.
create index posts_created_at_idx on public.posts (created_at desc);
create index posts_score_idx on public.posts (score desc, created_at desc);

-- Each of these repeats the start of a unique index on the same table.
drop index public.comment_votes_comment_id_idx;
drop index public.community_bans_community_id_idx;
drop index public.community_members_user_id_idx;

-- Each of these repeats another rule on the same table. With two copies, making
-- one of them stricter would change nothing.
drop policy "users can delete own vote" on public.votes;
drop policy "logged in users can vote" on public.votes;
drop policy "users can update own vote" on public.votes;
drop policy "users can leave communities" on public.community_members;
drop policy "logged in users can manage memberships" on public.community_members;
drop policy "Users can view own profile" on public.profiles;

-- Without this one, only signed-in users can see who joined which community.
drop policy "anyone can read memberships" on public.community_members;
