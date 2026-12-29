-- People can report a post or comment to the community's creator and to admins.

-- Admins could remove posts, but not comments.
create policy "comments_admin_update" on public.comments
  for update to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));

-- One row per person per reported item. `item_id` and `post_id` are not foreign
-- keys and the content is copied, so a report outlives a deleted comment.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('post', 'comment')),
  item_id uuid not null,
  -- The post itself, or the post that the comment belongs to.
  post_id uuid not null,
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  title text,
  body text,
  image_url text,
  link_url text,
  reporter_id uuid references public.profiles(id) on delete set null,
  -- The same list as REPORT_REASONS in lib/reportReasons.js.
  reason text not null check (reason in (
    'spam', 'harassment', 'hate', 'sexual', 'violence', 'personal_info', 'other'
  )),
  note text check (char_length(note) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'removed', 'dismissed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references public.profiles(id) on delete set null,
  constraint reports_one_per_person unique (reporter_id, item_type, item_id)
);

create index reports_open_item_idx on public.reports (item_type, item_id)
  where status = 'open';
create index reports_community_id_idx on public.reports (community_id);

-- Nobody can read or write this table directly, because it says who reported
-- whom. The functions below are the only way in, and they never return
-- `reporter_id`. Without permissions or rules here, the three "banned users
-- cannot" rules that other tables have would do nothing.
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

-- Admins can review every report. A community's creator can review the ones from
-- that community, except those about their own content.
create function public.can_review_reports(target_community uuid, target_author uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() or (
    target_author is distinct from auth.uid()
    and not public.is_banned_user()
    and exists (
      select 1 from public.communities
      where id = target_community and created_by = auth.uid()
    )
  );
$$;

create function public.report_content(
  target_type text,
  target_id uuid,
  report_reason text,
  report_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item record;
begin
  if auth.uid() is null or public.is_banned_user() then
    raise exception 'You cannot report content' using errcode = '42501';
  end if;

  select * into item
  from (
    select id as post_id, community_id, author_id, title, body, image_url, link_url, is_removed
    from public.posts
    where target_type = 'post' and id = target_id
    union all
    select comments.post_id, posts.community_id, comments.author_id,
      null, comments.body, null, null, comments.is_removed
    from public.comments
    join public.posts on posts.id = comments.post_id
    where target_type = 'comment' and comments.id = target_id
  ) as found_item;

  if not found or item.is_removed then
    raise exception 'This content is no longer there' using errcode = 'PT404';
  end if;
  if item.author_id = auth.uid() then
    raise exception 'You cannot report your own content' using errcode = '42501';
  end if;

  insert into public.reports (
    item_type, item_id, post_id, community_id, author_id,
    title, body, image_url, link_url, reporter_id, reason, note
  )
  values (
    target_type, target_id, item.post_id, item.community_id, item.author_id,
    item.title, item.body, item.image_url, item.link_url,
    auth.uid(), report_reason, nullif(trim(report_note), '')
  );
end;
$$;

-- The reported items that the signed-in user may review, most reported first.
-- Give a community to see only its reports. `total_items` also counts the items
-- after the first 50.
create function public.get_open_reports(target_community uuid default null)
returns table (
  item_type text,
  item_id uuid,
  post_id uuid,
  community_name text,
  author_name text,
  title text,
  body text,
  image_url text,
  link_url text,
  item_state text,
  report_count bigint,
  reasons jsonb,
  notes text[],
  last_reported_at timestamptz,
  total_items bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with open_reports as (
    select * from public.reports
    where reports.status = 'open'
      and (target_community is null or reports.community_id = target_community)
      and public.can_review_reports(reports.community_id, reports.author_id)
  ),
  items as (
    select
      open_reports.item_type,
      open_reports.item_id,
      count(*) as report_count,
      max(open_reports.created_at) as last_reported_at,
      (array_agg(open_reports.id order by open_reports.created_at desc))[1] as latest_id,
      (array_agg(open_reports.note order by open_reports.created_at desc)
        filter (where open_reports.note is not null))[1:10] as notes
    from open_reports
    group by open_reports.item_type, open_reports.item_id
  ),
  reason_counts as (
    select counted.item_type, counted.item_id,
      jsonb_object_agg(counted.reason, counted.total) as reasons
    from (
      select open_reports.item_type, open_reports.item_id, open_reports.reason,
        count(*) as total
      from open_reports
      group by open_reports.item_type, open_reports.item_id, open_reports.reason
    ) as counted
    group by counted.item_type, counted.item_id
  )
  select
    items.item_type,
    items.item_id,
    latest.post_id,
    communities.name,
    authors.username,
    latest.title,
    latest.body,
    latest.image_url,
    latest.link_url,
    case coalesce(posts.is_removed, comments.is_removed)
      when true then 'removed'
      when false then 'live'
      else 'deleted'
    end,
    items.report_count,
    reason_counts.reasons,
    coalesce(items.notes, '{}'),
    items.last_reported_at,
    count(*) over ()
  from items
  join reason_counts
    on reason_counts.item_type = items.item_type and reason_counts.item_id = items.item_id
  join open_reports as latest on latest.id = items.latest_id
  join public.communities on communities.id = latest.community_id
  left join public.profiles as authors on authors.id = latest.author_id
  left join public.posts on items.item_type = 'post' and posts.id = items.item_id
  left join public.comments on items.item_type = 'comment' and comments.id = items.item_id
  order by items.report_count desc, items.last_reported_at desc
  limit 50;
$$;

-- Removes the item or keeps it, and closes every open report on it.
create function public.close_reports(target_type text, target_id uuid, remove_item boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.reports
    where item_type = target_type and item_id = target_id and status = 'open'
      and public.can_review_reports(community_id, author_id)
  ) then
    raise exception 'There are no open reports for you here' using errcode = 'PT404';
  end if;

  if remove_item and target_type = 'post' then
    update public.posts set is_removed = true where id = target_id;
  elsif remove_item then
    update public.comments set is_removed = true where id = target_id;
  end if;

  update public.reports
  set status = case when remove_item then 'removed' else 'dismissed' end,
    closed_at = now(),
    closed_by = auth.uid()
  where item_type = target_type and item_id = target_id and status = 'open';
end;
$$;

-- Removing something from the community page or the Posts tab closes its reports
-- too. When creators remove their own content the reports stay open, or they could
-- close them by removing it and putting it back.
create function public.close_reports_of_removed_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.reports
  set status = 'removed', closed_at = now(), closed_by = auth.uid()
  where item_type = tg_argv[0] and item_id = new.id and status = 'open'
    and public.can_review_reports(community_id, author_id);

  return null;
end;
$$;

create trigger close_reports_when_removed
  after update of is_removed on public.posts
  for each row when (new.is_removed and not old.is_removed)
  execute function public.close_reports_of_removed_item('post');

create trigger close_reports_when_removed
  after update of is_removed on public.comments
  for each row when (new.is_removed and not old.is_removed)
  execute function public.close_reports_of_removed_item('comment');

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.can_review_reports(uuid, uuid) from public, anon, authenticated;
revoke all on function public.report_content(text, uuid, text, text) from public, anon;
revoke all on function public.get_open_reports(uuid) from public, anon;
revoke all on function public.close_reports(text, uuid, boolean) from public, anon;
