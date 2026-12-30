import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member, outsider, bannedMember } = people;

const others = [admin, creator, moderator, author, outsider, null];

// Checks that `person` sees their own row in a table and that nobody else does.
async function assertOnlyTheySee(person, table, column) {
  const theirs = `select * from ${table} where ${column} = $1`;

  await can(person, theirs, [person]);
  for (const other of others) await cannot(other, theirs, [person]);
}

test("only the voter can see who voted", async () => {
  await sql("insert into votes (post_id, user_id, value) values ($1, $2, 1)", [post, member]);
  await sql("insert into comment_votes (comment_id, user_id, value) values ($1, $2, 1)", [
    comment,
    member,
  ]);

  await assertOnlyTheySee(member, "votes", "user_id");
  await assertOnlyTheySee(member, "comment_votes", "user_id");
});

test("only the person who blocked someone can see it", async () => {
  await sql("insert into user_blocks (blocker_id, blocked_id) values ($1, $2)", [member, author]);

  await assertOnlyTheySee(member, "user_blocks", "blocker_id");
  await cannot(author, "select * from user_blocks where blocked_id = $1", [author]);
});

test("bookmarks are private, and nobody can change someone else's", async () => {
  await can(member, "insert into bookmarks (user_id, post_id) values ($1, $2)", [member, post]);
  await cannot(member, "insert into bookmarks (user_id, post_id) values ($1, $2)", [
    outsider,
    post,
  ]);

  await assertOnlyTheySee(member, "bookmarks", "user_id");
  await cannot(author, "delete from bookmarks where user_id = $1", [member]);
  await can(member, "delete from bookmarks where user_id = $1", [member]);
});

test("notifications are private, and don't say who voted", async () => {
  await can(member, "insert into votes (post_id, user_id, value) values ($1, $2, 1)", [
    post,
    member,
  ]);

  const theirs = "select type from notifications where user_id = $1";
  assert.deepEqual(await read(author, theirs, [author]), [{ type: "post_upvote" }]);
  for (const person of [admin, creator, member, null]) await cannot(person, theirs, [author]);

  await cannot(author, "select actor_id from notifications");
});

test("nobody can find out who reported something", async () => {
  await can(member, "select report_content('post', $1, 'spam', 'Look at this')", [post]);

  for (const person of [admin, creator, author, member]) {
    await cannot(person, "select * from reports");
  }

  const [report] = await read(creator, "select * from get_open_reports()");
  assert.equal(report.item_id, post);
  assert.ok(!JSON.stringify(report).includes(member), "the report names the reporter");
});

test("nobody can find out who gave a ban or added a moderator", async () => {
  for (const person of [admin, creator, bannedMember]) {
    await cannot(person, "select banned_by from community_bans");
    await cannot(person, "select added_by from community_moderators");
  }
});

test("other members can't see who is banned from a community", async () => {
  const bans = "select reason from community_bans where community_id = $1";

  for (const person of [creator, moderator, admin, bannedMember]) await can(person, bans, [garden]);
  for (const person of [member, outsider, null]) await cannot(person, bans, [garden]);
});
