import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { author, member } = people;
const visitor = null;

test("someone without an account can't read any text, link or picture of a post", async () => {
  for (const column of ["body", "link_url", "image_url"]) {
    await cannot(visitor, `select ${column} from posts`);
    await cannot(visitor, `select ${column} from readable_posts`);
    await can(member, `select ${column} from readable_posts`);
  }

  await cannot(visitor, "select body from comments");
  await cannot(visitor, "select body from readable_comments");
  await can(member, "select body from readable_comments");
});

test("someone without an account can't read anything private", async () => {
  // An empty table would pass, whatever its rules are.
  await sql("insert into votes (post_id, user_id, value) values ($1, $2, 1)", [post, member]);
  await sql("insert into bookmarks (post_id, user_id) values ($1, $2)", [post, member]);
  await sql("insert into user_blocks (blocker_id, blocked_id) values ($1, $2)", [member, author]);

  // Posts and comments have their own test above. A new table is checked by itself.
  const tables = await sql(`
    select table_name as name from information_schema.tables
    where table_schema = 'public' and table_name not in ('communities', 'posts', 'comments')
  `);
  assert.ok(tables.length > 10);

  for (const { name } of tables) await cannot(visitor, `select * from ${name}`);
});

test("someone without an account can't write anything", async () => {
  const attempts = [
    ["insert into posts (community_id, title, body) values ($1, 'Hi', 'Text')", [garden]],
    ["insert into posts (community_id, author_id, title) values ($1, $2, 'Hi')", [garden, member]],
    ["insert into comments (post_id, body) values ($1, 'Hi')", [post]],
    ["insert into votes (post_id, user_id, value) values ($1, $2, 1)", [post, member]],
    ["insert into comment_votes (comment_id, user_id, value) values ($1, $2, 1)", [comment, member]],
    ["insert into communities (name) values ('attic')", []],
    ["insert into community_members (community_id, user_id) values ($1, $2)", [garden, member]],
    ["insert into notifications (user_id, actor_id, type) values ($1, $1, 'mention')", [member]],
    ["update profiles set bio = 'Hello'", []],
    ["update posts set is_removed = true", []],
    ["update communities set description = 'Mine'", []],
    ["delete from posts", []],
    ["delete from communities", []],
    ["delete from community_members", []],
    ["insert into storage.objects (bucket_id, name) values ('avatars', 'a.png')", []],
  ];

  for (const [statement, values] of attempts) await cannot(visitor, statement, values);
});

test("someone without an account can't use the functions that change something", async () => {
  const calls = [
    ["select edit_post($1, 'New')", [post]],
    ["select delete_post($1)", [post]],
    ["select edit_comment($1, 'New')", [comment]],
    ["select delete_comment($1)", [comment]],
    ["select report_content('post', $1, 'spam')", [post]],
    ["select close_reports('post', $1, true)", [post]],
    ["select add_moderator($1, 'member')", [garden]],
    ["select remove_moderator($1, $2)", [garden, member]],
    ["select delete_account()", []],
  ];

  for (const [statement, values] of calls) await cannot(visitor, statement, values);
});
