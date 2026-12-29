-- People can delete their own account.
--
-- What happens to everything else is decided by the foreign keys that already exist. The
-- profile, votes, memberships, notifications and spam counters go with the account. Posts,
-- comments, communities and reports stay without the person.

-- The names of deleted accounts, in small letters. Nobody can take one, or old mentions
-- of someone would point at a stranger.
create table public.retired_usernames (
  name text primary key
);

-- The app shows posts of deleted accounts as written by "u/deleted", so nobody can be that.
insert into public.retired_usernames (name) values ('deleted');

-- The bans of deleted accounts, so that deleting an account doesn't lift a ban. The email
-- address is only kept as a hash. The next account with that address gets the bans back,
-- and then they are gone from here.
create table public.kept_bans (
  email_hash text not null,
  -- Empty for a ban from the whole site.
  community_id uuid references public.communities(id) on delete cascade,
  reason text,
  banned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint kept_bans_one_per_place unique nulls not distinct (email_hash, community_id)
);

-- Only the functions below use these tables.
alter table public.retired_usernames enable row level security;
alter table public.kept_bans enable row level security;
revoke all on public.retired_usernames, public.kept_bans from anon, authenticated;

create function public.hash_email(email text)
returns text
language sql
stable
set search_path = ''
as $$
  select encode(sha256(convert_to(lower(email), 'UTF8')), 'hex');
$$;

revoke all on function public.hash_email(text) from public, anon, authenticated;

-- The error is the same one as for a name that somebody has, so the app already knows it.
create function public.reject_retired_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.retired_usernames where name = lower(new.username)) then
    raise exception 'This username belonged to a deleted account' using errcode = '23505';
  end if;

  return new;
end;
$$;

create trigger reject_retired_username_on_insert before insert on public.profiles
  for each row when (new.username is not null)
  execute function public.reject_retired_username();

create trigger reject_retired_username_on_update before update of username on public.profiles
  for each row when (new.username is distinct from old.username)
  execute function public.reject_retired_username();

-- Works as before, and gives a new account the bans that an earlier account with the same
-- email address had when it was deleted.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  site_ban public.kept_bans;
begin
  delete from public.kept_bans
  where email_hash = public.hash_email(new.email) and community_id is null
  returning * into site_ban;

  insert into public.profiles (id, username, is_banned, ban_reason)
  values (
    new.id,
    nullif(new.raw_user_meta_data->>'username', ''),
    site_ban.email_hash is not null,
    site_ban.reason
  )
  on conflict (id) do nothing;

  with community_ban as (
    delete from public.kept_bans
    where email_hash = public.hash_email(new.email)
    returning community_id, banned_by, reason, created_at
  )
  insert into public.community_bans (user_id, community_id, banned_by, reason, created_at)
  select new.id, community_id, banned_by, reason, created_at from community_ban;

  return new;
end;
$$;

-- True for 10 minutes after signing in. The app asks people to sign in again before they
-- delete their account, and this lets the database check that. It also means that a
-- session that was signed out can't be used any more.
create function public.signed_in_recently()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.sessions
    where id = (auth.jwt() ->> 'session_id')::uuid
      and user_id = auth.uid()
      and created_at > now() - interval '10 minutes'
  );
$$;

-- Without an admin, nobody can handle reports or lift a ban.
create function public.is_last_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() and not exists (
    select 1 from public.profiles
    where role = 'admin' and not is_banned and id <> auth.uid()
  );
$$;

-- Deletes the account of the person who calls it, and never another one: that is why it
-- takes no account. It happens completely or not at all. Someone who is banned can do it
-- too, because the ban is kept.
--
-- The app deletes the person's files afterwards. The database keeps a picture for as long
-- as a profile shows it.
create function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.signed_in_recently() then
    raise exception 'Sign in again before you delete your account' using errcode = 'PT403';
  end if;

  -- When the last two admins do this at the same moment, one of them waits here.
  if public.is_platform_admin() then
    perform 1 from public.profiles where role = 'admin' order by id for update;
  end if;
  if public.is_last_admin() then
    raise exception 'The last admin cannot be deleted' using errcode = 'PT409';
  end if;

  -- Bans that are being given right now wait for this lock, so none of them is missed.
  perform 1 from public.profiles where id = auth.uid() for update;

  insert into public.kept_bans (email_hash, community_id, reason, banned_by, created_at)
  select public.hash_email(users.email), bans.community_id, bans.reason, bans.banned_by, bans.created_at
  from auth.users
  cross join lateral (
    select null::uuid as community_id, ban_reason as reason, null::uuid as banned_by, now() as created_at
    from public.profiles
    where profiles.id = users.id and is_banned
    union all
    select community_id, reason, banned_by, created_at
    from public.community_bans
    where user_id = users.id
  ) as bans
  where users.id = auth.uid()
  on conflict on constraint kept_bans_one_per_place do update
    set reason = excluded.reason, banned_by = excluded.banned_by, created_at = excluded.created_at;

  insert into public.retired_usernames (name)
  select lower(username) from public.profiles
  where id = auth.uid() and username is not null
  on conflict do nothing;

  delete from auth.users where id = auth.uid();
end;
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.signed_in_recently() from public, anon;
revoke all on function public.is_last_admin() from public, anon;
revoke all on function public.delete_account() from public, anon;

-- A session works for up to an hour after its account is gone. The other tables refuse a
-- row from an account that doesn't exist, but the storage doesn't look.
create policy "only accounts that exist can upload" on storage.objects
  as restrictive for insert to authenticated
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid())));

create policy "only accounts that exist can replace files" on storage.objects
  as restrictive for update to authenticated
  using (true)
  with check (exists (select 1 from public.profiles where profiles.id = (select auth.uid())));
