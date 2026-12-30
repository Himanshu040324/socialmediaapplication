import { test } from "node:test";
import { openDatabase } from "../support/database.mjs";
import { garden, kitchen, people, post } from "../support/sampleData.mjs";

const { sql, can, cannot } = openDatabase();
const { creator, author, member, neighbor } = people;

const TOO_MANY = "PT429";

// `person` does the action `max` times, and the next time is refused. After the period
// they can do it again. `cleanUp` makes room for the next one, where a second one like it
// isn't possible.
const LIMITS = [
  {
    name: "5 posts an hour",
    max: 5,
    period: "1 hour",
    person: member,
    statement:
      "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', 'Text')",
    values: [garden, member],
  },
  {
    name: "5 comments a minute",
    max: 5,
    period: "1 minute",
    person: member,
    statement: "insert into comments (post_id, author_id, body) values ($1, $2, 'Hi')",
    values: [post, member],
  },
  {
    // The app changes a vote like this. It counts once, not as a new vote and a change.
    name: "30 votes a minute, changed ones too",
    max: 30,
    period: "1 minute",
    person: member,
    statement: `insert into votes (post_id, user_id, value) values ($1, $2, 1)
      on conflict (post_id, user_id) do update set value = -votes.value`,
    values: [post, member],
  },
  {
    name: "30 bookmarks a minute",
    max: 30,
    period: "1 minute",
    person: member,
    statement: "insert into bookmarks (user_id, post_id) values ($1, $2)",
    values: [member, post],
    cleanUp: "delete from bookmarks",
  },
  {
    name: "2 new communities a day",
    max: 2,
    period: "1 day",
    person: member,
    statement: "insert into communities (name, created_by) values ('attic', $1)",
    values: [member],
    cleanUp: "delete from communities where name = 'attic'",
  },
  {
    name: "10 reports an hour",
    max: 10,
    period: "1 hour",
    person: member,
    statement: "select report_content('post', $1, 'spam')",
    values: [post],
    cleanUp: "delete from reports",
  },
  {
    name: "10 new moderators an hour",
    max: 10,
    period: "1 hour",
    person: creator,
    statement: "select add_moderator($1, 'member')",
    values: [garden],
    cleanUp: `delete from community_moderators where user_id = '${member}'`,
  },
  {
    name: "60 blocked people an hour",
    max: 60,
    period: "1 hour",
    person: member,
    statement: "insert into user_blocks (blocked_id) values ($1)",
    values: [author],
    cleanUp: "delete from user_blocks",
  },
];

for (const { name, max, period, person, statement, values, cleanUp } of LIMITS) {
  test(`one person can make at most ${name}`, async () => {
    for (let count = 0; count < max; count += 1) {
      await can(person, statement, values);
      if (cleanUp) await sql(cleanUp);
    }
    await cannot(person, statement, values, TOO_MANY);

    // Instead of waiting, this makes everything they did a bit older.
    await sql(
      `update rate_limits set recent = array(
         select used_at - $1::interval from unnest(recent) as used_at
       )`,
      [period],
    );
    await can(person, statement, values);
  });
}

test("the limit of one person doesn't stop another one", async () => {
  const addPost =
    "insert into posts (community_id, author_id, title, body) values ($1, $2, 'Hi', 'Text')";

  for (let count = 0; count < 5; count += 1) await can(member, addPost, [garden, member]);
  await cannot(member, addPost, [garden, member], TOO_MANY);
  await can(neighbor, addPost, [kitchen, neighbor]);
});

test("nobody can reset their own limits", async () => {
  await cannot(member, "delete from rate_limits");
  await cannot(member, "update rate_limits set recent = '{}'");
});
