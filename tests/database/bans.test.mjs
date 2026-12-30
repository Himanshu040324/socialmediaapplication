import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, kitchen, kitchenPost, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, creator, author, bannedUser, bannedMember } = people;

const addPost =
  "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', 'Text')";
const addComment = "insert into comments (post_id, author_id, body) values ($1, $2, 'Hi')";
const addVote = "insert into votes (post_id, user_id, value) values ($1, $2, 1)";
const addCommentVote = "insert into comment_votes (comment_id, user_id, value) values ($1, $2, 1)";
const join = "insert into community_members (community_id, user_id) values ($1, $2)";

// Everything that `person` can write, as [statement, values].
const getActions = (person) => [
  [addPost, [garden, person]],
  [addComment, [post, person]],
  [addVote, [post, person]],
  [addCommentVote, [comment, person]],
  [join, [kitchen, person]],
  ["insert into communities (name, created_by) values ('attic', $1)", [person]],
  ["insert into bookmarks (user_id, post_id) values ($1, $2)", [person, post]],
  ["insert into user_blocks (blocked_id) values ($1)", [author]],
  ["update profiles set bio = 'Hello' where id = $1", [person]],
  ["select report_content('post', $1, 'spam')", [kitchenPost]],
  ["insert into storage.objects (bucket_id, name) values ('avatars', $1 || '/a.png')", [person]],
];

test("someone who is banned from the site can't write anything", async () => {
  for (const [statement, values] of getActions(bannedUser)) {
    await cannot(bannedUser, statement, values);
  }

  // The same person can do all of it without the ban, so it is really the ban that stops them.
  await sql("update profiles set is_banned = false where id = $1", [bannedUser]);
  for (const [statement, values] of getActions(bannedUser)) {
    await can(bannedUser, statement, values);
  }
});

test("someone who is banned from the site can't change or delete what they wrote", async () => {
  await sql("update profiles set is_banned = true where id = $1", [author]);

  await cannot(author, "select edit_post($1, 'New')", [post]);
  await cannot(author, "select delete_post($1)", [post]);
  await cannot(author, "select edit_comment($1, 'New')", [comment]);
  await cannot(author, "select delete_comment($1)", [comment]);
});

test("a creator who is banned from the site can't moderate", async () => {
  const removePost = "update posts set is_removed = true where id = $1";

  await sql("update profiles set is_banned = true where id = $1", [creator]);
  await cannot(creator, removePost, [post]);
});

test("someone who is banned from a community can't write there, but can elsewhere", async () => {
  await cannot(bannedMember, join, [garden, bannedMember]);
  await cannot(bannedMember, addComment, [post, bannedMember]);
  await cannot(bannedMember, addVote, [post, bannedMember]);
  await cannot(bannedMember, addCommentVote, [comment, bannedMember]);

  // Even as a member, which the ban normally ends.
  await sql(join, [garden, bannedMember]);
  await cannot(bannedMember, addPost, [garden, bannedMember]);

  await can(bannedMember, join, [kitchen, bannedMember]);
  await can(bannedMember, addPost, [kitchen, bannedMember]);
  await can(bannedMember, addComment, [kitchenPost, bannedMember]);
  await can(bannedMember, addVote, [kitchenPost, bannedMember]);
});

test("a ban from a community ends the membership", async () => {
  await can(creator, "insert into community_bans (community_id, user_id) values ($1, $2)", [
    garden,
    author,
  ]);

  const memberships = await sql(
    "select 1 from community_members where community_id = $1 and user_id = $2",
    [garden, author],
  );
  assert.equal(memberships.length, 0);
});

test("nobody can lift their own ban from a community", async () => {
  const lift = "delete from community_bans where user_id = $1";

  await cannot(bannedMember, lift, [bannedMember]);
  await cannot(bannedMember, "update community_bans set user_id = $2 where user_id = $1", [
    bannedMember,
    admin,
  ]);
  await can(creator, lift, [bannedMember]);
});
