-- Shows who can read and change profiles, posts and communities, and what runs
-- in the database when someone signs up. It only reads.
--
-- Run it from the project folder:
--   npx supabase@2 db query --linked -f supabase/snippets/check_auth_rules.sql

select 'policy' as kind, tablename || ': ' || policyname as name, cmd || ' | ' || coalesce(qual, '') || ' | ' || coalesce(with_check, '') as detail
from pg_policies where schemaname = 'public' and tablename in ('profiles', 'posts', 'communities')
union all
select 'rls enabled', relname, relrowsecurity::text from pg_class
where oid in ('public.profiles'::regclass, 'public.posts'::regclass, 'public.communities'::regclass)
union all
select 'trigger', tgname, pg_get_triggerdef(oid) from pg_trigger
where not tgisinternal and tgrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
union all
select 'function', proname, prosrc from pg_proc
where pronamespace = 'public'::regnamespace and prosrc ~* 'is_admin|role|profiles'
union all
select 'index', indexname, indexdef from pg_indexes where schemaname = 'public' and tablename = 'profiles'
union all
select 'column update', column_name, grantee from information_schema.column_privileges
where table_schema = 'public' and table_name = 'profiles' and privilege_type = 'UPDATE';
