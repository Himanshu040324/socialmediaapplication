import assert from "node:assert/strict";
import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { comment, garden, kitchenComment, kitchenPost, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { admin, creator, author, member, outsider } = people;

// Posts and comments work the same way, so every test runs for both.
const KINDS = [
  { name: "post", table: "posts", votes: "votes", column: "post_id", id: post, other: kitchenPost },
  {
    name: "comment",
    table: "comments",
    votes: "comment_votes",
    column: "comment_id",
    id: comment,
    other: kitchenComment,
  },
];

for (const { name, table, votes, column, id, other } of KINDS) {
  const addVote = `insert into ${votes} (${column}, user_id, value) values ($1, $2, $3)`;
  // How the app saves a vote.
  const saveVote = `${addVote} on conflict (${column}, user_id) do update set value = excluded.value`;
  const undoVote = `delete from ${votes} where ${column} = $1 and user_id = $2`;

  async function assertScore(expected) {
    const [row] = await sql(
      `select score, (select coalesce(sum(value), 0)::int from ${votes} where ${column} = $1) as total
       from ${table} where id = $1`,
      [id],
    );
    assert.deepEqual(row, { score: expected, total: expected });
  }

  test(`the score of a ${name} follows giving, switching and undoing a vote`, async () => {
    await can(member, saveVote, [id, member, 1]);
    await assertScore(1);
    await can(outsider, saveVote, [id, outsider, 1]);
    await assertScore(2);

    await can(member, saveVote, [id, member, -1]);
    await assertScore(0);
    await can(member, saveVote, [id, member, -1]);
    await assertScore(0);

    await can(member, undoVote, [id, member]);
    await assertScore(1);
    await can(outsider, undoVote, [id, outsider]);
    await assertScore(0);
  });

  test(`one person has one vote on a ${name}, worth one point`, async () => {
    await can(member, addVote, [id, member, 1]);
    await cannot(member, addVote, [id, member, 1], "23505");
    await cannot(outsider, addVote, [id, outsider, 100], "23514");
    await assertScore(1);
  });

  test(`nobody can vote on a ${name} for someone else, or change their vote`, async () => {
    await cannot(member, addVote, [id, outsider, 1]);

    await can(outsider, addVote, [id, outsider, 1]);
    for (const person of [member, creator, admin]) {
      await cannot(person, undoVote, [id, outsider]);
      await cannot(person, `update ${votes} set value = -1 where user_id = $1`, [outsider]);
    }
    await assertScore(1);
  });

  test(`a vote can't be moved to another ${name}`, async () => {
    await can(member, addVote, [id, member, 1]);
    await cannot(member, `update ${votes} set ${column} = $1 where user_id = $2`, [other, member]);
    await assertScore(1);
  });

  test(`nobody can set the score of a ${name} directly`, async () => {
    for (const person of [author, creator, admin]) {
      await cannot(person, `update ${table} set score = 100 where id = $1`, [id]);
    }
  });
}

test("a new post or comment can't start with a score", async () => {
  await cannot(
    member,
    "insert into posts (community_id, author_id, title, body, score) values ($1, $2, 'Hi', 'Text', 100)",
    [garden, member],
  );
  await cannot(
    member,
    "insert into comments (post_id, author_id, body, score) values ($1, $2, 'Hi', 100)",
    [post, member],
  );
});
