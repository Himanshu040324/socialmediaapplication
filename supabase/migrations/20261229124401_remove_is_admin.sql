-- `role` and `is_admin` both said who is an admin, and nothing kept them in step.
-- The app and the access rules only read `role`, so `is_admin` goes away.

-- The same check as before, without the removed column.
create or replace function public.protect_profile_access()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and (new.role, new.is_banned, new.ban_reason)
      is distinct from (old.role, old.is_banned, old.ban_reason)
    and not public.is_platform_admin()
  then
    raise exception 'Only an admin can change role, is_banned or ban_reason'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

-- Its index goes with it.
alter table public.profiles drop column is_admin;
