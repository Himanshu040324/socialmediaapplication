-- A banned account can no longer change anything. The app also keeps banned
-- people out of its pages, but these rules hold for requests that skip the app.
create function public.is_banned_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_banned
  );
$$;

-- A banned admin is no longer an admin, so they can't lift their own ban.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and not is_banned
  );
$$;

-- "Restrictive" rules come on top of the existing ones instead of adding
-- another way in. Give every new table in `public` the same three rules.
do $$
declare
  target text;
begin
  foreach target in array array[
    'public.comment_votes', 'public.comments', 'public.communities',
    'public.community_bans', 'public.community_members', 'public.flairs',
    'public.notifications', 'public.posts', 'public.profiles', 'public.votes',
    'storage.objects'
  ]
  loop
    execute format(
      'create policy "banned users cannot insert" on %s as restrictive for insert to authenticated with check (not (select public.is_banned_user()))',
      target
    );
    -- `with check` makes a refused update an error instead of silently doing nothing.
    execute format(
      'create policy "banned users cannot update" on %s as restrictive for update to authenticated using (true) with check (not (select public.is_banned_user()))',
      target
    );
    execute format(
      'create policy "banned users cannot delete" on %s as restrictive for delete to authenticated using (not (select public.is_banned_user()))',
      target
    );
  end loop;
end;
$$;
