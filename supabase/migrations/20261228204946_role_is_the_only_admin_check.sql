-- Makes `profiles.role` the only admin check in the database, and stops people
-- from changing their own role or lifting their own ban.

-- True when the signed-in user is an admin. "security definer" lets it read the
-- role directly, so the profiles rules below can use it without looping.
create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Users may edit their own profile row, which includes these three columns.
-- The Supabase dashboard and server keys use other database roles, so they can
-- still change them.
create function public.protect_profile_access()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and (new.role, new.is_admin, new.is_banned) is distinct from (old.role, old.is_admin, old.is_banned)
    and not public.is_platform_admin()
  then
    raise exception 'Only an admin can change role, is_admin or is_banned'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger protect_profile_access
  before update on public.profiles
  for each row execute function public.protect_profile_access();

-- These three rules checked is_admin.
alter policy "communities_admin_delete" on public.communities
  using ((select public.is_platform_admin()));

alter policy "posts_admin_update" on public.posts
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));

alter policy "profiles_admin_update" on public.profiles
  using ((select public.is_platform_admin()));

-- Admins could only see their own profile, so they couldn't list or ban anyone.
create policy "profiles_admin_select" on public.profiles
  for select to authenticated
  using ((select public.is_platform_admin()));
