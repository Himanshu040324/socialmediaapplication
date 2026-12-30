import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { creator, moderator, author, member, outsider } = people;

const addComment = "insert into comments (post_id, author_id, body) values ($1, $2, $3)";
const addReply =
  "insert into comments (post_id, author_id, body, parent_comment_id) values ($1, $2, $3, $4)";

// Who was notified about what, as "username: type".
async function getNotified() {
  const rows = await sql(
    "select username, type from notifications join profiles on profiles.id = user_id",
  );
  return rows.map(({ username, type }) => `${username}: ${type}`).sort();
}

test("the author of a post hears about a comment, but not about their own", async () => {
  await can(author, addComment, [post, author, "My own"]);
  assert.deepEqual(await getNotified(), []);

  await can(member, addComment, [post, member, "Nice"]);
  assert.deepEqual(await getNotified(), ["author: post_comment"]);
});

test("the author of a comment hears about a reply", async () => {
  await can(member, addComment, [post, member, "Nice"]);
  const [{ id }] = await sql("select id from comments where author_id = $1", [member]);
  await sql("delete from notifications");

  await can(outsider, addReply, [post, outsider, "Indeed", id]);
  assert.deepEqual(await getNotified(), ["author: post_comment", "member: comment_reply"]);
});

test("nobody gets two notifications about one comment", async () => {
  await can(member, addReply, [post, member, "Hello @author", comment]);
  assert.deepEqual(await getNotified(), ["author: post_comment"]);
});

test("a mention reaches people whatever the capitals, but an email address doesn't", async () => {
  await sql("update profiles set username = 'Member' where id = $1", [member]);

  await can(author, addComment, [post, author, "@mEMBER, write to me@creator.com"]);
  assert.deepEqual(await getNotified(), ["Member: mention"]);
});

test("one comment notifies the first 3 people that it mentions", async () => {
  await can(author, addComment, [post, author, "@member @creator @outsider @moderator_1"]);
  assert.deepEqual(await getNotified(), [
    "creator: mention",
    "member: mention",
    "outsider: mention",
  ]);
});

test("someone who is banned from the site isn't mentioned", async () => {
  await can(author, addComment, [post, author, "@bannedUser"]);
  assert.deepEqual(await getNotified(), []);
});

test("the author of a post hears about an upvote once, and not about a downvote", async () => {
  const saveVote = `insert into votes (post_id, user_id, value) values ($1, $2, $3)
    on conflict (post_id, user_id) do update set value = excluded.value`;
  const undoVote = "delete from votes where post_id = $1 and user_id = $2";

  await can(outsider, saveVote, [post, outsider, -1]);
  assert.deepEqual(await getNotified(), []);

  await can(member, saveVote, [post, member, 1]);
  await can(member, undoVote, [post, member]);
  await can(member, saveVote, [post, member, 1]);
  assert.deepEqual(await getNotified(), ["author: post_upvote"]);
});

test("a new moderator hears about it", async () => {
  await can(creator, "select add_moderator($1, 'member')", [garden]);
  assert.deepEqual(await getNotified(), ["member: moderator_added"]);
});

test("people can mark their notifications as read, and change nothing else", async () => {
  await can(member, "insert into votes (post_id, user_id, value) values ($1, $2, 1)", [
    post,
    member,
  ]);

  for (const change of ["type = 'mention'", "created_at = '2099-01-01'", "actor_id = user_id"]) {
    await cannot(author, `update notifications set ${change}`);
  }
  await cannot(author, "delete from notifications");
  await can(author, "update notifications set is_read = true");
});

test("blocking someone doesn't show whether they upvoted a post", async () => {
  await can(member, "insert into votes (post_id, user_id, value) values ($1, $2, 1)", [
    post,
    member,
  ]);

  await can(author, "insert into user_blocks (blocked_id) values ($1)", [member]);
  assert.deepEqual(await read(author, "select type from notifications"), [{ type: "post_upvote" }]);
});

test("only the database can send a notification", async () => {
  await cannot(
    member,
    "insert into notifications (user_id, actor_id, type) values ($1, $2, 'mention')",
    [author, moderator],
  );
});

test("the live signal goes to the right person and says nothing", async () => {
  await can(member, addComment, [post, member, "A secret"]);

  const messages = await sql("select topic, payload, private from realtime.messages");
  assert.deepEqual(messages, [{ topic: `notifications:${author}`, payload: {}, private: true }]);
});

test("people can only listen to their own signals", async () => {
  await can(member, addComment, [post, member, "Nice"]);
  await sql("select set_config('realtime.topic', $1, true)", [`notifications:${author}`]);

  await can(author, "select 1 from realtime.messages");
  await cannot(member, "select 1 from realtime.messages");
  await cannot(null, "select 1 from realtime.messages");
  await cannot(
    member,
    "insert into realtime.messages (topic, extension) values ($1, 'broadcast')",
    [`notifications:${author}`],
  );
});
