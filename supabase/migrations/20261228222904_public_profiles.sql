-- Lets signed-in users see the public part of everyone's profile.
--
-- The rules on `profiles` only let people read their own row, because that table
-- also holds each person's role and ban status. This view leaves those columns
-- out and skips the rules on purpose. Never add a private column to it.
create view public.public_profiles
  with (security_invoker = off) as
  select id, username, avatar_url, banner_url, bio, created_at
  from public.profiles;

-- Supabase gives everyone full access to a new view, and a change made through
-- this one would skip the rules as well. Signed-in users may only read it.
revoke all on public.public_profiles from anon, authenticated;
grant select on public.public_profiles to authenticated;
