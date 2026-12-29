-- Votes are private: people can only read their own. Everyone still sees the
-- totals in `score`, and get_karma and get_vote_count add them up.

-- "Users manage own votes" lets people read their own.
drop policy "Authenticated users can read votes" on public.votes;

alter policy "comment_votes_select" on public.comment_votes
  to authenticated
  using (user_id = (select auth.uid()));

-- An upvote notification keeps the voter in `actor_id`, so that the same person
-- doesn't cause a second one, but nobody can read that column. The name in the
-- other notifications comes from the comment they are about.
revoke select on public.notifications from anon, authenticated;
grant select (id, user_id, type, post_id, comment_id, is_read, created_at)
  on public.notifications to authenticated;
