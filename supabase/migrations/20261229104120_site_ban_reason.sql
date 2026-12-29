-- Why an admin banned the account. Only the person and admins can read it: other
-- people see `public_profiles`, which leaves this column out.
alter table public.profiles add column ban_reason text;

-- People may edit their own profile row, so the new column needs the same
-- protection as the ban itself.
create or replace function public.protect_profile_access()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated')
    and (new.role, new.is_admin, new.is_banned, new.ban_reason)
      is distinct from (old.role, old.is_admin, old.is_banned, old.ban_reason)
    and not public.is_platform_admin()
  then
    raise exception 'Only an admin can change role, is_admin, is_banned or ban_reason'
      using errcode = '42501';
  end if;

  return new;
end;
$$;
