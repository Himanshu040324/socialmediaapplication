-- People can only fill in and change the columns that the app uses. The database fills in the
-- others itself, such as ids and dates. The rules for rows still decide which rows it can be.
revoke all on
  public.comment_votes, public.communities, public.community_members, public.flairs,
  public.notifications, public.profiles, public.votes
from authenticated;

-- Changing a vote is an insert that turns into an update of the same columns.
grant select, insert (post_id, user_id, value), update (post_id, user_id, value), delete
  on public.votes to authenticated;
grant select, insert (comment_id, user_id, value), update (comment_id, user_id, value), delete
  on public.comment_votes to authenticated;

grant select, insert (name, description, created_by), delete
  on public.communities to authenticated;
grant select, insert (community_id, user_id), delete
  on public.community_members to authenticated;
grant select, insert (community_id, name, color), update (name, color), delete
  on public.flairs to authenticated;

-- Who caused a notification stays hidden, as before.
grant
  select (id, user_id, type, post_id, comment_id, community_id, is_read, created_at),
  update (is_read)
  on public.notifications to authenticated;

-- protect_profile_access() makes sure that only admins change a role or a ban.
grant select, update (username, bio, avatar_url, banner_url, role, is_banned, ban_reason)
  on public.profiles to authenticated;

-- These three already had such a list. The app doesn't use the rights that were left.
revoke delete, truncate, references, trigger, maintain
  on public.posts, public.comments from authenticated;
revoke truncate, references, trigger, maintain on public.community_bans from authenticated;

-- The form for a new community says that its name can't be changed later. The app doesn't
-- change anything else about a community either.
drop policy "Users update own community" on public.communities;
