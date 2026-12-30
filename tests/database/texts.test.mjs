import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { can, cannot } = openDatabase();
const { admin, moderator, author, member, outsider } = people;

const CHECK_FAILED = "23514";

test("a title or comment needs more than spaces", async () => {
  const addPost = "insert into posts (community_id, author_id, title) values ($1, $2, $3)";
  const addComment = "insert into comments (post_id, author_id, body) values ($1, $2, $3)";

  for (const text of ["", " ", " \n\t "]) {
    await cannot(member, addPost, [garden, member, text], CHECK_FAILED);
    await cannot(member, addComment, [post, member, text], CHECK_FAILED);
    await cannot(author, "select edit_comment($1, $2)", [comment, text], CHECK_FAILED);
  }

  await can(member, addPost, [garden, member, " Hi "]);
  await can(member, addComment, [post, member, "\n."]);
});

test("a profile has room for a short text and normal addresses of pictures", async () => {
  for (const [column, length] of [
    ["bio", 160],
    ["avatar_url", 2048],
    ["banner_url", 2048],
  ]) {
    const change = `update profiles set ${column} = $2 where id = $1`;
    await can(member, change, [member, "a".repeat(length)]);
    await cannot(member, change, [member, "a".repeat(length + 1)], CHECK_FAILED);
    await can(member, change, [member, null]);
  }
});

test("the address of a picture in a post can't be endless", async () => {
  const addPicture = `insert into posts (community_id, author_id, title, type, image_url)
    values ($1, $2, 'Hi', 'image', $3)`;

  await can(member, addPicture, [garden, member, "a".repeat(2048)]);
  await cannot(member, addPicture, [garden, member, "a".repeat(2049)], CHECK_FAILED);
});

test("the description of a community has the length that the form allows", async () => {
  const add = "insert into communities (name, description, created_by) values ($1, $2, $3)";

  // Browsers send a line break as two characters. The form counts it as one.
  await can(member, add, ["attic", "a\r\n".repeat(150), member]);
  await cannot(member, add, ["cellar", "a".repeat(301), member], CHECK_FAILED);
  await cannot(member, add, ["cellar", "\r".repeat(301), member], CHECK_FAILED);
});

test("the reason for a ban can't be endless", async () => {
  const banFromCommunity =
    "insert into community_bans (community_id, user_id, reason) values ($1, $2, $3)";
  const banFromSite = "update profiles set is_banned = true, ban_reason = $2 where id = $1";

  await cannot(moderator, banFromCommunity, [garden, outsider, "a".repeat(301)], CHECK_FAILED);
  await can(moderator, banFromCommunity, [garden, outsider, "a".repeat(300)]);
  await cannot(admin, banFromSite, [member, "a".repeat(301)], CHECK_FAILED);
  await can(admin, banFromSite, [member, "a".repeat(300)]);
});
