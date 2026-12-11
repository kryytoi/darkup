import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { closeDb, databaseErrorCode, db } from "../lib/db";
import * as tables from "../lib/db/schema";
import { award, grantItem } from "../lib/server/economy";
import { days, definitions, quests } from "../lib/catalog";

async function verify() {
  const database = db();
  const catalog = await database.execute<{
    tables: number;
    migrations: number;
    items: number;
    quests: number;
    days: number;
  }>(sql`select
    (select count(*)::int from information_schema.tables where table_schema='darkup' and table_type='BASE TABLE') as tables,
    (select count(*)::int from darkup_meta.migrations) as migrations,
    (select count(*)::int from darkup.gift_definitions) as items,
    (select count(*)::int from darkup.quests) as quests,
    (select count(*)::int from darkup.daily_rewards) as days`);
  const counts = catalog.rows[0];
  assert.ok(counts.tables >= 21 && counts.migrations >= 1);
  assert.ok(
    counts.items >= definitions.length &&
      counts.quests >= quests.length &&
      counts.days >= days.length,
  );
  console.log("Schema and catalog verified:", counts);

  const uid = randomUUID();
  const email = uid + "@example.invalid";
  const rollback = new Error("rollback verification fixture");
  try {
    await database.transaction(async (tx) => {
      await tx
        .insert(tables.users)
        .values({
          id: uid,
          username: "db-check",
          handle: uid,
          email,
          passwordHash: "inactive",
        });
      await tx.insert(tables.profiles).values({ userId: uid });
      await award(tx, uid, 5, "check", "Database verification", "check");
      await award(tx, uid, 5, "check", "Database verification", "check");
      await grantItem(tx, uid, "drift", "check/skin");
      const [profile] = await tx
        .select()
        .from(tables.profiles)
        .where(eq(tables.profiles.userId, uid));
      assert.equal(profile.balance, 5);
      const items = await tx
        .select({ id: tables.inventory.id })
        .from(tables.inventory)
        .where(eq(tables.inventory.userId, uid));
      assert.equal(items.length, 1);
      throw rollback;
    });
    throw Error("Expected a rollback");
  } catch (error) {
    if (error !== rollback) throw error;
  } finally {
    const fixture = and(
      eq(tables.users.id, uid),
      eq(tables.users.email, email),
    );
    const leftover = await database
      .select({ id: tables.users.id })
      .from(tables.users)
      .where(fixture);
    if (leftover.length) {
      await database.delete(tables.users).where(fixture);
      throw Error("Transaction rollback failed");
    }
  }
  console.log(
    "Verified idempotent balance, inventory write and full transaction rollback.",
  );
}

verify()
  .catch((error) => {
    console.error(
      "Database verification failed (" + databaseErrorCode(error) + ").",
    );
    process.exitCode = 1;
  })
  .finally(closeDb);
