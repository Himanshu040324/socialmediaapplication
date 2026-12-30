-- Posts that people save to read later. Each person sees only their own: nobody can find
-- out who saved a post, or how many people did.
create table public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

-- For the list, last saved first. `post_id` comes last, so two posts never have the same
-- place and the next page can start right after the last post of the previous one.
create index bookmarks_newest_idx on public.bookmarks (user_id, created_at desc, post_id desc);

-- For deleting a community with its posts. Postgres doesn't index foreign keys by itself.
create index bookmarks_post_id_idx on public.bookmarks (post_id);

alter table public.bookmarks enable row level security;

-- Supabase gives everyone full access to a new table. The database sets the time itself.
revoke all on public.bookmarks from anon, authenticated;
grant select, insert (user_id, post_id), delete on public.bookmarks to authenticated;

create policy "Users read own bookmarks" on public.bookmarks
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users add own bookmarks" on public.bookmarks
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users remove own bookmarks" on public.bookmarks
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- The same three rules as on every other table (see
-- 20261229084616_banned_users_are_read_only.sql).
create policy "banned users cannot insert" on public.bookmarks
  as restrictive for insert to authenticated
  with check (not (select public.is_banned_user()));

create policy "banned users cannot update" on public.bookmarks
  as restrictive for update to authenticated
  using (true) with check (not (select public.is_banned_user()));

create policy "banned users cannot delete" on public.bookmarks
  as restrictive for delete to authenticated
  using (not (select public.is_banned_user()));

-- As many as votes. Without a limit, a script could save every post there is.
create trigger limit_bookmarks before insert on public.bookmarks
  for each row execute function public.enforce_rate_limit('bookmark', '30', '1 minute');
