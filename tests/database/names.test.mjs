import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { garden, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, member } = people;

const choose = "update profiles set username = $2 where id = $1";

// Like someone who signed up with Google or GitHub a moment ago. They are a member already,
// so that only the missing name can stop them.
const nameless = "00000000-0000-4000-8000-000000000901";
beforeEach(async () => {
  await sql("insert into auth.users (id, email) values ($1, 'new@example.com')", [nameless]);
  await sql("insert into community_members (community_id, user_id) values ($1, $2)", [
    garden,
    nameless,
  ]);
});

test("someone without a username can't write anything that others see", async () => {
  const attempts = [
    ["insert into posts (community_id, author_id, title) values ($1, $2, 'Hi')", garden],
    ["insert into comments (post_id, author_id, body) values ($1, $2, 'Hi')", post],
    ["insert into communities (name, description, created_by) values ('attic', $1, $2)", "Old"],
  ];

  for (const [statement, value] of attempts) await cannot(nameless, statement, [value, nameless]);
  await can(nameless, choose, [nameless, "rose"]);
  for (const [statement, value] of attempts) await can(nameless, statement, [value, nameless]);
});

test("a username can be chosen once, and never be changed or removed", async () => {
  await can(nameless, choose, [nameless, "rose"]);

  for (const name of ["lily", "ROSE", null]) {
    await cannot(nameless, choose, [nameless, name]);
    await cannot(admin, choose, [member, name]);
  }

  const [profile] = await sql("select username from profiles where id = $1", [nameless]);
  assert.equal(profile.username, "rose");
});

test("nobody can take a name that looks official, whatever its capitals", async () => {
  for (const name of ["admin", "Moderator", "SUPPORT", "sma", "deleted"]) {
    await cannot(nameless, choose, [nameless, name], "23505");
  }

  await assert.rejects(
    sql("insert into auth.users (id, email, raw_user_meta_data) values ($1, 'x@y.com', $2)", [
      "00000000-0000-4000-8000-000000000902",
      { username: "Admin" },
    ]),
    { code: "23505" },
  );
});

test("a name that only contains an official word is fine", async () => {
  await can(nameless, choose, [nameless, "badminton_mod"]);
});
