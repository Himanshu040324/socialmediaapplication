import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { read, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member } = people;

const block = "insert into user_blocks (blocked_id) values ($1)";
const unblock = "delete from user_blocks where blocked_id = $1";
const addPost =
  "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', 'Text')";
const addComment = "insert into comments (post_id, author_id, body) values ($1, $2, $3)";
const seePost = "select 1 from readable_posts where id = $1";
const seeComment = "select 1 from readable_comments where id = $1 and body is not null";

test("posts and comments by a blocked person are hidden until they are unblocked", async () => {
  await can(member, block, [author]);
  await cannot(member, seePost, [post]);
  await cannot(member, seeComment, [comment]);

  await can(member, unblock, [author]);
  await can(member, seePost, [post]);
  await can(member, seeComment, [comment]);
});

test("a block changes nothing for anyone else", async () => {
  await can(member, addPost, [garden, member]);
  await can(member, block, [author]);

  await can(creator, seePost, [post]);
  // The blocked person can still see and answer everything, so they don't notice.
  const [theirPost] = await read(author, "select id from readable_posts where author_id = $1", [
    member,
  ]);
  await can(author, addComment, [theirPost.id, author, "Hello @member"]);
});

test("there are no notifications about a blocked person's comments, old or new", async () => {
  const seeNotifications = "select 1 from notifications where type = 'mention'";

  await can(author, addComment, [post, author, "Hello @member"]);
  await can(member, seeNotifications);

  await can(member, block, [author]);
  await cannot(member, seeNotifications);

  await can(author, addComment, [post, author, "Hello again @member"]);
  await can(member, unblock, [author]);
  assert.equal((await read(member, seeNotifications)).length, 1, "only the one from before");
});

test("an upvote notification stays, or it would tell who gave the vote", async () => {
  await can(member, "insert into votes (post_id, user_id, value) values ($1, $2, 1)", [
    post,
    member,
  ]);
  await can(author, block, [member]);

  await can(author, "select 1 from notifications where type = 'post_upvote'");
});

test("moderators and admins still see the people they blocked", async () => {
  for (const person of [creator, moderator, admin]) {
    await can(person, block, [author]);
    await can(person, `${seePost} and author_is_blocked and body is not null`, [post]);
    await can(person, `${seeComment} and author_is_blocked`, [comment]);
  }
});

test("nobody can block for someone else, or block themselves", async () => {
  await cannot(member, "insert into user_blocks (blocker_id, blocked_id) values ($1, $2)", [
    author,
    creator,
  ]);
  await cannot(member, block, [member], "23514");
});
