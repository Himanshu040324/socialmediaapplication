-- Everything in the app that comes from the database needs an account. So people without one
-- need no rights at all, whatever the rules for single rows say.
revoke all on all tables in schema public from anon;

-- Supabase opens every new table to them. From now on, a migration has to do that itself.
alter default privileges for role postgres in schema public revoke all on tables from anon;

-- A second lock, for when a right comes back by mistake. These three were for everyone.
alter policy "anyone can read posts" on public.posts to authenticated;
alter policy "anyone can read posts" on public.posts rename to "Users read posts";
alter policy "anyone can read comments" on public.comments to authenticated;
alter policy "anyone can read comments" on public.comments rename to "Users read comments";
alter policy "anyone can read communities" on public.communities to authenticated;
alter policy "anyone can read communities" on public.communities rename to "Users read communities";
