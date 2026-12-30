import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import {
  comment,
  garden,
  gardenFlair,
  kitchen,
  kitchenComment,
  kitchenFlair,
  kitchenPost,
  people,
  post,
} from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member, outsider, neighbor } = people;

const ban = "insert into community_bans (community_id, user_id) values ($1, $2)";
const addModerator = "select add_moderator($1, $2)";
const removeModerator = "select remove_moderator($1, $2)";

// What only moderators do, in one of the two communities.
const getActions = (community, { postId, commentId, flairId }) => [
  ["update posts set is_removed = true where id = $1", [postId]],
  ["update posts set is_pinned = true where id = $1", [postId]],
  ["update comments set is_removed = true where id = $1", [commentId]],
  [ban, [community, outsider]],
  ["delete from community_bans where community_id = $1", [community]],
  ["insert into flairs (community_id, name) values ($1, 'New')", [community]],
  ["update flairs set name = 'Changed' where id = $1", [flairId]],
  ["delete from flairs where id = $1", [flairId]],
];
const inGarden = getActions(garden, { postId: post, commentId: comment, flairId: gardenFlair });
const inKitchen = getActions(kitchen, {
  postId: kitchenPost,
  commentId: kitchenComment,
  flairId: kitchenFlair,
});

test("a moderator can moderate their community", async () => {
  for (const [statement, values] of inGarden) await can(moderator, statement, values);
});

test("the creator can do the same as a moderator", async () => {
  for (const [statement, values] of inGarden) await can(creator, statement, values);
});

test("nobody can moderate a community of someone else", async () => {
  for (const person of [creator, moderator]) {
    for (const [statement, values] of inKitchen) await cannot(person, statement, values);
  }
  for (const [statement, values] of inKitchen) await can(neighbor, statement, values);
});

test("members, and people from outside, can't moderate", async () => {
  for (const person of [author, member, outsider, neighbor]) {
    for (const [statement, values] of inGarden) await cannot(person, statement, values);
  }
});

test("a post can't be moved to another community", async () => {
  await cannot(creator, "update posts set community_id = $1 where id = $2", [kitchen, post]);
});

test("only the creator and admins choose the moderators", async () => {
  for (const person of [moderator, member, neighbor]) {
    await cannot(person, addModerator, [garden, "member"]);
    await cannot(person, removeModerator, [garden, person === moderator ? creator : moderator]);
  }

  await can(creator, addModerator, [garden, "member"]);
  await can(admin, removeModerator, [garden, member]);
  await can(admin, addModerator, [garden, "author"]);
});

test("nobody can make themselves a moderator", async () => {
  const insert = "insert into community_moderators (community_id, user_id) values ($1, $2)";

  for (const person of [member, creator, admin]) await cannot(person, insert, [garden, person]);

  await sql("insert into community_members (community_id, user_id) values ($1, $2)", [
    garden,
    admin,
  ]);
  await cannot(admin, addModerator, [garden, "admin"], "PT409");
});

test("only members can become moderators, and leaving ends it", async () => {
  await cannot(creator, addModerator, [garden, "outsider"], "PT409");

  await can(moderator, "delete from community_members where user_id = $1", [moderator]);
  await cannot(moderator, "update posts set is_removed = true where id = $1", [post]);
});

test("moderators can't ban the creator, each other or an admin", async () => {
  await sql(
    "insert into community_members (community_id, user_id) values ($1, $2)",
    [garden, neighbor],
  );
  await can(creator, addModerator, [garden, "neighbor"]);

  for (const person of [creator, neighbor, admin]) await cannot(moderator, ban, [garden, person]);
  await can(moderator, ban, [garden, member]);

  // The creator can ban a moderator, who then isn't one any more.
  await can(creator, ban, [garden, moderator]);
  await cannot(moderator, "update posts set is_removed = true where id = $1", [post]);
});

test("moderators can't change the community itself, but its creator can", async () => {
  const rename = "update communities set name = 'park' where id = $1";

  await cannot(moderator, rename, [garden]);
  await cannot(creator, "update communities set created_by = $2 where id = $1", [garden, author]);
  await can(creator, rename, [garden]);
});

test("moderators only see and close the reports from their own community", async () => {
  const seen = "select item_id from get_open_reports()";
  const close = "select close_reports('post', $1, false)";
  await sql(
    `insert into reports (item_type, item_id, post_id, community_id, author_id, reporter_id, reason)
     values ('post', $1, $1, $2, $3, $5, 'spam'), ('post', $4, $4, $6, $7, $5, 'spam')`,
    [post, garden, author, kitchenPost, outsider, kitchen, neighbor],
  );

  assert.deepEqual(await read(moderator, seen), [{ item_id: post }]);
  assert.equal((await read(admin, seen)).length, 2);
  await cannot(member, seen);
  await cannot(member, close, [post], "PT404");

  await cannot(moderator, close, [kitchenPost], "PT404");
  // A report about their own post is for someone else.
  await cannot(neighbor, close, [kitchenPost], "PT404");
  await can(moderator, close, [post]);
});
