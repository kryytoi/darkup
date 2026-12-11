import { cache } from "react";
import { and, desc, eq, inArray } from "drizzle-orm";
import { currentUser } from "./auth";
import { visit } from "./economy";
import { db } from "../db";
import * as t from "../db/schema";
import { quests, utcDay } from "../catalog";
export const snapshot = cache(async () => {
  const u = await currentUser();
  if (!u) return null;
  const uid = u.id,
    d = db(),
    today = utcDay();
  const [
    prof,
    setting,
    items,
    boxes,
    progress,
    badges,
    advent,
    vip,
    history,
    games,
  ] = await Promise.all([
    d.select().from(t.profiles).where(eq(t.profiles.userId, uid)),
    d.select().from(t.settings).where(eq(t.settings.userId, uid)),
    d
      .select()
      .from(t.inventory)
      .where(eq(t.inventory.userId, uid))
      .orderBy(desc(t.inventory.createdAt)),
    d
      .select()
      .from(t.cases)
      .where(eq(t.cases.userId, uid))
      .orderBy(desc(t.cases.createdAt)),
    d
      .select()
      .from(t.userQuests)
      .where(
        and(
          eq(t.userQuests.userId, uid),
          inArray(t.userQuests.period, ["once", today]),
        ),
      ),
    d
      .select()
      .from(t.userAchievements)
      .where(eq(t.userAchievements.userId, uid)),
    d
      .select()
      .from(t.advent)
      .where(eq(t.advent.userId, uid))
      .orderBy(desc(t.advent.step))
      .limit(1),
    d.select().from(t.vip).where(eq(t.vip.userId, uid)),
    d
      .select()
      .from(t.ledger)
      .where(eq(t.ledger.userId, uid))
      .orderBy(desc(t.ledger.createdAt))
      .limit(6),
    d
      .select()
      .from(t.results)
      .where(eq(t.results.userId, uid))
      .orderBy(desc(t.results.createdAt))
      .limit(8),
  ]);
  const p = prof[0];
  if (p.lastVisit !== today) {
    await d.transaction((tx) => visit(tx, uid));
    const [updated] = await d
      .select()
      .from(t.profiles)
      .where(eq(t.profiles.userId, uid));
    p.streak = updated.streak;
    const streak = progress.find((x) => x.quest === "streak");
    if (streak)
      streak.progress = Math.max(streak.progress, Math.min(3, p.streak));
  }
  const v = vip[0],
    vipActive = !!v && v.expiresAt.getTime() > Date.now();
  return {
    id: uid,
    username: u.username,
    joined: u.createdAt.toISOString(),
    ...p,
    sound: setting[0]?.sound ?? true,
    avatarFrame: p.frame === "vip" && !vipActive ? "plain" : p.frame,
    items,
    boxes,
    quests: quests.map((q) => {
      const row = progress.find((r) => r.quest === q.id);
      return { ...q, progress: row?.progress ?? 0, claimed: !!row?.claimedAt };
    }),
    badges: badges.map((a) => a.achievement),
    dayCount: advent[0]?.step ?? 0,
    claimedToday: advent[0]?.date === today,
    vipActive,
    vipUntil: v?.expiresAt.toISOString() ?? null,
    vipClaimed: v?.claimed ?? 0,
    vipHours: vipActive
      ? Math.max(
          0,
          Math.min(
            24,
            1 + Math.floor((Date.now() - v.startsAt.getTime()) / 3600000),
          ) - v.claimed,
        )
      : 0,
    history,
    games,
  };
});
export type Player = NonNullable<Awaited<ReturnType<typeof snapshot>>>;
