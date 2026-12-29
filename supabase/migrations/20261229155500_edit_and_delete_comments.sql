-- People can change the text of their own comments, and delete them.

alter table public.comments
  add column edited_at timestamptz,
  -- Only a deleted comment with replies keeps its row, because the replies belong
  -- to other people. It has no text or author, and it doesn't count as a comment.
  add column deleted_at timestamptz;

-- These are functions for the same reason as the ones for posts: an access rule
-- can't say which part of a comment someone may change.

create function public.edit_comment(target_id uuid, new_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_banned_user() or public.is_banned_from_comment(target_id) then
    raise exception 'You cannot edit this comment' using errcode = '42501';
  end if;

  -- A deleted post is closed for comments, so nothing new can be written there.
  update public.comments
  set body = new_body, edited_at = now()
  from public.posts
  where comments.id = target_id and comments.author_id = auth.uid()
    and not comments.is_removed
    and posts.id = comments.post_id and posts.deleted_at is null;

  if not found then
    raise exception 'There is no comment here that you can edit' using errcode = 'PT404';
  end if;
end;
$$;

-- Erases the text and the author's name, so it can't be undone. Someone who is
-- banned from the community can still do this.
create function public.delete_comment(target_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  above_id uuid;
begin
  if public.is_banned_user() then
    raise exception 'You cannot delete this comment' using errcode = '42501';
  end if;

  -- New replies wait for this lock, so none can slip in and be deleted as well.
  select parent_comment_id into above_id from public.comments
  where id = target_id and author_id = auth.uid()
  for update;

  if not found then
    raise exception 'There is no comment here that you can delete' using errcode = 'PT404';
  end if;

  if exists (select 1 from public.comments where parent_comment_id = target_id) then
    update public.comments
    set body = '[deleted]', author_id = null, edited_at = null, deleted_at = now()
    where id = target_id;

    -- They say who wrote the comment.
    delete from public.notifications where comment_id = target_id;
    return;
  end if;

  delete from public.comments where id = target_id;

  -- A deleted comment only stays for its replies, so it goes with the last one.
  while above_id is not null loop
    -- Its author may be deleting it right now, so wait for that.
    perform 1 from public.comments where id = above_id for update;

    -- Without a row to delete, this sets above_id to null and the loop ends.
    delete from public.comments
    where id = above_id and deleted_at is not null
      and not exists (
        select 1 from public.comments as replies
        where replies.parent_comment_id = above_id
      )
    returning parent_comment_id into above_id;
  end loop;
end;
$$;

-- Supabase lets everyone call a new function, even without an account.
revoke all on function public.edit_comment(uuid, text) from public, anon;
revoke all on function public.delete_comment(uuid) from public, anon;

-- Deleting a row also deletes every reply below it, whoever wrote them. Now only
-- the function above can do it.
drop policy "users can delete own comments" on public.comments;
revoke delete on public.comments from anon, authenticated;

-- A reply also has to be on the same post. Otherwise nobody would see it, but it
-- would still keep a deleted comment in place.
create policy "deleted comments are closed for replies" on public.comments
  as restrictive for insert to authenticated
  with check (
    parent_comment_id is null
    or exists (
      select 1 from public.comments as above
      where above.id = comments.parent_comment_id
        and above.post_id = comments.post_id
        and above.deleted_at is null
    )
  );

-- The next two functions are from 20261229152500_edit_and_delete_posts.sql. Each has
-- one change for deleted comments, and the rest works as before.

-- A deleted comment can't be reported.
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
      null, comments.body, null, null,
      comments.is_removed or comments.deleted_at is not null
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

-- A reported comment that its author deleted is shown as deleted.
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
      when coalesce(posts.deleted_at, comments.deleted_at) is not null then 'deleted'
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
