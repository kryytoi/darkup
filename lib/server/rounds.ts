import { randomInt } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { Tx } from "../db";
import * as t from "../db/schema";
import { byId, chance } from "../catalog";
import {
  HZ,
  mineMultiplier,
  replay,
  type Arcade,
  type Input,
  type MineDifficulty,
} from "../games/engine";
import { grantItem, progress, settle } from "./economy";
import { Fault, requireRule } from "./errors";
type Round = typeof t.rounds.$inferSelect;
async function result(tx: Tx, id: string) {
  return (
    (await tx.select().from(t.results).where(eq(t.results.sessionId, id)))[0] ??
    null
  );
}
async function ownedRound(tx: Tx, uid: string, id: string) {
  const [r] = await tx
    .select()
    .from(t.rounds)
    .where(and(eq(t.rounds.userId, uid), eq(t.rounds.id, id)));
  requireRule(r, "Партия не найдена.", 404);
  return r;
}
function active(r: Round) {
  requireRule(
    r.status === "active" && Date.now() - r.startedAt.getTime() < 7200000,
    "Партия завершена или устарела. Начните новую.",
    409,
  );
}
async function view(tx: Tx, r: Round) {
  const res = r.status === "done" ? await result(tx, r.id) : null;
  if ("mines" in r.state) {
    const s = r.state;
    return {
      id: r.id,
      status: r.status,
      size: s.size,
      count: s.mines.length,
      difficulty: s.difficulty,
      opened: s.opened,
      mines: res ? s.mines : [],
      result: res,
    };
  }
  return { id: r.id, status: r.status, ...r.state, result: res };
}
export type Start = {
  id: string;
  game: "mines" | Arcade;
  difficulty: number;
  size: number;
  count: number;
  mode: MineDifficulty;
};
export async function start(tx: Tx, uid: string, v: Start) {
  const [existing] = await tx
    .select()
    .from(t.rounds)
    .where(eq(t.rounds.id, v.id));
  if (existing) {
    requireRule(
      existing.userId === uid && existing.game === v.game,
      "Идентификатор уже используется.",
      409,
    );
    return view(tx, existing);
  }
  let state: t.RoundState;
  if (v.game === "mines") {
    requireRule(
      v.count > 0 && v.count < v.size * v.size,
      "Неверное количество мин.",
    );
    const board = Array.from({ length: v.size * v.size }, (_, i) => i);
    for (let i = 0; i < v.count; i++) {
      const j = randomInt(i, board.length);
      [board[i], board[j]] = [board[j], board[i]];
    }
    state = {
      size: v.size,
      mines: board.slice(0, v.count),
      opened: [],
      difficulty: v.mode,
    };
  } else state = { seed: randomInt(0, 0x7fffffff), difficulty: v.difficulty };
  await tx
    .update(t.rounds)
    .set({ status: "abandoned", endedAt: new Date() })
    .where(
      and(
        eq(t.rounds.userId, uid),
        eq(t.rounds.game, v.game),
        eq(t.rounds.status, "active"),
      ),
    );
  const [r] = await tx
    .insert(t.rounds)
    .values({ id: v.id, userId: uid, game: v.game, state })
    .returning();
  return view(tx, r);
}
export async function mines(
  tx: Tx,
  uid: string,
  id: string,
  cell: number | null,
) {
  const r = await ownedRound(tx, uid, id);
  requireRule(r.game === "mines" && "mines" in r.state, "Это другая игра.");
  if (r.status === "done") return view(tx, r);
  active(r);
  const s = r.state;
  let struck = false;
  if (cell !== null) {
    requireRule(cell >= 0 && cell < s.size * s.size, "Нет такой клетки.");
    if (s.opened.includes(cell)) return view(tx, r);
    struck = s.mines.includes(cell);
    if (!struck) {
      s.opened.push(cell);
      await progress(tx, uid, "cells");
    }
    await tx.update(t.rounds).set({ state: s }).where(eq(t.rounds.id, id));
  } else requireRule(s.opened.length, "Откройте хотя бы одну клетку.");
  const cleared = s.opened.length + s.mines.length === s.size * s.size;
  if (struck || cleared || cell === null) {
    const score = Math.round(
      s.opened.length *
        10 *
        mineMultiplier(s.opened.length, s.difficulty as MineDifficulty),
    );
    await settle(
      tx,
      uid,
      id,
      "mines",
      score,
      cleared,
      "Mines · " +
        s.opened.length +
        " безопасных клеток" +
        (struck ? " · мина" : cleared ? " · поле пройдено" : " · финиш"),
    );
    r.status = "done";
  }
  return view(tx, r);
}
export async function finishArcade(
  tx: Tx,
  uid: string,
  id: string,
  ticks: number,
  inputs: Input[],
) {
  const r = await ownedRound(tx, uid, id);
  requireRule(
    (r.game === "cow" || r.game === "plane") && "seed" in r.state,
    "Это другая игра.",
  );
  if (r.status === "done") return result(tx, id);
  active(r);
  const maxSpeed = r.game === "plane" ? 2 : 1;
  requireRule(
    ticks <= ((Date.now() - r.startedAt.getTime()) / 1000) * HZ * maxSpeed + 4,
    "Игровое время ещё не истекло.",
    409,
  );
  let w;
  try {
    w = replay(r.game, r.state.seed, r.state.difficulty, ticks, inputs);
  } catch (e) {
    throw new Fault((e as Error).message);
  }
  if (r.game === "cow") await progress(tx, uid, "steps", w.steps);
  else await progress(tx, uid, "stars", w.stars);
  return settle(
    tx,
    uid,
    id,
    r.game,
    w.score,
    w.won,
    r.game === "cow"
      ? "Коровка · " + w.steps + " / 25 люков"
      : "Самолётик · " + w.stars + " звёзд на маршруте",
  );
}
export async function upgrade(
  tx: Tx,
  uid: string,
  id: string,
  source: string,
  target: string,
  points: number,
  available: number,
) {
  const [old] = await tx.select().from(t.rounds).where(eq(t.rounds.id, id));
  if (old) {
    requireRule(
      old.userId === uid &&
        old.game === "upgrader" &&
        "roll" in old.state &&
        old.state.source === source &&
        old.state.target === target &&
        old.state.points === points,
      "Параметры попытки изменились.",
      409,
    );
    return { ...old.state, ...(await result(tx, id)) };
  }
  const [item] = await tx
    .select()
    .from(t.inventory)
    .where(and(eq(t.inventory.id, source), eq(t.inventory.userId, uid)));
  const dest = byId[target],
    from = item && byId[item.definition];
  requireRule(
    from?.kind === "skin" && dest?.kind === "skin" && dest.cost > from.cost,
    "Выберите свой скин и более дорогую цель.",
  );
  requireRule(points <= available, "Недостаточно очков настройки.", 409);
  const bp = chance(from.cost, dest.cost, points),
    roll = randomInt(10000),
    won = roll < bp;
  const state = { source, target, points, chance: bp, roll };
  await tx
    .insert(t.rounds)
    .values({ id, userId: uid, game: "upgrader", state });
  if (points)
    await tx
      .update(t.profiles)
      .set({ points: available - points })
      .where(eq(t.profiles.userId, uid));
  if (won) {
    await grantItem(tx, uid, target, "upgrade/" + id);
    await progress(tx, uid, "upgrade");
  }
  const summary = won
    ? "Получен скин «" + dest.name + "»!"
    : "Попытка завершена. «" + from.name + "» остаётся у вас.";
  const res = await settle(
    tx,
    uid,
    id,
    "upgrader",
    won ? dest.cost : 0,
    won,
    summary,
  );
  return { ...state, ...res };
}
