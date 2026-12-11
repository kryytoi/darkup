import { and, eq, sql } from "drizzle-orm";
import type { Tx } from "../db";
import * as t from "../db/schema";
import { achievements, byId, quests, utcDay, type GameId } from "../catalog";

export async function lockProfile(tx: Tx, uid: string) {
  const [p] = await tx
    .select()
    .from(t.profiles)
    .where(eq(t.profiles.userId, uid))
    .for("update");
  if (!p) throw Error("Profile missing");
  return p;
}
export async function award(
  tx: Tx,
  uid: string,
  amount: number,
  type: string,
  reason: string,
  key: string,
) {
  if (amount <= 0) return;
  const inserted = await tx
    .insert(t.ledger)
    .values({ userId: uid, amount, type, reason, key })
    .onConflictDoNothing()
    .returning({ id: t.ledger.id });
  if (inserted.length)
    await tx
      .update(t.profiles)
      .set({ balance: sql`${t.profiles.balance}+${amount}` })
      .where(eq(t.profiles.userId, uid));
}
export async function progress(
  tx: Tx,
  uid: string,
  event: string,
  amount = 1,
  day = utcDay(),
) {
  for (const q of quests.filter((q) => q.event === event)) {
    const period = q.daily ? day : "once";
    const value = Math.min(q.goal, amount);
    await tx
      .insert(t.userQuests)
      .values({ userId: uid, quest: q.id, period, progress: value })
      .onConflictDoUpdate({
        target: [t.userQuests.userId, t.userQuests.quest, t.userQuests.period],
        set: {
          progress:
            event === "streak"
              ? sql`greatest(${t.userQuests.progress},${value})`
              : sql`least(${q.goal},${t.userQuests.progress}+${value})`,
        },
      });
  }
}
export async function grantItem(
  tx: Tx,
  uid: string,
  definition: string,
  source: string,
) {
  const [item] = await tx
    .insert(t.inventory)
    .values({ userId: uid, definition, source })
    .onConflictDoNothing()
    .returning();
  if (item && byId[definition].kind === "gift") {
    await tx
      .insert(t.giftsTable)
      .values({ itemId: item.id, userId: uid, reason: source });
    await progress(tx, uid, "gift");
  }
}
export async function giveCase(
  tx: Tx,
  uid: string,
  definition: string,
  source: string,
) {
  await tx
    .insert(t.cases)
    .values({ userId: uid, definition, source })
    .onConflictDoNothing();
}
export async function visit(tx: Tx, uid: string, now = new Date()) {
  const day = utcDay(now),
    p = await lockProfile(tx, uid);
  if (p.lastVisit === day) return;
  const yesterday = utcDay(new Date(now.getTime() - 86400000));
  const streak = p.lastVisit === yesterday ? p.streak + 1 : 1;
  await tx
    .update(t.profiles)
    .set({ lastVisit: day, streak })
    .where(eq(t.profiles.userId, uid));
  await progress(tx, uid, "streak", streak, day);
}
export async function settle(
  tx: Tx,
  uid: string,
  id: string,
  game: GameId,
  score: number,
  won: boolean,
  summary: string,
) {
  const stars =
    game === "upgrader"
      ? 0
      : Math.min(15, Math.floor(score / 25) + (won ? 2 : 0));
  const [r] = await tx
    .insert(t.results)
    .values({ userId: uid, sessionId: id, game, score, won, stars, summary })
    .returning();
  await tx
    .update(t.rounds)
    .set({ status: "done", endedAt: new Date() })
    .where(and(eq(t.rounds.id, id), eq(t.rounds.userId, uid)));
  const [p] = await tx
    .update(t.profiles)
    .set({
      xp: sql`${t.profiles.xp}+${5 + Math.min(30, Math.floor(score / 10))}`,
      plays: sql`${t.profiles.plays}+1`,
      points: sql`${t.profiles.points}+${game !== "upgrader" && score > 0 ? 2 : 0}`,
    })
    .where(eq(t.profiles.userId, uid))
    .returning();
  await award(tx, uid, stars, "game", summary, "game/" + id);
  await progress(tx, uid, "game");
  for (const a of achievements.filter((a) => a.goal <= p.plays)) {
    const rows = await tx
      .insert(t.userAchievements)
      .values({ userId: uid, achievement: a.id })
      .onConflictDoNothing()
      .returning();
    if (rows.length) {
      await award(tx, uid, 5, "achievement", a.name, "achievement/" + a.id);
      await giveCase(tx, uid, "polar-box", "achievement/" + a.id);
    }
  }
  return r;
}
