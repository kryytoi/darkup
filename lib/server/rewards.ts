import { and, desc, eq, lte, sql } from "drizzle-orm";
import { byId, caseDefs, days, quests, rewardName, utcDay } from "../catalog";
import type { Tx } from "../db";
import * as t from "../db/schema";
import { award, giveCase, grantItem } from "./economy";
import { requireRule } from "./errors";
export async function claimQuest(
  tx: Tx,
  uid: string,
  id: string,
  period: string,
) {
  const q = quests.find((x) => x.id === id);
  requireRule(q, "Задание не найдено.", 404);
  requireRule(
    period === (q.daily ? utcDay() : "once"),
    "Обновите задания на сегодня.",
    409,
  );
  const where = and(
    eq(t.userQuests.userId, uid),
    eq(t.userQuests.quest, id),
    eq(t.userQuests.period, period),
  );
  const [row] = await tx.select().from(t.userQuests).where(where);
  requireRule(row && row.progress >= q.goal, "Задание ещё выполняется.");
  if (!row.claimedAt) {
    await award(
      tx,
      uid,
      q.stars,
      "quest",
      q.name,
      "quest/" + q.id + "/" + period,
    );
    if (q.box) await giveCase(tx, uid, "field", "quest/" + q.id + "/" + period);
    await tx.update(t.userQuests).set({ claimedAt: new Date() }).where(where);
  }
  return {
    message:
      "Награда получена · +" +
      q.stars +
      " ★" +
      (q.box ? " и Полевой кейс" : ""),
  };
}
export async function openCase(tx: Tx, uid: string, id: string) {
  const [b] = await tx
    .select()
    .from(t.cases)
    .where(and(eq(t.cases.id, id), eq(t.cases.userId, uid)));
  requireRule(b, "Кейс не найден.", 404);
  const def = caseDefs.find((c) => c.id === b.definition)!;
  if (!b.openedAt) {
    await grantItem(tx, uid, def.reward, "case/" + id);
    await tx
      .update(t.cases)
      .set({ openedAt: new Date() })
      .where(eq(t.cases.id, id));
  }
  return {
    message: "Кейс открыт · " + byId[def.reward].name,
    item: def.reward,
  };
}
export async function daily(
  tx: Tx,
  uid: string,
  expected: number,
  date: string,
) {
  const now = new Date(),
    today = utcDay(now);
  requireRule(date === today, "Наступил новый день. Обновите календарь.", 409);
  const [prev] = await tx
    .select()
    .from(t.advent)
    .where(eq(t.advent.userId, uid))
    .orderBy(desc(t.advent.step))
    .limit(1);
  if (prev?.date === today) return { message: "Сегодняшняя награда получена." };
  const step = (prev?.step ?? 0) + 1;
  requireRule(step === expected, "Обновите календарь.", 409);
  const day = ((step - 1) % days.length) + 1,
    reward = days[day - 1],
    key = "advent/" + step;
  await tx.insert(t.advent).values({ userId: uid, date: today, step, day });
  switch (reward.kind) {
    case "stars":
      await award(
        tx,
        uid,
        reward.amount,
        "advent",
        "Адвент · день " + day,
        key,
      );
      break;
    case "points":
      await tx
        .update(t.profiles)
        .set({ points: sql`${t.profiles.points}+${reward.amount}` })
        .where(eq(t.profiles.userId, uid));
      break;
    case "item":
      await grantItem(tx, uid, reward.item, key);
      break;
    case "case":
      await giveCase(tx, uid, "polar-box", key);
      break;
    case "vip": {
      const values = {
        userId: uid,
        startsAt: now,
        expiresAt: new Date(now.getTime() + 86400000),
        claimed: 0,
      };
      await tx
        .insert(t.vip)
        .values(values)
        .onConflictDoUpdate({ target: t.vip.userId, set: values });
      break;
    }
  }
  return { message: "День " + day + " · " + rewardName(reward) };
}
export async function vipClaim(
  tx: Tx,
  uid: string,
  through: number,
  until: string,
) {
  const [v] = await tx.select().from(t.vip).where(eq(t.vip.userId, uid));
  const now = Date.now();
  requireRule(
    v && v.expiresAt.getTime() > now && v.expiresAt.toISOString() === until,
    "VIP сейчас не активен.",
  );
  const available = Math.min(
    24,
    1 + Math.floor((now - v.startsAt.getTime()) / 3600000),
  );
  requireRule(through <= available, "Этот час ещё не начался.");
  const delta = through - v.claimed;
  if (delta > 0) {
    await award(
      tx,
      uid,
      delta * 10,
      "vip",
      "VIP · ежечасная награда",
      "vip/" + v.startsAt.toISOString() + "/" + through,
    );
    await tx
      .update(t.vip)
      .set({ claimed: through })
      .where(and(eq(t.vip.userId, uid), lte(t.vip.claimed, through)));
  }
  return {
    message:
      delta > 0 ? "Получено " + delta * 10 + " ★" : "Награда уже получена.",
  };
}
export async function profile(
  tx: Tx,
  uid: string,
  avatar: string,
  frame: string,
) {
  if (frame === "vip") {
    const [v] = await tx.select().from(t.vip).where(eq(t.vip.userId, uid));
    requireRule(
      v && v.expiresAt.getTime() > Date.now(),
      "Требуется активный VIP.",
    );
  } else if (frame !== "plain") {
    const [item] = await tx
      .select({ id: t.inventory.id })
      .from(t.inventory)
      .where(
        and(eq(t.inventory.userId, uid), eq(t.inventory.definition, frame)),
      );
    requireRule(
      byId[frame]?.kind === "frame" && item,
      "Рамка пока недоступна.",
    );
  }
  await tx
    .update(t.profiles)
    .set({ avatar, frame })
    .where(eq(t.profiles.userId, uid));
  return { message: "Профиль сохранён." };
}
