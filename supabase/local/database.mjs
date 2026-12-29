import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

// Builds the whole database in memory, from the migrations and nothing else. PGlite is
// PostgreSQL inside Node, so this needs no Docker, no account and no internet.
//
// The caller is a superuser. Use `set role authenticated` and `request.jwt.claims` to see
// the database like a signed-in person.
export async function createDatabase() {
  const db = new PGlite();

  // The superuser is called supabase_admin on Supabase and postgres in PGlite. A role
  // can't rename itself, so another one does it.
  await db.exec(`
    create role helper superuser;
    set session authorization helper;
    alter role postgres rename to supabase_admin;
    set session authorization supabase_admin;
    drop role helper;
  `);
  await db.exec(read("platform.sql"));

  await db.exec("set session authorization postgres");
  for (const file of readdirSync(new URL("../migrations", import.meta.url)).sort()) {
    try {
      await db.exec(read(`../migrations/${file}`));
    } catch (error) {
      throw new Error(`${file}: ${error.message}`, { cause: error });
    }
  }
  await db.exec("set session authorization supabase_admin");

  return db;
}
