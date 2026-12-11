import { sql } from "drizzle-orm";
import {
  pgSchema,
  uuid,
  text,
  integer,
  timestamp,
  date,
  boolean,
  jsonb,
  primaryKey,
  unique,
  index,
  check,
} from "drizzle-orm/pg-core";
import type { GameId } from "../catalog";

export const zone = pgSchema("darkup");
const id = () => uuid().primaryKey().defaultRandom();
const created = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const time = (name: string) => timestamp(name, { withTimezone: true });
export const users = zone.table("users", {
  id: id(),
  username: text().notNull(),
  handle: text().notNull().unique(),
  email: text().notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: created(),
});
const owner = () =>
  uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
export const frames = zone.table("profile_frames", {
  id: text().primaryKey(),
  name: text().notNull(),
});
export const profiles = zone.table(
  "profiles",
  {
    userId: owner().primaryKey(),
    balance: integer().notNull().default(0),
    xp: integer().notNull().default(0),
    points: integer().notNull().default(10),
    plays: integer().notNull().default(0),
    avatar: text().notNull().default("bear"),
    frame: text()
      .notNull()
      .default("plain")
      .references(() => frames.id),
    lastVisit: date("last_visit"),
    streak: integer().notNull().default(0),
  },
  (t) => [
    check(
      "profile_totals",
      sql`${t.balance} >= 0 and ${t.points} >= 0 and ${t.xp} >= 0`,
    ),
  ],
);
export const settings = zone.table("user_settings", {
  userId: owner().primaryKey(),
  sound: boolean().notNull().default(true),
});
export const sessions = zone.table(
  "auth_sessions",
  {
    token: text().primaryKey(),
    userId: owner(),
    expiresAt: time("expires_at").notNull(),
  },
  (t) => [
    index("auth_expiry").on(t.expiresAt),
    index("auth_owner").on(t.userId),
  ],
);
export const limits = zone.table(
  "rate_limits",
  {
    key: text().primaryKey(),
    count: integer().notNull(),
    until: time("until").notNull(),
  },
  (t) => [index("limit_expiry").on(t.until)],
);
export const ledger = zone.table(
  "star_transactions",
  {
    id: id(),
    userId: owner(),
    amount: integer().notNull(),
    reason: text().notNull(),
    type: text().notNull(),
    key: text().notNull(),
    createdAt: created(),
  },
  (t) => [
    unique().on(t.userId, t.key),
    index("ledger_owner_date").on(t.userId, t.createdAt),
    check("positive_award", sql`${t.amount}>0`),
  ],
);
export const giftDefs = zone.table("gift_definitions", {
  id: text().primaryKey(),
  name: text().notNull(),
  kind: text().notNull(),
  rarity: integer().notNull(),
  cost: integer().notNull(),
  category: text().notNull(),
  description: text().notNull(),
});
export const inventory = zone.table(
  "inventory_items",
  {
    id: id(),
    userId: owner(),
    definition: text()
      .notNull()
      .references(() => giftDefs.id),
    source: text().notNull(),
    level: integer().notNull().default(1),
    createdAt: created(),
  },
  (t) => [
    unique().on(t.userId, t.source),
    index("inventory_owner").on(t.userId, t.createdAt),
  ],
);
export const giftsTable = zone.table("gifts", {
  itemId: uuid("item_id")
    .primaryKey()
    .references(() => inventory.id, { onDelete: "cascade" }),
  userId: owner(),
  reason: text().notNull(),
  createdAt: created(),
});
export const caseDefsTable = zone.table("case_definitions", {
  id: text().primaryKey(),
  name: text().notNull(),
  reward: text()
    .notNull()
    .references(() => giftDefs.id),
  description: text().notNull(),
});
export const cases = zone.table(
  "cases",
  {
    id: id(),
    userId: owner(),
    definition: text()
      .notNull()
      .references(() => caseDefsTable.id),
    source: text().notNull(),
    openedAt: time("opened_at"),
    createdAt: created(),
  },
  (t) => [unique().on(t.userId, t.source)],
);
export const questDefs = zone.table("quests", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  event: text().notNull(),
  goal: integer().notNull(),
  stars: integer().notNull(),
  daily: boolean().notNull(),
  box: boolean().notNull(),
});
export const userQuests = zone.table(
  "user_quests",
  {
    userId: owner(),
    quest: text()
      .notNull()
      .references(() => questDefs.id),
    period: text().notNull(),
    progress: integer().notNull().default(0),
    claimedAt: time("claimed_at"),
  },
  (t) => [primaryKey({ columns: [t.userId, t.quest, t.period] })],
);
export type MinesState = {
  size: number;
  mines: number[];
  opened: number[];
  difficulty: string;
};
export type RoundState =
  | { seed: number; difficulty: number }
  | MinesState
  | {
      source: string;
      target: string;
      points: number;
      chance: number;
      roll: number;
    };
export const rounds = zone.table(
  "game_sessions",
  {
    id: id(),
    userId: owner(),
    game: text().$type<GameId>().notNull(),
    status: text().notNull().default("active"),
    state: jsonb().$type<RoundState>().notNull(),
    startedAt: time("started_at").notNull().defaultNow(),
    endedAt: time("ended_at"),
  },
  (t) => [
    index("round_owner").on(t.userId, t.game, t.status),
    index("round_time").on(t.userId, t.startedAt),
  ],
);
export const results = zone.table(
  "game_results",
  {
    sessionId: uuid("session_id")
      .primaryKey()
      .references(() => rounds.id, { onDelete: "cascade" }),
    userId: owner(),
    game: text().$type<GameId>().notNull(),
    score: integer().notNull(),
    stars: integer().notNull(),
    summary: text().notNull(),
    won: boolean().notNull(),
    createdAt: created(),
  },
  (t) => [index("results_owner").on(t.userId, t.createdAt)],
);
export const achievementDefs = zone.table("achievements", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  goal: integer().notNull(),
});
export const userAchievements = zone.table(
  "user_achievements",
  {
    userId: owner(),
    achievement: text()
      .notNull()
      .references(() => achievementDefs.id),
    createdAt: created(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.achievement] })],
);
export const dailyDefs = zone.table("daily_rewards", {
  day: integer().primaryKey(),
  label: text().notNull(),
  reward: jsonb().notNull(),
});
export const advent = zone.table(
  "advent_progress",
  {
    userId: owner(),
    date: date().notNull(),
    step: integer().notNull(),
    day: integer()
      .notNull()
      .references(() => dailyDefs.day),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.date] }),
    unique().on(t.userId, t.step),
  ],
);
export const vip = zone.table("vip_status", {
  userId: owner().primaryKey(),
  startsAt: time("starts_at").notNull(),
  expiresAt: time("expires_at").notNull(),
  claimed: integer().notNull().default(0),
});
