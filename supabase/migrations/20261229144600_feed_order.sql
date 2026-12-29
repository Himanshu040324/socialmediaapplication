-- Lets the feed load a page at a time, in the order of each tab.

-- How high a post is in Hot. Ten times the votes count as much as being 12.5
-- hours (45,000 seconds) newer, like the formula Reddit published. The old one
-- used the current time, so its result changed every minute and couldn't be
-- stored.
--
-- Postgres works this out by itself every time a vote changes the score, and
-- nobody can write it.
alter table public.posts add column hot_rank double precision not null
  generated always as (
    sign(score) * log(greatest(abs(score), 1)::double precision)
      + extract(epoch from created_at at time zone 'UTC')::double precision / 45000
  ) stored;

-- One index per tab. `id` comes last, so two posts never have the same place and
-- the next page can start right after the last post of the previous one.
create index posts_hot_idx on public.posts (hot_rank desc, id desc);
create index posts_new_idx on public.posts (created_at desc, id desc);
create index posts_top_idx on public.posts (score desc, created_at desc, id desc);

-- The same for community pages, which keep removed posts at the end and pinned
-- posts on top. Without these, every page sorts the whole community again.
create index posts_community_hot_idx on public.posts
  (community_id, is_removed, is_pinned desc, hot_rank desc, id desc);
create index posts_community_new_idx on public.posts
  (community_id, is_removed, is_pinned desc, created_at desc, id desc);
create index posts_community_top_idx on public.posts
  (community_id, is_removed, is_pinned desc, score desc, created_at desc, id desc);

-- The new indexes do the work of these.
drop index public.posts_created_at_idx;
drop index public.posts_score_idx;
drop index public.posts_community_id_idx;
drop index public.posts_is_pinned_idx;
