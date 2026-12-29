-- The database as it was before the other migrations in this folder. Together they build the
-- whole database in an empty Supabase project.
--
-- It was made in the Supabase dashboard and only written down here on 2026-12-30. The live
-- project has had this version all along, so this file never runs there.
--
-- Some rules and functions here are replaced by later migrations. They are kept as they
-- were, because those migrations change or remove them by name.

-- What Supabase's roles may do with everything that is created here from now on. The access
-- rules below decide which rows they get. Older Supabase projects start with this, but newer
-- ones may not, and the later migrations expect it.
alter default privileges for role postgres in schema public
  grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to postgres, anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant all on functions to postgres, anon, authenticated, service_role;

-- Tables

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  full_name text,
  avatar_url text,
  bio text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz default now(),
  banner_url text,
  is_admin boolean not null default false,
  is_banned boolean not null default false
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  banner_url text,
  avatar_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz default now()
);

-- This table was called "memberships" before, which its constraints still show.
create table public.community_members (
  id uuid default gen_random_uuid(),
  user_id uuid not null,
  community_id uuid not null,
  created_at timestamptz default now(),
  constraint memberships_pkey primary key (id),
  constraint memberships_user_id_community_id_key unique (user_id, community_id),
  constraint memberships_user_id_fkey
    foreign key (user_id) references public.profiles (id) on delete cascade,
  constraint memberships_community_id_fkey
    foreign key (community_id) references public.communities (id) on delete cascade
);

create table public.community_bans (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  banned_by uuid not null references auth.users (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (community_id, user_id)
);

create table public.flairs (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 32),
  color text not null default '#7c6fe0' check (color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  image_url text,
  link_url text,
  type text not null default 'text' check (type in ('text', 'image', 'link')),
  community_id uuid not null references public.communities (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz default now(),
  is_removed boolean not null default false,
  is_pinned boolean not null default false,
  flair_id uuid references public.flairs (id) on delete set null,
  score integer not null default 0
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  parent_comment_id uuid references public.comments (id) on delete cascade,
  created_at timestamptz default now(),
  is_removed boolean not null default false,
  score integer not null default 0
);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  value integer not null check (value in (1, -1)),
  created_at timestamptz default now(),
  unique (user_id, post_id)
);

create table public.comment_votes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  value smallint not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes

create index profiles_is_admin_idx on public.profiles (is_admin) where is_admin = true;
create index profiles_is_banned_idx on public.profiles (is_banned) where is_banned = true;
create index community_members_user_id_idx on public.community_members (user_id);
create index community_bans_community_id_idx on public.community_bans (community_id);
create index community_bans_user_id_idx on public.community_bans (user_id);
create index flairs_community_id_idx on public.flairs (community_id);
create index posts_flair_id_idx on public.posts (flair_id) where flair_id is not null;
create index posts_is_pinned_idx on public.posts (community_id, is_pinned) where is_pinned = true;
create index comment_votes_comment_id_idx on public.comment_votes (comment_id);
create index notifications_user_id_idx on public.notifications (user_id, created_at desc);

-- Functions and triggers

-- Every new account gets a profile.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $function$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;  -- safe to re-run
  RETURN NEW;
END;
$function$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Votes are added up in `score`.
create function public.update_post_score()
returns trigger
language plpgsql
as $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET score = score + NEW.value WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE posts SET score = score - OLD.value + NEW.value WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET score = score - OLD.value WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

create trigger trg_update_post_score after insert or delete or update on public.votes
  for each row execute function public.update_post_score();

create function public.update_comment_score()
returns trigger
language plpgsql
as $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE comments SET score = score + NEW.value WHERE id = NEW.comment_id;
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE comments SET score = score - OLD.value + NEW.value WHERE id = NEW.comment_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE comments SET score = score - OLD.value WHERE id = OLD.comment_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;

create trigger trg_update_comment_score after insert or delete or update on public.comment_votes
  for each row execute function public.update_comment_score();

create function public.notify_post_upvote()
returns trigger
language plpgsql
security definer
as $function$
DECLARE
  v_post_author UUID;
BEGIN
  -- Only care about upvotes (value = 1)
  IF NEW.value != 1 THEN
    RETURN NEW;
  END IF;

  SELECT author_id INTO v_post_author FROM posts WHERE id = NEW.post_id;

  -- Don't notify if person voted on their own post
  IF v_post_author IS NULL OR v_post_author = NEW.user_id THEN
    RETURN NEW;
  END IF;

  -- De-dupe: skip if notification already exists for this voter+post
  IF EXISTS (
    SELECT 1 FROM notifications
    WHERE type = 'post_upvote'
      AND post_id = NEW.post_id
      AND actor_id = NEW.user_id
  ) THEN
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, actor_id, type, post_id)
  VALUES (v_post_author, NEW.user_id, 'post_upvote', NEW.post_id);

  RETURN NEW;
END;
$function$;

create trigger on_vote_inserted after insert on public.votes
  for each row execute function public.notify_post_upvote();

create function public.notify_on_comment()
returns trigger
language plpgsql
security definer
as $function$
DECLARE
  v_post_author    UUID;
  v_parent_author  UUID;
  v_mentioned_user UUID;
  v_mention        TEXT;
BEGIN
  -- ── post_comment: notify post author ──────
  SELECT author_id INTO v_post_author FROM posts WHERE id = NEW.post_id;

  IF v_post_author IS NOT NULL AND v_post_author != NEW.author_id THEN
    INSERT INTO notifications (user_id, actor_id, type, post_id, comment_id)
    VALUES (v_post_author, NEW.author_id, 'post_comment', NEW.post_id, NEW.id);
  END IF;

  -- ── comment_reply: notify parent comment author ──
  IF NEW.parent_comment_id IS NOT NULL THEN
    SELECT author_id INTO v_parent_author
    FROM comments WHERE id = NEW.parent_comment_id;

    -- Don't double-notify if parent author is also post author
    IF v_parent_author IS NOT NULL
      AND v_parent_author != NEW.author_id
      AND v_parent_author != v_post_author
    THEN
      INSERT INTO notifications (user_id, actor_id, type, post_id, comment_id)
      VALUES (v_parent_author, NEW.author_id, 'comment_reply', NEW.post_id, NEW.id);
    END IF;
  END IF;

  -- ── mention: scan body for @username patterns ──
  FOR v_mention IN
    SELECT DISTINCT (regexp_matches(NEW.body, '@([A-Za-z0-9_]+)', 'g'))[1]
  LOOP
    SELECT id INTO v_mentioned_user
    FROM profiles WHERE username = v_mention
    LIMIT 1;

    IF v_mentioned_user IS NOT NULL
      AND v_mentioned_user != NEW.author_id  -- don't notify self
    THEN
      INSERT INTO notifications (user_id, actor_id, type, post_id, comment_id)
      VALUES (v_mentioned_user, NEW.author_id, 'mention', NEW.post_id, NEW.id);
    END IF;
  END LOOP;

  RETURN NEW;
END;
$function$;

create trigger on_comment_inserted after insert on public.comments
  for each row execute function public.notify_on_comment();

-- Access rules

alter table public.profiles enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_bans enable row level security;
alter table public.flairs enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.votes enable row level security;
alter table public.comment_votes enable row level security;
alter table public.notifications enable row level security;

create policy "Users can read own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_admin_update" on public.profiles
  for update using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true
  ));

create policy "anyone can read communities" on public.communities
  for select using (true);
create policy "logged in users can create communities" on public.communities
  for insert with check (auth.uid() = created_by);
create policy "Users update own community" on public.communities
  for update to authenticated using (auth.uid() = created_by) with check (auth.uid() = created_by);
create policy "communities_admin_delete" on public.communities
  for delete using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true
  ));

create policy "anyone can read memberships" on public.community_members
  for select using (true);
create policy "community_members_select" on public.community_members
  for select using (auth.role() = 'authenticated');
create policy "logged in users can manage memberships" on public.community_members
  for insert with check (auth.uid() = user_id);
create policy "community_members_insert" on public.community_members
  for insert with check (auth.uid() = user_id);
create policy "users can leave communities" on public.community_members
  for delete using (auth.uid() = user_id);
create policy "community_members_delete" on public.community_members
  for delete using (auth.uid() = user_id);

create policy "community_bans_select" on public.community_bans
  for select using (auth.role() = 'authenticated');
create policy "community_bans_insert" on public.community_bans
  for insert with check (auth.uid() = banned_by and exists (
    select 1 from public.communities
    where communities.id = community_bans.community_id and communities.created_by = auth.uid()
  ));
create policy "community_bans_delete" on public.community_bans
  for delete using (exists (
    select 1 from public.communities
    where communities.id = community_bans.community_id and communities.created_by = auth.uid()
  ));

create policy "flairs_select" on public.flairs
  for select using (auth.role() = 'authenticated');
create policy "flairs_insert" on public.flairs
  for insert with check (exists (
    select 1 from public.communities
    where communities.id = flairs.community_id and communities.created_by = auth.uid()
  ));
create policy "flairs_update" on public.flairs
  for update using (exists (
    select 1 from public.communities
    where communities.id = flairs.community_id and communities.created_by = auth.uid()
  ));
create policy "flairs_delete" on public.flairs
  for delete using (exists (
    select 1 from public.communities
    where communities.id = flairs.community_id and communities.created_by = auth.uid()
  ));

create policy "anyone can read posts" on public.posts
  for select using (true);
create policy "logged in users can create posts" on public.posts
  for insert with check (auth.uid() = author_id);
create policy "posts_mod_update" on public.posts
  for update
  using (exists (
    select 1 from public.communities
    where communities.id = posts.community_id and communities.created_by = auth.uid()
  ))
  with check (exists (
    select 1 from public.communities
    where communities.id = posts.community_id and communities.created_by = auth.uid()
  ));
create policy "posts_admin_update" on public.posts
  for update
  using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true
  ))
  with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true
  ));

create policy "anyone can read comments" on public.comments
  for select using (true);
create policy "logged in users can comment" on public.comments
  for insert with check (auth.uid() = author_id);
create policy "users can delete own comments" on public.comments
  for delete using (auth.uid() = author_id);
create policy "comments_mod_update" on public.comments
  for update
  using (exists (
    select 1 from public.communities c join public.posts p on p.community_id = c.id
    where p.id = comments.post_id and c.created_by = auth.uid()
  ))
  with check (exists (
    select 1 from public.communities c join public.posts p on p.community_id = c.id
    where p.id = comments.post_id and c.created_by = auth.uid()
  ));

create policy "Authenticated users can read votes" on public.votes
  for select to authenticated using (true);
create policy "Users manage own votes" on public.votes
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "logged in users can vote" on public.votes
  for insert with check (auth.uid() = user_id);
create policy "users can update own vote" on public.votes
  for update using (auth.uid() = user_id);
create policy "users can delete own vote" on public.votes
  for delete using (auth.uid() = user_id);

create policy "comment_votes_select" on public.comment_votes
  for select using (auth.role() = 'authenticated');
create policy "comment_votes_insert" on public.comment_votes
  for insert with check (auth.uid() = user_id);
create policy "comment_votes_update" on public.comment_votes
  for update using (auth.uid() = user_id);
create policy "comment_votes_delete" on public.comment_votes
  for delete using (auth.uid() = user_id);

create policy "Users read own notifications" on public.notifications
  for select to authenticated using (auth.uid() = user_id);
create policy "Users update own notifications" on public.notifications
  for update to authenticated using (auth.uid() = user_id);
create policy "Service role can insert notifications" on public.notifications
  for insert with check (true);

-- Pictures. Everyone can open a file in these buckets with its address.

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('avatars', 'avatars', true, null),
  ('banners', 'banners', true, null),
  ('post-images', 'post-images', true, 5 * 1024 * 1024),
  ('community-icons', 'community-icons', true, null),
  ('community-banners', 'community-banners', true, null);

create policy "Public read avatars" on storage.objects
  for select using (bucket_id = 'avatars');
create policy "Users upload own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Public read banners" on storage.objects
  for select using (bucket_id = 'banners');
create policy "Users upload own banner" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'banners' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own banner" on storage.objects
  for update to authenticated
  using (bucket_id = 'banners' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own banner" on storage.objects
  for delete to authenticated
  using (bucket_id = 'banners' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Public read post images" on storage.objects
  for select using (bucket_id = 'post-images');
create policy "Auth users upload post images" on storage.objects
  for insert to authenticated with check (bucket_id = 'post-images');

create policy "Public read community icons" on storage.objects
  for select using (bucket_id = 'community-icons');
create policy "Auth users upload community icons" on storage.objects
  for insert to authenticated with check (bucket_id = 'community-icons');

create policy "Public read community banners" on storage.objects
  for select using (bucket_id = 'community-banners');
create policy "Auth users upload community banners" on storage.objects
  for insert to authenticated with check (bucket_id = 'community-banners');
