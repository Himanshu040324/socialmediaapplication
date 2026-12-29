-- Rules that only the app checked, or that nothing checked.

-- An account without a profile can't post, comment, vote or join. It is asked to
-- choose a username the next time it signs in.
insert into public.profiles (id, created_at)
select id, created_at from auth.users
on conflict (id) do nothing;

-- Newest first puts rows without a date at the top.
alter table public.profiles alter column created_at set not null;
alter table public.communities alter column created_at set not null;
alter table public.community_members alter column created_at set not null;
alter table public.posts alter column created_at set not null;
alter table public.comments alter column created_at set not null;
alter table public.votes alter column created_at set not null;

-- The same rule as getNameError in lib/validation.js. Names from before that rule
-- get an underscore for every character that isn't allowed.
update public.profiles
set username = regexp_replace(username, '[^A-Za-z0-9_]', '_', 'g')
where username !~ '^[A-Za-z0-9_]{3,30}$';

alter table public.profiles add constraint profiles_username_check
  check (username ~ '^[A-Za-z0-9_]{3,30}$');

alter table public.communities add constraint communities_name_check
  check (name ~ '^[A-Za-z0-9_]{3,30}$');

-- c/Gaming and c/gaming can't both exist. Usernames already work this way.
create unique index communities_name_unique on public.communities (lower(name));

-- Only image posts have an image, and only link posts have a link.
alter table public.posts
  add constraint posts_title_check check (char_length(title) between 1 and 300),
  add constraint posts_content_check check (
    (image_url is not null) = (type = 'image')
    and (link_url is not null) = (type = 'link')
  );

-- Deleting the account of the person who gave a ban used to lift the ban.
alter table public.community_bans
  alter column banned_by drop not null,
  drop constraint community_bans_banned_by_fkey,
  add constraint community_bans_banned_by_fkey
    foreign key (banned_by) references public.profiles(id) on delete set null;
