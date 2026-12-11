import { neon } from "@neondatabase/serverless";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { Client } from "pg";
import {
  achievements,
  caseDefs,
  days,
  definitions,
  quests,
  rewardName,
} from "../lib/catalog";
import { closeDb, databaseErrorCode, db, isNeon } from "../lib/db";
import * as tables from "../lib/db/schema";

type Statement = { sql: string; params?: unknown[] };

function migrationPlan(): Statement[] {
  const migrations = readMigrationFiles({ migrationsFolder: "drizzle" });
  const statements: Statement[] = [
    { sql: "SELECT pg_advisory_xact_lock(150349107)" },
    { sql: "CREATE SCHEMA IF NOT EXISTS darkup_meta" },
    {
      sql: "CREATE TABLE IF NOT EXISTS darkup_meta.migrations (stamp bigint PRIMARY KEY, hash text NOT NULL)",
    },
  ];

  for (const { folderMillis, hash, sql } of migrations) {
    if (!Number.isSafeInteger(folderMillis) || !/^[a-f0-9]{64}$/.test(hash)) {
      throw new Error("Invalid migration journal entry");
    }
    // The checksum decision runs under the same transaction lock as the DDL.
    // Both interpolated values come from the checked local migration files.
    statements.push({
      sql: `DO $darkup_migration$
      DECLARE previous_hash text;
      BEGIN
        SELECT hash INTO previous_hash FROM darkup_meta.migrations WHERE stamp = ${folderMillis};
        IF FOUND THEN
          IF previous_hash <> '${hash}' THEN
            RAISE EXCEPTION 'Applied migration checksum changed' USING ERRCODE = 'DU001';
          END IF;
          RETURN;
        END IF;
        ${sql.join("\n")}
        INSERT INTO darkup_meta.migrations (stamp, hash) VALUES (${folderMillis}, '${hash}');
      END
      $darkup_migration$`,
    });
  }

  const builder = db();
  statements.push(
    builder
      .insert(tables.frames)
      .values([
        { id: "plain", name: "Классика" },
        { id: "frost-frame", name: "Иней" },
        { id: "vip", name: "Полярное золото" },
      ])
      .onConflictDoNothing()
      .toSQL(),
    builder
      .insert(tables.giftDefs)
      .values(definitions)
      .onConflictDoNothing()
      .toSQL(),
    builder
      .insert(tables.questDefs)
      .values(quests)
      .onConflictDoNothing()
      .toSQL(),
    builder
      .insert(tables.caseDefsTable)
      .values(caseDefs)
      .onConflictDoNothing()
      .toSQL(),
    builder
      .insert(tables.achievementDefs)
      .values(achievements)
      .onConflictDoNothing()
      .toSQL(),
    builder
      .insert(tables.dailyDefs)
      .values(
        days.map((reward, i) => ({
          day: i + 1,
          label: rewardName(reward),
          reward,
        })),
      )
      .onConflictDoNothing()
      .toSQL(),
  );
  return statements;
}

async function migrate() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is required.");
    process.exitCode = 1;
    return;
  }
  const statements = migrationPlan();
  if (isNeon(url)) {
    const query = neon(url, {
      fetchOptions: { signal: AbortSignal.timeout(90000) },
    });
    await query.transaction(
      statements.map((s) => query.query(s.sql, s.params)),
    );
  } else {
    const client = new Client({
      connectionString: url,
      connectionTimeoutMillis: 15000,
    });
    try {
      await client.connect();
      await client.query("BEGIN");
      try {
        for (const { sql, params } of statements)
          await client.query(sql, params);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
      }
    } finally {
      await client.end();
    }
  }
  console.log("darkup migrations verified and catalog seeded.");
}

migrate()
  .catch((error: unknown) => {
    const code = databaseErrorCode(error);
    console.error(
      code === "DU001"
        ? "Applied migration checksum changed."
        : "Migration failed (" + code + ").",
    );
    process.exitCode = 1;
  })
  .finally(closeDb);
