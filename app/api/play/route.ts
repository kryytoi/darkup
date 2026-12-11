import { z } from "zod";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { avatars } from "@/lib/catalog";
import { db } from "@/lib/db";
import { settings } from "@/lib/db/schema";
import { currentUser } from "@/lib/server/auth";
import { lockProfile } from "@/lib/server/economy";
import { requireRule } from "@/lib/server/errors";
import { body, failure, limit } from "@/lib/server/http";
import {
  claimQuest,
  daily,
  openCase,
  profile,
  vipClaim,
} from "@/lib/server/rewards";
import { finishArcade, mines, start, upgrade } from "@/lib/server/rounds";
const num = (min: number, max: number) => z.number().int().min(min).max(max);
const id = z.uuid(),
  label = z.string().min(1).max(100);
const request = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("start"),
    id,
    game: z.enum(["plane", "cow", "mines"]),
    difficulty: num(0, 3).default(0),
    size: z.union([z.literal(4), z.literal(5), z.literal(6)]).default(5),
    count: num(1, 15).default(4),
    mode: z.enum(["easy", "normal", "hard"]).default("easy"),
  }),
  z.strictObject({ action: z.literal("reveal"), id, cell: num(0, 35) }),
  z.strictObject({ action: z.literal("stopMines"), id }),
  z.strictObject({
    action: z.literal("finish"),
    id,
    ticks: num(1, 5400),
    inputs: z
      .array(z.strictObject({ tick: num(1, 5400), value: num(0, 2) }))
      .max(1500),
  }),
  z.strictObject({
    action: z.literal("upgrade"),
    id,
    source: id,
    target: label,
    points: num(0, 1000000),
  }),
  z.strictObject({ action: z.literal("quest"), quest: label, period: label }),
  z.strictObject({ action: z.literal("case"), id }),
  z.strictObject({
    action: z.literal("daily"),
    step: num(1, 1000000),
    date: z.iso.date(),
  }),
  z.strictObject({
    action: z.literal("vip"),
    through: num(1, 24),
    until: z.iso.datetime(),
  }),
  z.strictObject({ action: z.literal("sound"), enabled: z.boolean() }),
  z.strictObject({
    action: z.literal("profile"),
    avatar: z.enum(avatars),
    frame: label,
  }),
]);
export async function POST(req: Request) {
  try {
    const data = await body(req),
      u = await currentUser();
    requireRule(u, "Войдите, чтобы сохранить прогресс.", 401);
    await limit("commands", u.id, 180, 60);
    const v = request.parse(data);
    if (v.action === "upgrade" || v.action === "start")
      await limit("rounds", u.id, 30, 60);
    const out = await db().transaction(async (tx) => {
      const p = await lockProfile(tx, u.id);
      switch (v.action) {
        case "start":
          return start(tx, u.id, v);
        case "finish":
          return finishArcade(tx, u.id, v.id, v.ticks, v.inputs);
        case "reveal":
          return mines(tx, u.id, v.id, v.cell);
        case "stopMines":
          return mines(tx, u.id, v.id, null);
        case "upgrade":
          return upgrade(
            tx,
            u.id,
            v.id,
            v.source,
            v.target,
            v.points,
            p.points,
          );
        case "quest":
          return claimQuest(tx, u.id, v.quest, v.period);
        case "case":
          return openCase(tx, u.id, v.id);
        case "daily":
          return daily(tx, u.id, v.step, v.date);
        case "vip":
          return vipClaim(tx, u.id, v.through, v.until);
        case "profile":
          return profile(tx, u.id, v.avatar, v.frame);
        case "sound":
          await tx
            .update(settings)
            .set({ sound: v.enabled })
            .where(eq(settings.userId, u.id));
          return { ok: true };
      }
    });
    return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return failure(e);
  }
}
