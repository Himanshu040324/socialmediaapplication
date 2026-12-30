// Checks that also hold for tables and functions that don't exist yet. When you add one and
// forget its protection, a test here fails and names it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";

const { sql } = openDatabase();

const getNames = (rows) => rows.map(({ name }) => name);

test("every table has its access rules switched on", async () => {
  const open = await sql(`
    select relname as name from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity
  `);

  assert.deepEqual(getNames(open), []);
});

// Tables and views where people without an account have a right, even on a single column.
const openToVisitors = `
  select relname as name from pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm', 'f')
    and (
      has_any_column_privilege('anon', oid, 'SELECT, INSERT, UPDATE, REFERENCES')
      or has_table_privilege('anon', oid, 'DELETE, TRUNCATE, TRIGGER, MAINTAIN')
    )
`;

test("people without an account have no rights at all", async () => {
  assert.deepEqual(getNames(await sql(openToVisitors)), []);
});

test("a new table is closed for them too, until a migration opens it", async () => {
  // Migrations run as this role.
  await sql("set local role postgres");
  await sql("create table public.brand_new (id int)");
  await sql("reset role");
  assert.deepEqual(getNames(await sql(openToVisitors)), []);

  await sql("grant select (id) on public.brand_new to anon");
  assert.deepEqual(getNames(await sql(openToVisitors)), ["brand_new"], "this check is blind");
});

test("signed-in people can only write in the columns that the app fills in", async () => {
  const rows = await sql(`
    select relname || ': ' || change as name, (
      select string_agg(attname, ', ' order by attname) from pg_attribute
      where attrelid = pg_class.oid and attnum > 0 and not attisdropped
        and has_column_privilege('authenticated', pg_class.oid, attnum, change)
    ) as columns
    from pg_class
    cross join unnest(array['INSERT', 'UPDATE']) as change
    where relnamespace = 'public'::regnamespace and relkind = 'r'
      and has_any_column_privilege('authenticated', pg_class.oid, change)
  `);

  // Dates, ids and scores aren't here, because the database fills them in itself.
  assert.deepEqual(Object.fromEntries(rows.map(({ name, columns }) => [name, columns])), {
    "bookmarks: INSERT": "post_id, user_id",
    "comment_votes: INSERT": "comment_id, user_id, value",
    "comment_votes: UPDATE": "comment_id, user_id, value",
    "comments: INSERT": "author_id, body, parent_comment_id, post_id",
    "comments: UPDATE": "is_removed",
    "communities: INSERT": "created_by, description, name",
    "community_bans: INSERT": "community_id, reason, user_id",
    "community_bans: UPDATE": "community_id, reason, user_id",
    "community_members: INSERT": "community_id, user_id",
    "flairs: INSERT": "color, community_id, name",
    "flairs: UPDATE": "color, name",
    "notifications: UPDATE": "is_read",
    "posts: INSERT": "author_id, body, community_id, flair_id, image_url, link_url, title, type",
    "posts: UPDATE": "is_pinned, is_removed",
    "profiles: UPDATE": "avatar_url, ban_reason, banner_url, bio, is_banned, role, username",
    "user_blocks: INSERT": "blocked_id",
    "votes: INSERT": "post_id, user_id, value",
    "votes: UPDATE": "post_id, user_id, value",
  });
});

test("every table that people can write in refuses banned people", async () => {
  // One row for each table and each kind of change that signed-in people may make.
  const unprotected = await sql(`
    select relname || ': ' || change as name
    from pg_class
    cross join unnest(array['INSERT', 'UPDATE', 'DELETE']) as change
    where relnamespace = 'public'::regnamespace and relkind = 'r'
      and case change
        when 'DELETE' then has_table_privilege('authenticated', pg_class.oid, change)
        else has_any_column_privilege('authenticated', pg_class.oid, change)
      end
      and not exists (
        select 1 from pg_policies
        where schemaname = 'public' and tablename = relname and cmd = change
          and permissive = 'RESTRICTIVE'
          and coalesce(with_check, qual) like '%is_banned_user()%'
      )
    order by 1
  `);

  assert.deepEqual(getNames(unprotected), []);
});

test("nobody can change anything through a view, which has no access rules", async () => {
  const writable = await sql(`
    select relname as name from pg_class
    cross join unnest(array['anon', 'authenticated']) as role
    where relnamespace = 'public'::regnamespace and relkind = 'v'
      and (
        has_any_column_privilege(role, pg_class.oid, 'INSERT, UPDATE')
        or has_table_privilege(role, pg_class.oid, 'DELETE')
      )
  `);

  assert.deepEqual(getNames(writable), []);
});

test("every function with extra rights says where it looks for its tables", async () => {
  const unsafe = await sql(`
    select proname as name from pg_proc
    where pronamespace = 'public'::regnamespace and prosecdef
      and not coalesce(proconfig, '{}') @> array['search_path=""']
  `);

  assert.deepEqual(getNames(unsafe), []);
});
