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
