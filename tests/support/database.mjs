import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach } from "node:test";
import { createDatabase } from "../../supabase/local/database.mjs";
import { addSampleData, people } from "./sampleData.mjs";

// The code of an error when the access rules refuse something.
const REFUSED = "42501";

const names = new Map(Object.entries(people).map(([name, id]) => [id, name]));

// Gives a test file its own database in memory, with the sample data. Every change is
// undone after each test, so the tests don't depend on each other.
//
// `person` is one of the people in sampleData.mjs, or null for a visitor without an account.
export function openDatabase() {
  let db;

  before(async () => {
    db = await createDatabase();
    await addSampleData(db);
  });
  after(() => db?.close());
  beforeEach(() => db.exec("begin"));
  afterEach(() => db.exec("rollback"));

  // Reads or prepares something without any rules.
  async function sql(statement, params) {
    const { rows } = await db.query(statement, params);
    return rows;
  }

  // Does what the app's API does with a request: it takes on the rights of the person.
  async function request(person, statement, params) {
    const role = person ? "authenticated" : "anon";
    const claims = person ? { role, sub: person, session_id: person } : { role };
    const setRole =
      "select set_config('role', $1, true), set_config('request.jwt.claims', $2, true)";

    // An error would end the test's transaction. This goes back to just before it.
    await db.exec("savepoint request");
    try {
      await db.query(setRole, [role, JSON.stringify(claims)]);
      const result = await db.query(statement, params);
      await db.query(setRole, ["none", ""]);
      return result;
    } catch (error) {
      await db.exec("rollback to savepoint request");
      throw error;
    }
  }

  // The rows that a person gets.
  async function read(person, statement, params) {
    const { rows } = await request(person, statement, params);
    return rows;
  }

  // Fails unless the person can do this, and it finds or changes at least one row.
  async function can(person, statement, params) {
    const { rows, affectedRows } = await request(person, statement, params);
    assert.ok(
      rows.length + affectedRows > 0,
      `${names.get(person) ?? "a visitor"} should be able to do this: ${statement}`,
    );
  }

  // Fails unless the person is refused, or finds and changes nothing. Any other error fails
  // too, so that a mistake in the statement doesn't look like a refusal. With a `code`, only
  // an error with that code will do.
  async function cannot(person, statement, params, code) {
    let result;
    try {
      result = await request(person, statement, params);
    } catch (error) {
      if (error.code === (code ?? REFUSED)) return;
      throw error;
    }

    const name = names.get(person) ?? "a visitor";
    assert.ok(!code, `${name} should get the error ${code} for this: ${statement}`);
    assert.equal(
      result.rows.length + result.affectedRows,
      0,
      `${name} should not be able to do this: ${statement}`,
    );
  }

  return { sql, read, can, cannot };
}
