// Some rules are written down twice: in the app, to show a message, and in the database,
// because a request can skip the app. These tests fail when only one of them was changed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCEPTED_TYPES, AVATARS, BANNERS, POST_IMAGES } from "@/lib/images/rules";
import { getUnbannableIds, MODERATOR_LIMIT } from "@/lib/moderators";
import { getRateLimitError } from "@/lib/rateLimits";
import { REPORT_REASONS } from "@/lib/reportReasons";
import { getCommentError, getNameError, getPostBodyError } from "@/lib/validation";
import { openDatabase } from "../support/database.mjs";
import { garden, people, post } from "../support/sampleData.mjs";

const { sql, read, can, cannot } = openDatabase();
const { creator, moderator, member } = people;

const CHECK_FAILED = "23514";

test("names of people and communities", async () => {
  const rename = "update profiles set username = $2 where id = $1";
  const addCommunity = "insert into communities (name, created_by) values ($2, $1)";

  for (const name of ["ab", "abc", "a".repeat(30), "a".repeat(31), "with space", "A_1", "é_é", ""]) {
    for (const statement of [rename, addCommunity]) {
      await sql("delete from rate_limits");
      if (getNameError(name)) await cannot(member, statement, [member, name], CHECK_FAILED);
      else await can(member, statement, [member, name]);
    }
  }
});

test("the longest comment", async () => {
  const addComment = "insert into comments (post_id, author_id, body) values ($1, $2, $3)";
  const longest = "a".repeat(10000);

  assert.equal(getCommentError(longest), null);
  await can(member, addComment, [post, member, longest]);
  assert.notEqual(getCommentError(`${longest}a`), null);
  await cannot(member, addComment, [post, member, `${longest}a`], CHECK_FAILED);
});

test("the longest post", async () => {
  const addPost =
    "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', $3)";
  const longest = "a".repeat(40000);

  assert.equal(getPostBodyError(longest), null);
  await can(member, addPost, [garden, member, longest]);
  assert.notEqual(getPostBodyError(`${longest}a`), null);
  await cannot(member, addPost, [garden, member, `${longest}a`], CHECK_FAILED);
});

test("the size and type of pictures", async () => {
  const buckets = await sql(
    "select id, file_size_limit::int as size, allowed_mime_types as types from storage.buckets",
  );

  for (const { bucket, maxSize } of [POST_IMAGES, AVATARS, BANNERS]) {
    const { size, types } = buckets.find(({ id }) => id === bucket);
    assert.equal(size, maxSize, bucket);
    assert.equal(types.join(","), ACCEPTED_TYPES, bucket);
  }
});

test("the reasons for a report", async () => {
  const report = "select report_content('post', $1, $2)";

  for (const { value } of REPORT_REASONS) {
    await can(member, report, [post, value]);
    await sql("delete from reports");
  }
  await cannot(member, report, [post, "boring"], CHECK_FAILED);
});

test("the number of moderators", async () => {
  // The sample data has one already.
  for (let number = 1; number <= MODERATOR_LIMIT; number += 1) {
    const id = `00000000-0000-4000-8000-0000000009${String(number).padStart(2, "0")}`;
    await sql("insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)", [
      id,
      `helper${number}@example.com`,
      { username: `helper${number}` },
    ]);
    await sql("insert into community_members (community_id, user_id) values ($1, $2)", [garden, id]);
    await sql("delete from rate_limits");

    const add = "select add_moderator($1, $2)";
    if (number < MODERATOR_LIMIT) await can(creator, add, [garden, `helper${number}`]);
    else await cannot(creator, add, [garden, `helper${number}`], "PT409");
  }
});

test("every limit against spam has its own message", async () => {
  const limits = await sql(`
    select distinct split_part(encode(tgargs, 'escape'), '\\000', 1) as action
    from pg_trigger
    where tgfoid = 'enforce_rate_limit'::regproc
  `);
  assert.ok(limits.length > 5);

  for (const { action } of limits) {
    const message = getRateLimitError({ code: "PT429", details: action, hint: "60" });
    assert.ok(!message.includes("doing that"), `lib/rateLimits.js has no words for "${action}"`);
  }
});

test('who the menu offers to "Ban"', async () => {
  for (const viewer of [creator, moderator]) {
    const unbannable = getUnbannableIds({
      viewerId: viewer,
      creatorId: creator,
      moderatorIds: [moderator],
    });

    for (const target of [creator, moderator, member]) {
      const [{ allowed }] = await read(
        viewer,
        "select can_ban_from_community($1, $2) as allowed",
        [garden, target],
      );
      assert.equal(allowed, !unbannable.includes(target));
    }
  }
});
