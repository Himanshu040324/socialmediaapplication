// Compares the database that the migrations build with the live one, and lists every
// difference. It only reads the live database. Run it with: npm run db:check
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./database.mjs";

const structureFile = new URL("structure.sql", import.meta.url);

async function getLocalStructure() {
  const db = await createDatabase();
  const results = await db.exec(readFileSync(structureFile, "utf8"));
  await db.close();
  return results.find((result) => result.rows.length > 0).rows[0].structure;
}

function getLiveStructure() {
  const output = execSync(
    "npx supabase@2 db query --linked --agent no --output json --file supabase/local/structure.sql",
    {
      cwd: fileURLToPath(new URL("../..", import.meta.url)),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
      maxBuffer: 50 * 1024 * 1024,
    }
  );
  return JSON.parse(output)[0].structure;
}

const local = await getLocalStructure();
const live = getLiveStructure();
let differences = 0;

for (const section of new Set([...Object.keys(local), ...Object.keys(live)])) {
  const inMigrations = local[section] ?? {};
  const inLive = live[section] ?? {};
  const names = new Set([...Object.keys(inMigrations), ...Object.keys(inLive)]);
  const different = [...names].filter((name) => inMigrations[name] !== inLive[name]);

  console.log(`${section}: ${names.size} compared, ${different.length} different`);
  for (const name of different) {
    console.log(`  ${name}`);
    console.log(`    migrations: ${inMigrations[name] ?? "(missing)"}`);
    console.log(`    live:       ${inLive[name] ?? "(missing)"}`);
  }
  differences += different.length;
}

process.exitCode = differences > 0 ? 1 : 0;
