-- Rules for names and texts that so far only the app checked.

-- Names that look as if they speak for the site. The list with the names of deleted accounts
-- already keeps a name from being taken.
insert into public.retired_usernames (name) values
  ('admin'), ('admins'), ('administrator'), ('mod'), ('mods'), ('moderator'), ('moderators'),
  ('owner'), ('staff'), ('team'), ('official'), ('support'), ('help'), ('security'),
  ('system'), ('root'),
  ('sma'), ('sma_admin'), ('sma_support'), ('sma_team'), ('sma_official')
on conflict do nothing;

create or replace function public.reject_retired_username()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.retired_usernames where name = lower(new.username)) then
    raise exception 'Nobody can take this username' using errcode = '23505';
  end if;

  return new;
end;
$$;

-- People choose a username once. Links and mentions point at it.
create function public.reject_username_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'A username cannot be changed or removed' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger reject_username_change before update of username on public.profiles
  for each row when (old.username is not null and new.username is distinct from old.username)
  execute function public.reject_username_change();

-- People who sign up with Google or GitHub choose their username on the first page after
-- that. The app shows no other page before they did.
create function public.has_username()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and username is not null
  );
$$;

revoke all on function public.has_username() from public, anon;

create policy "posting needs a username" on public.posts
  as restrictive for insert to authenticated
  with check ((select public.has_username()));

create policy "commenting needs a username" on public.comments
  as restrictive for insert to authenticated
  with check ((select public.has_username()));

create policy "creating a community needs a username" on public.communities
  as restrictive for insert to authenticated
  with check ((select public.has_username()));

-- The same lengths as in the forms.
alter table public.profiles
  add constraint profiles_bio_check check (char_length(bio) <= 160),
  add constraint profiles_ban_reason_check check (char_length(ban_reason) <= 300),
  add constraint profiles_avatar_url_check check (char_length(avatar_url) <= 2048),
  add constraint profiles_banner_url_check check (char_length(banner_url) <= 2048);

alter table public.community_bans
  add constraint community_bans_reason_check check (char_length(reason) <= 300);

-- The form counts a line break as one character, and browsers send it as two.
alter table public.communities
  add constraint communities_description_check
  check (char_length(replace(description, E'\r\n', E'\n')) <= 300);

alter table public.posts
  add constraint posts_title_not_blank check (title ~ '\S'),
  add constraint posts_image_url_check check (char_length(image_url) <= 2048),
  add constraint posts_link_url_check
  check (char_length(link_url) <= 2048 and link_url ~* '^https?://[^\s/]');

alter table public.comments
  add constraint comments_body_not_blank check (body ~ '\S');
