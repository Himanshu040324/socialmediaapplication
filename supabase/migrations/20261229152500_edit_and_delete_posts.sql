-- People can change the text of their own posts, and delete them.

alter table public.posts
  add column edited_at timestamptz,
  -- A deleted post keeps its row, because the comments below it belong to other
  -- people. Leave it out of every list, like the removed ones.
  add column deleted_at timestamptz;

-- These are functions instead of access rules, because a rule decides who may
-- change a post but not which part of it. A community's creator may already
-- change posts there, so a rule would let them rewrite other people's text.

-- Only the text of a text post can change. The title, link or image is what people
-- voted and commented on.
create function public.edit_post(target_id uuid, new_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_banned_user() or public.is_banned_from_post(target_id) then
    raise exception 'You cannot edit this post' using errcode = '42501';
  end if;

  update public.posts
  set body = new_body, edited_at = now()
  where id = target_id and author_id = auth.uid() and type = 'text' and not is_removed;

  if not found then
    raise exception 'There is no post here that you can edit' using errcode = 'PT404';
  end if;
end;
$$;

-- Erases everything the author wrote and their name, so it can't be undone. The
-- comments stay. Someone who is banned from the community can still do this.
--
-- Returns the address of the post's image, so that the app can delete the file. It
-- returns nothing while the post is reported, because the reports show that file.
create function public.delete_post(target_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  image text;
begin
  if public.is_banned_user() then
    raise exception 'You cannot delete this post' using errcode = '42501';
  end if;

  select image_url into image from public.posts
  where id = target_id and author_id = auth.uid()
  for update;

  if not found then
    raise exception 'There is no post here that you can delete' using errcode = 'PT404';
  end if;

  -- Only image posts can have an image and only link posts a link, so without them
  -- it has to be a text post.
  update public.posts
  set title = '[deleted]', body = null, image_url = null, link_url = null, type = 'text',
    author_id = null, flair_id = null, is_pinned = false, deleted_at = now()
  where id = target_id;

  if exists (
    select 1 from public.reports
    where item_type = 'post' and item_id = target_id and status = 'open'
  ) then
    return null;
  end if;

  return image;
end;
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.edit_post(uuid, text) from public, anon;
revoke all on function public.delete_post(uuid) from public, anon;

create policy "deleted posts are closed for comments" on public.comments
  as restrictive for insert to authenticated
  with check (exists (
    select 1 from public.posts
    where posts.id = comments.post_id and posts.deleted_at is null
  ));

-- The app uploads each image to a folder with the id of the person who posts it.
create policy "Users delete own post images" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- The next three functions are from 20261229131001_reports.sql. Each has one change
-- for deleted posts, and the rest works as before.

-- A deleted post can't be reported.
create or replace function public.report_content(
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
    select id as post_id, community_id, author_id, title, body, image_url, link_url,
      is_removed or deleted_at is not null as is_removed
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

-- A reported post that its author deleted is shown as deleted.
create or replace function public.get_open_reports(target_community uuid default null)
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
    case
      when posts.deleted_at is not null then 'deleted'
      when coalesce(posts.is_removed, comments.is_removed) then 'removed'
      when coalesce(posts.id, comments.id) is not null then 'live'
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

-- Closing the reports on a deleted post doesn't hide its comments.
create or replace function public.close_reports(target_type text, target_id uuid, remove_item boolean)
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
    update public.posts set is_removed = true
    where id = target_id and deleted_at is null;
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
