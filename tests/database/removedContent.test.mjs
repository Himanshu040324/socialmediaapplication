import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, people, post, removedComment, removedPost } from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member, outsider, neighbor } = people;

// What a person gets when they read a removed post and a removed comment like the app does.
async function readRemoved(person) {
  const [{ body, image_url, link_url }] = await read(
    person,
    "select body, image_url, link_url from readable_posts where id = $1",
    [removedPost],
  );
  const [{ body: answer }] = await read(
    person,
    "select body from readable_comments where id = $1",
    [removedComment],
  );
  return { body, image_url, link_url, answer };
}

test("removed text can only be read by its author, the moderators and admins", async () => {
  for (const person of [author, creator, moderator, admin]) {
    const { body, answer } = await readRemoved(person);
    assert.deepEqual({ body, answer }, { body: "Buy this", answer: "Buy that" });
  }

  // `neighbor` moderates another community.
  for (const person of [member, outsider, neighbor]) {
    const { body, answer } = await readRemoved(person);
    assert.deepEqual({ body, answer }, { body: null, answer: null });
  }
});

test("the image and the link of a removed post are hidden too", async () => {
  await sql("update posts set type = 'image', image_url = 'https://x.test/a.png' where id = $1", [
    removedPost,
  ]);
  assert.equal((await readRemoved(author)).image_url, "https://x.test/a.png");
  assert.equal((await readRemoved(member)).image_url, null);

  await sql(
    "update posts set type = 'link', image_url = null, link_url = 'https://x.test' where id = $1",
    [removedPost],
  );
  assert.equal((await readRemoved(author)).link_url, "https://x.test");
  assert.equal((await readRemoved(member)).link_url, null);
});

test("nobody can go around that by reading the tables directly", async () => {
  for (const person of [member, author, moderator, admin]) {
    await cannot(person, "select body from posts");
    await cannot(person, "select image_url from posts");
    await cannot(person, "select link_url from posts");
    await cannot(person, "select body from comments");
  }
});

test("everyone with an account can read what was not removed", async () => {
  for (const person of [member, outsider, neighbor]) {
    await can(person, "select 1 from readable_posts where id = $1 and body = 'Mine are red'", [post]);
    await can(person, "select 1 from readable_comments where id = $1 and body is not null", [
      comment,
    ]);
  }
});
