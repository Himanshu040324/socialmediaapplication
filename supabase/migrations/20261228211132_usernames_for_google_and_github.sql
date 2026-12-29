-- Google and GitHub accounts now start without a username, and the app asks them
-- to choose one after their first sign-in. They used to get the first part of
-- their email address, and could not sign in at all when that name was taken.
--
-- Accounts from the sign-up form keep the name they typed. If it is taken, their
-- sign-up is still refused so they can pick another.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, nullif(new.raw_user_meta_data->>'username', ''))
  on conflict (id) do nothing;

  return new;
end;
$$;
