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
  people,
  post,
  removedComment,
  removedPost,
} from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member, outsider } = people;

const addPost =
  "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', 'Text')";
const addPostWithFlair =
  "insert into posts (community_id, author_id, title, body, flair_id) values ($1, $2, 'Hi', 'Text', $3)";
const addComment =
  "insert into comments (post_id, author_id, body, parent_comment_id) values ($1, $2, 'Hi', $3)";
const editPost = "select edit_post($1, 'New text')";
const deletePost = "select delete_post($1)";
const editComment = "select edit_comment($1, 'New text')";
const deleteComment = "select delete_comment($1)";

test("only members of a community can post in it", async () => {
  await cannot(outsider, addPost, [garden, outsider]);
  await cannot(member, addPost, [kitchen, member]);
  await can(member, addPost, [garden, member]);

  await can(outsider, "insert into community_members (community_id, user_id) values ($1, $2)", [
    garden,
    outsider,
  ]);
  await can(outsider, addPost, [garden, outsider]);
});

test("nobody can write in someone else's name", async () => {
  await cannot(member, addPost, [garden, creator]);
  await cannot(member, addPost, [garden, null]);
  await cannot(member, addComment, [post, creator, null]);
  await cannot(member, "insert into communities (name, created_by) values ('attic', $1)", [creator]);
  await cannot(member, "insert into community_members (community_id, user_id) values ($1, $2)", [
    kitchen,
    outsider,
  ]);

  await can(member, addComment, [post, member, null]);
  await can(member, "insert into communities (name, created_by) values ('attic', $1)", [member]);
});

test("a flair can only be used in its own community", async () => {
  await cannot(member, addPostWithFlair, [garden, member, kitchenFlair]);
  await can(member, addPostWithFlair, [garden, member, gardenFlair]);
});

test("nobody can give a new post a date, or pin it", async () => {
  for (const [column, value] of [
    ["created_at", "2099-01-01"],
    ["is_pinned", "true"],
  ]) {
    await cannot(
      member,
      `insert into posts (community_id, author_id, title, body, ${column})
       values ($1, $2, 'Hi', 'Text', '${value}')`,
      [garden, member],
    );
  }
});

test("only the author can change the text of a post or comment", async () => {
  for (const person of [member, creator, moderator, admin]) {
    await cannot(person, editPost, [post], "PT404");
    await cannot(person, editComment, [comment], "PT404");
    await cannot(person, "update posts set body = 'New text', title = 'New' where id = $1", [post]);
    await cannot(person, "update comments set body = 'New text' where id = $1", [comment]);
  }

  await can(author, editPost, [post]);
  await can(author, editComment, [comment]);

  const [changed] = await sql(
    "select posts.body, comments.body as answer from posts join comments on post_id = posts.id where comments.id = $1",
    [comment],
  );
  assert.deepEqual(changed, { body: "New text", answer: "New text" });
});

test("what a moderator removed can't be edited", async () => {
  await cannot(author, editPost, [removedPost], "PT404");
  await cannot(author, editComment, [removedComment], "PT404");
});

test("only the author can delete a post or comment", async () => {
  for (const person of [member, creator, moderator, admin]) {
    await cannot(person, deletePost, [post], "PT404");
    await cannot(person, deleteComment, [comment], "PT404");
    await cannot(person, "delete from posts where id = $1", [post]);
    await cannot(person, "delete from comments where id = $1", [comment]);
  }

  await can(author, deleteComment, [comment]);
  await can(author, deletePost, [post]);
});

test("deleting a post erases its text and its author, but not the comments of others", async () => {
  await can(member, addComment, [post, member, null]);
  await can(author, deletePost, [post]);

  const [deleted] = await sql("select title, body, author_id from posts where id = $1", [post]);
  assert.deepEqual(deleted, { title: "[deleted]", body: null, author_id: null });

  const answers = await sql("select 1 from comments where author_id = $1", [member]);
  assert.equal(answers.length, 1);
});

test("deleting a comment erases its text, but not the replies of others", async () => {
  await can(member, addComment, [post, member, comment]);
  await can(author, deleteComment, [comment]);

  const [deleted] = await sql("select body, author_id from comments where id = $1", [comment]);
  assert.deepEqual(deleted, { body: "[deleted]", author_id: null });

  const replies = await sql("select 1 from comments where parent_comment_id = $1", [comment]);
  assert.equal(replies.length, 1);
});

test("nobody can comment on a deleted post, or reply below another post", async () => {
  await cannot(member, addComment, [post, member, kitchenComment]);

  await can(author, deletePost, [post]);
  await cannot(member, addComment, [post, member, null]);
});
