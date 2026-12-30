import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { garden, kitchen, people } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, creator, moderator, author, member } = people;

const OWN_FOLDERS = ["avatars", "banners", "post-images"];
const COMMUNITY_FOLDERS = ["community-icons", "community-banners"];

const upload = "insert into storage.objects (bucket_id, name, metadata) values ($1, $2, $3)";
const list = "select name from storage.objects where bucket_id = $1 and name = $2";
const remove = "delete from storage.objects where bucket_id = $1 and name = $2";
const PNG = { mimetype: "image/png", size: 1000 };

test("people can only list, add and delete files in their own folder", async () => {
  for (const bucket of OWN_FOLDERS) {
    const file = `${member}/picture.png`;

    for (const person of [author, admin, null]) {
      await cannot(person, upload, [bucket, file, PNG]);
    }
    await can(member, upload, [bucket, file, PNG]);

    for (const person of [author, admin, null]) {
      await cannot(person, list, [bucket, file]);
      await cannot(person, remove, [bucket, file]);
    }
    await can(member, list, [bucket, file]);
    await can(member, remove, [bucket, file]);
  }
});

test("only the creator can list, add and delete the pictures of a community", async () => {
  for (const bucket of COMMUNITY_FOLDERS) {
    const file = `${garden}/picture.png`;

    for (const person of [moderator, member, null]) {
      await cannot(person, upload, [bucket, file, PNG]);
    }
    await cannot(creator, upload, [bucket, `${kitchen}/picture.png`, PNG]);
    await can(creator, upload, [bucket, file, PNG]);

    for (const person of [moderator, member, null]) {
      await cannot(person, list, [bucket, file]);
      await cannot(person, remove, [bucket, file]);
    }
    await can(creator, list, [bucket, file]);
    await can(creator, remove, [bucket, file]);
  }
});

test("only ordinary pictures that aren't too large can be added", async () => {
  const file = `${member}/picture`;
  const MB = 1024 * 1024;

  await cannot(member, upload, ["avatars", file, { mimetype: "image/svg+xml", size: 1000 }]);
  await cannot(member, upload, ["avatars", file, { mimetype: "text/html", size: 1000 }]);
  await cannot(member, upload, ["avatars", file, { mimetype: "image/png", size: 5 * MB + 1 }]);
  await can(member, upload, ["avatars", file, { mimetype: "image/png", size: 5 * MB }]);
});

test("a picture that is still shown can't be deleted", async () => {
  const file = `${member}/picture.png`;
  await can(member, upload, ["avatars", file, PNG]);
  await sql("update profiles set avatar_url = $2 where id = $1", [
    member,
    `https://project.invalid/storage/v1/object/public/avatars/${file}`,
  ]);

  await cannot(member, remove, ["avatars", file]);

  await sql("update profiles set avatar_url = null where id = $1", [member]);
  await can(member, remove, ["avatars", file]);
});
