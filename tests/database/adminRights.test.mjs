import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { people } from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { admin, creator, moderator, member, bannedUser } = people;

const changeRole = "update profiles set role = $2 where id = $1";
const changeBan = "update profiles set is_banned = $2, ban_reason = $3 where id = $1";

test("nobody can make themselves or someone else an admin", async () => {
  for (const person of [creator, moderator, member, null]) {
    await cannot(person, changeRole, [member, "admin"]);
    await cannot(person, changeRole, [person ?? member, "admin"]);
  }

  await can(admin, changeRole, [member, "admin"]);
});

test("nobody becomes an admin by signing up", async () => {
  await sql(
    `insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data)
     values ('00000000-0000-4000-8000-000000000999', 'new@example.com', $1, $1)`,
    [{ username: "newcomer", role: "admin" }],
  );

  const [profile] = await sql("select role from profiles where username = 'newcomer'");
  assert.equal(profile.role, "user");
});

test("nobody can add a profile", async () => {
  await sql("delete from profiles where id = $1", [member]);
  await cannot(member, "insert into profiles (id, username, role) values ($1, 'me', 'admin')", [
    member,
  ]);
});

test("only admins can ban people from the site, and nobody can lift their own ban", async () => {
  for (const person of [creator, moderator, member]) {
    await cannot(person, changeBan, [creator, true, "No reason"]);
  }
  await cannot(bannedUser, changeBan, [bannedUser, false, null]);
  await cannot(bannedUser, "update profiles set ban_reason = null where id = $1", [bannedUser]);

  await can(admin, changeBan, [member, true, "Spam"]);
  await can(admin, changeBan, [bannedUser, false, null]);
});

test("an admin who is banned has no admin rights any more", async () => {
  await sql(changeBan, [admin, true, "Spam"]);

  await cannot(admin, changeBan, [admin, false, null]);
  await cannot(admin, changeRole, [member, "admin"]);
  assert.equal((await read(admin, "select id from profiles")).length, 1, "only their own");
  await cannot(admin, "select 1 from readable_posts where is_removed and body is not null");
});

test("people can change their own profile and nobody else's", async () => {
  const changeBio = "update profiles set bio = 'Hello' where id = $1";

  await can(member, changeBio, [member]);
  await cannot(member, changeBio, [creator]);
});

test("only admins can see who is an admin or banned", async () => {
  const everyone = "select role, is_banned, ban_reason from profiles";

  assert.equal((await read(member, everyone)).length, 1, "only their own");
  assert.equal((await read(admin, everyone)).length, Object.keys(people).length);
  await cannot(member, "select role from public_profiles", [], "42703");
});

test("only admins can delete a community", async () => {
  const remove = "delete from communities where name = 'garden'";

  for (const person of [creator, moderator, member]) await cannot(person, remove);
  await can(admin, remove);
});
