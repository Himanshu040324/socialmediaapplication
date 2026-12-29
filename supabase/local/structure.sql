-- Describes the structure of a database as { section: { name: definition } }, so that two
-- databases can be compared (see check.mjs). It only reads system tables and the settings of
-- the buckets, never what people wrote, and it can't change anything.
--
-- What Supabase itself adds to a project is left out: it is the same in every project, and it
-- isn't in the migrations.
begin transaction read only;

-- Without this, the same definition can be written with or without "public.".
set local search_path = '';

with relations as (
  select oid, relname::text as name, relkind, relowner, relacl, reloptions,
    relrowsecurity, relforcerowsecurity, relreplident
  from pg_catalog.pg_class
  where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm', 'f', 'S')
),
-- Rights are stored in any order, and an empty list means the default ones.
rights as (
  select 'table' as kind, oid::text as id, relacl as acl from relations
  union all
  select 'column', attrelid || '.' || attnum, attacl
  from pg_catalog.pg_attribute where attrelid in (select oid from relations)
  union all
  select 'function', oid::text, proacl
  from pg_catalog.pg_proc where pronamespace = 'public'::regnamespace
  union all
  select 'schema', oid::text, nspacl from pg_catalog.pg_namespace
  union all
  select 'default', oid::text, defaclacl from pg_catalog.pg_default_acl
),
sorted_rights as (
  select kind, id, (
    select string_agg(item::text, ' ' order by item::text collate "C") from unnest(acl) as item
  ) as list
  from rights
),
entries (section, name, definition) as (
  select 'tables', name, concat_ws(' ',
    'kind=' || relkind::text, 'owner=' || relowner::regrole::text, 'rls=' || relrowsecurity,
    'forced=' || relforcerowsecurity, 'replica=' || relreplident::text,
    'options=' || reloptions::text, 'comment=' || obj_description(relations.oid, 'pg_class'),
    'rights:', list)
  from relations left join sorted_rights on kind = 'table' and id = relations.oid::text

  union all
  -- The place counts only the columns that still exist.
  select 'columns', relations.name || '.' || attname, concat_ws(' ',
    row_number() over (partition by attrelid order by attnum),
    format_type(atttypid, atttypmod), case when attnotnull then 'not null' end,
    'default ' || pg_get_expr(adbin, adrelid), 'generated=' || nullif(attgenerated::text, ''),
    'identity=' || nullif(attidentity::text, ''), 'comment=' || col_description(attrelid, attnum),
    'rights: ' || list)
  from relations
  join pg_catalog.pg_attribute on attrelid = relations.oid and attnum > 0 and not attisdropped
  left join pg_catalog.pg_attrdef on adrelid = attrelid and adnum = attnum
  left join sorted_rights on kind = 'column' and id = attrelid || '.' || attnum
  where relkind <> 'S'

  union all
  select 'views', name, pg_get_viewdef(oid) from relations where relkind in ('v', 'm')

  union all
  select 'constraints', conrelid::regclass::text || ': ' || conname,
    pg_get_constraintdef(oid) || case when convalidated then '' else ' not valid' end
  from pg_catalog.pg_constraint
  where connamespace = 'public'::regnamespace and conrelid <> 0 and contype <> 'n'

  union all
  select 'indexes', indexrelid::regclass::text,
    pg_get_indexdef(indexrelid) || case when indisvalid then '' else ' invalid' end
  from pg_catalog.pg_index where indrelid in (select oid from relations)

  union all
  select 'policies', schemaname || '.' || tablename || ': ' || policyname, concat_ws(' ',
    permissive, cmd, 'to', array_to_string(roles, ','),
    'using ' || qual, 'with check ' || with_check)
  from pg_catalog.pg_policies

  union all
  select 'functions', oid::regprocedure::text, concat_ws(' ',
    'owner=' || proowner::regrole::text, 'comment=' || obj_description(pg_proc.oid, 'pg_proc'),
    'rights:', list, replace(pg_get_functiondef(oid), e'\r', ''))
  from pg_catalog.pg_proc
  left join sorted_rights on kind = 'function' and id = pg_proc.oid::text
  where pronamespace = 'public'::regnamespace and prokind <> 'a'

  union all
  select 'triggers', tgrelid::regclass::text || ': ' || tgname,
    pg_get_triggerdef(pg_trigger.oid) || ' enabled=' || tgenabled::text
  from pg_catalog.pg_trigger
  join pg_catalog.pg_proc on pg_proc.oid = tgfoid
  where not tgisinternal
    and (pronamespace = 'public'::regnamespace or tgrelid in (select oid from relations))

  union all
  select 'types', oid::regtype::text, concat_ws(' ', typtype, format_type(nullif(typbasetype, 0), typtypmod), (
    select string_agg(enumlabel, ',' order by enumsortorder)
    from pg_catalog.pg_enum where enumtypid = pg_type.oid
  ))
  from pg_catalog.pg_type
  where typnamespace = 'public'::regnamespace and typtype in ('d', 'e', 'r', 'm')

  union all
  select 'default rights',
    concat_ws(' ', defaclrole::regrole, 'in', nullif(defaclnamespace, 0)::regnamespace, defaclobjtype),
    list
  from pg_catalog.pg_default_acl
  join sorted_rights on kind = 'default' and id = pg_default_acl.oid::text
  where defaclnamespace in (0, 'public'::regnamespace)

  union all
  select 'schemas', nspname, concat_ws(' ', 'owner=' || nspowner::regrole::text, 'rights:', list)
  from pg_catalog.pg_namespace
  join sorted_rights on kind = 'schema' and id = pg_namespace.oid::text
  where nspname !~ '^pg_' and nspname not in (
    'information_schema', 'auth', 'extensions', 'graphql', 'graphql_public', 'pgbouncer',
    'realtime', 'storage', 'supabase_migrations', 'vault'
  )

  union all
  select 'publications', pubname, concat_ws(' ',
    'all=' || puballtables, 'insert=' || pubinsert, 'update=' || pubupdate,
    'delete=' || pubdelete, 'truncate=' || pubtruncate, 'tables:', (
      select string_agg(schemaname || '.' || tablename, ',' order by schemaname, tablename)
      from pg_catalog.pg_publication_tables
      where pg_publication_tables.pubname = pg_publication.pubname
    ))
  from pg_catalog.pg_publication where pubname <> 'supabase_realtime_messages_publication'

  union all
  select 'extensions', extname, extnamespace::regnamespace::text
  from pg_catalog.pg_extension where extname not in (
    'pg_stat_statements', 'pgcrypto', 'plpgsql', 'supabase_vault', 'uuid-ossp'
  )

  union all
  select 'buckets', id, concat_ws(' ', 'name=' || name, 'public=' || public,
    'largest file=' || file_size_limit, 'types=' || allowed_mime_types::text)
  from storage.buckets
)
select json_object_agg(section, definitions order by section) as structure
from (
  select section, json_object_agg(name, definition order by name) as definitions
  from entries
  group by section
) as sections;

commit;
