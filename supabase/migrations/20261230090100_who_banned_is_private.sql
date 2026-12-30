-- A ban says who gave it. While only the creator could ban people, that was no secret, but
-- now it would show the banned person which moderator it was. Nobody can read `banned_by`
-- any more, and nobody can write it: the database fills it in.
revoke select, insert, update on public.community_bans from anon, authenticated;

grant
  select (id, community_id, user_id, reason, created_at),
  insert (community_id, user_id, reason),
  update (community_id, user_id, reason)
  on public.community_bans to authenticated;
