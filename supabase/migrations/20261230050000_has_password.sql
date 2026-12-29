-- Accounts made with Google or GitHub start without a password, and Supabase doesn't
-- tell the app which ones have none. This only answers for the user who is asking.
create function public.has_password()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(encrypted_password, '') <> '' from auth.users where id = auth.uid();
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.has_password() from public, anon;
