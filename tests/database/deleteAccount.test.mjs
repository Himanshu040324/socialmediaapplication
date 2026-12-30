import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, creator, author, member, bannedUser, bannedMember } = people;

const deleteAccount = "select delete_account()";

// The database only deletes the account of someone who signed in a moment ago.
async function signIn(person, { minutesAgo = 0, sessionOf = person } = {}) {
  await sql(
    `insert into auth.sessions (id, user_id, created_at)
     values ($1, $2, now() - make_interval(mins => $3))`,
    [person, sessionOf, minutesAgo],
  );
}

async function countProfiles(person) {
  return (await sql("select 1 from profiles where id = $1", [person])).length;
}

async function signUp(id, username, email) {
  await sql("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
    id,
    email,
    { username },
  ]);
}

test("deleting an account keeps its posts and comments, without the name", async () => {
  await signIn(author);
  await can(author, deleteAccount);

  assert.equal(await countProfiles(author), 0);
  assert.deepEqual(await sql("select author_id, body from posts where id = $1", [post]), [
    { author_id: null, body: "Mine are red" },
  ]);
  assert.deepEqual(await sql("select author_id, body from comments where id = $1", [comment]), [
    { author_id: null, body: "They taste good" },
  ]);
});

test("deleting an account keeps everything that other people wrote", async () => {
  const addReply =
    "insert into comments (post_id, author_id, body, parent_comment_id) values ($1, $2, 'Hi', $3)";
  await can(member, addReply, [post, member, comment]);

  const countContent = `select
    (select count(*)::int from communities) as communities,
    (select count(*)::int from posts) as posts,
    (select count(*)::int from comments) as comments,
    (select count(*)::int from profiles) as people`;
  const [before] = await sql(countContent);

  for (const person of [author, creator]) {
    await signIn(person);
    await can(person, deleteAccount);
  }

  const [now] = await sql(countContent);
  assert.deepEqual(now, { ...before, people: before.people - 2 });
  const [reply] = await sql("select body from comments where author_id = $1", [member]);
  assert.equal(reply.body, "Hi");
});

test("deleting an account deletes its votes and private lists", async () => {
  await can(member, "insert into votes (post_id, user_id, value) values ($1, $2, 1)", [
    post,
    member,
  ]);
  await can(member, "insert into bookmarks (user_id, post_id) values ($1, $2)", [member, post]);
  await can(member, "insert into user_blocks (blocked_id) values ($1)", [creator]);

  await signIn(member);
  await can(member, deleteAccount);

  const [left] = await sql(`select
    (select count(*)::int from votes) as votes,
    (select count(*)::int from bookmarks) as bookmarks,
    (select count(*)::int from user_blocks) as blocks`);
  assert.deepEqual(left, { votes: 0, bookmarks: 0, blocks: 0 });

  const [{ score }] = await sql("select score from posts where id = $1", [post]);
  assert.equal(score, 0);
});

test("it needs a new sign-in by the same person", async () => {
  await cannot(author, deleteAccount, [], "PT403");

  await signIn(author, { minutesAgo: 11 });
  await cannot(author, deleteAccount, [], "PT403");

  await signIn(member, { sessionOf: creator });
  await cannot(member, deleteAccount, [], "PT403");

  assert.equal(await countProfiles(author), 1);
});

test("nobody can delete someone else's account", async () => {
  for (const person of [member, creator, admin]) {
    await cannot(person, "delete from profiles where id = $1", [author]);
    await cannot(person, "delete from auth.users where id = $1", [author]);
  }
});

test("the last admin can't delete their account", async () => {
  await signIn(admin);
  await cannot(admin, deleteAccount, [], "PT409");

  await sql("update profiles set role = 'admin' where id = $1", [member]);
  await can(admin, deleteAccount);
});

test("deleting an account doesn't end a ban", async () => {
  const [newUser, newMember] = [
    "00000000-0000-4000-8000-000000000901",
    "00000000-0000-4000-8000-000000000902",
  ];

  for (const person of [bannedUser, bannedMember]) {
    await signIn(person);
    await can(person, deleteAccount);
  }
  await signUp(newUser, "fresh_start", "BannedUser@example.com");
  await signUp(newMember, "clean_slate", "bannedMember@example.com");

  const [profile] = await sql("select is_banned, ban_reason from profiles where id = $1", [newUser]);
  assert.deepEqual(profile, { is_banned: true, ban_reason: "Spam" });
  const bans = await sql("select reason from community_bans where community_id = $1", [garden]);
  assert.deepEqual(bans, [{ reason: "Rude" }]);
});

test("nobody can take the name of a deleted account", async () => {
  await signIn(author);
  await can(author, deleteAccount);

  // Someone who has a username can't choose another one.
  await sql("update profiles set username = null where id = $1", [member]);
  await cannot(member, "update profiles set username = 'Author' where id = $1", [member], "23505");
  await assert.rejects(
    signUp("00000000-0000-4000-8000-000000000901", "AUTHOR", "new@example.com"),
    { code: "23505" },
  );
});
