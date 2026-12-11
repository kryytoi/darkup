import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { Pool } from "pg";
import {
  course,
  cowStep,
  flightStep,
  initial,
  type Input,
} from "../lib/games/engine";
import { utcDay } from "../lib/catalog";

const base = process.env.DARKUP_TEST_URL,
  database = process.env.DARKUP_TEST_DATABASE_URL;
test(
  "HTTP, transactions and all four games on an isolated PostgreSQL database",
  { skip: !base || !database, timeout: 240000 },
  async (t) => {
    const loopback = (url: string) =>
      ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
    assert.ok(
      loopback(base!) && loopback(database!),
      "Use a local test server and a disposable local database",
    );
    const pg = new Pool({ connectionString: database }),
      email = "qa-" + randomUUID() + "@example.test",
      password = randomBytes(24).toString("hex");
    let cookie = "",
      uid = "";
    async function send(path: string, data: unknown) {
      const res = await fetch(base + path, {
        method: "POST",
        headers: {
          origin: new URL(base!).origin,
          "content-type": "application/json",
          cookie,
        },
        body: JSON.stringify(data),
      });
      return { res, data: await res.json() };
    }
    async function play(input: unknown) {
      const { res, data } = await send("/api/play", input);
      assert.equal(res.status, 200, data.error);
      return data;
    }
    async function scalar(query: string, params: unknown[] = [uid]) {
      return (await pg.query(query, params)).rows[0]?.value;
    }
    try {
      await t.test("registration, logout and login", async () => {
        const reg = await send("/api/auth/register", {
          username: "QA_" + randomBytes(5).toString("hex"),
          email,
          password,
          confirmation: password,
        });
        assert.equal(reg.res.status, 200, reg.data.error);
        cookie = reg.res.headers.get("set-cookie")!.split(";")[0];
        uid = await scalar(
          "select id as value from darkup.users where email=$1",
          [email],
        );
        assert.ok(uid, "App must use the supplied QA database");
        assert.equal(
          await scalar(
            "select balance as value from darkup.profiles where user_id=$1",
          ),
          35,
        );
        assert.equal((await send("/api/auth/logout", {})).res.status, 200);
        assert.equal(
          (await send("/api/play", { action: "sound", enabled: true })).res
            .status,
          401,
        );
        const login = await send("/api/auth/login", { email, password });
        assert.equal(login.res.status, 200);
        cookie = login.res.headers.get("set-cookie")!.split(";")[0];
      });
      assert.ok(uid);
      await t.test(
        "Mines, one-time quest, known-content case and concurrent retries",
        async () => {
          const id = randomUUID();
          const game = await play({
            action: "start",
            id,
            game: "mines",
            size: 4,
            count: 2,
            mode: "easy",
          });
          assert.deepEqual(game.mines, []);
          const state = await scalar(
            "select state as value from darkup.game_sessions where id=$1",
            [id],
          );
          const cells = Array.from({ length: 16 }, (_, i) => i)
            .filter((i) => !state.mines.includes(i))
            .slice(0, 5);
          for (const cell of cells) await play({ action: "reveal", id, cell });
          const end = await play({ action: "stopMines", id });
          assert.equal(end.opened.length, 5);
          assert.ok(end.result.score > 0);
          await Promise.all([
            play({ action: "stopMines", id }),
            play({ action: "stopMines", id }),
          ]);
          await Promise.all([
            play({ action: "quest", quest: "first-game", period: "once" }),
            play({ action: "quest", quest: "first-game", period: "once" }),
          ]);
          const box = await scalar(
            "select id as value from darkup.cases where user_id=$1 and definition='field'",
          );
          const before = await scalar(
            "select count(*)::int as value from darkup.inventory_items where user_id=$1",
          );
          await Promise.all([
            play({ action: "case", id: box }),
            play({ action: "case", id: box }),
          ]);
          assert.equal(
            await scalar(
              "select count(*)::int as value from darkup.inventory_items where user_id=$1",
            ),
            before + 1,
          );
          assert.equal(
            await scalar(
              "select count(*)::int as value from darkup.star_transactions where user_id=$1 and key='quest/first-game/once'",
            ),
            1,
          );
        },
      );
      await t.test(
        "server roll, repeat delivery and item ownership",
        async () => {
          const source = await scalar(
            "select id as value from darkup.inventory_items where user_id=$1 and definition='drift'",
          );
          const p = {
            action: "upgrade",
            id: randomUUID(),
            source,
            target: "ember",
            points: 2,
          };
          const [a, b] = await Promise.all([play(p), play(p)]);
          assert.equal(a.roll, b.roll);
          assert.equal(a.won, a.roll < a.chance);
          assert.equal(a.chance, 6720);
          const items = await scalar(
            "select count(*)::int as value from darkup.inventory_items where user_id=$1 and source=$2",
            [uid, "upgrade/" + p.id],
          );
          assert.equal(items, a.won ? 1 : 0);
        },
      );
      await t.test("server replays flight and crossing controls", async () => {
        for (const game of ["plane", "cow"] as const) {
          const id = randomUUID(),
            ticket = await play({ action: "start", id, game, difficulty: 1 }),
            w = initial(),
            inputs: Input[] = [];
          const objects = course(ticket.seed);
          while (!w.ended) {
            if (game === "plane") flightStep(w, objects);
            else {
              const jump = !w.hop;
              if (jump) inputs.push({ tick: w.tick + 1, value: 0 });
              cowStep(w, ticket.seed, ticket.difficulty, jump);
            }
          }
          // Advance the clock of this isolated fixture instead of waiting for every replay tick.
          await pg.query(
            "update darkup.game_sessions set started_at=now()-interval '4 minutes' where user_id=$1 and id=$2",
            [uid, id],
          );
          const r = await play({ action: "finish", id, ticks: w.tick, inputs });
          assert.equal(r.score, w.score);
          assert.equal(r.won, w.won);
        }
      });
      await t.test(
        "daily reward, VIP hourly entitlement, frame expiry and history totals",
        async () => {
          const first = { action: "daily", step: 1, date: utcDay() };
          await Promise.all([play(first), play(first)]);
          assert.equal(
            await scalar(
              "select count(*)::int as value from darkup.advent_progress where user_id=$1",
            ),
            1,
          );
          for (let step = 2; step <= 4; step++) {
            await pg.query(
              "update darkup.advent_progress set date=$3::date-(10*step) where user_id=$1 and step=$2",
              [uid, step - 1, utcDay()],
            );
            await play({ action: "daily", step, date: utcDay() });
          }
          const until = (
            (await scalar(
              "select expires_at as value from darkup.vip_status where user_id=$1",
            )) as Date
          ).toISOString();
          await Promise.all([
            play({ action: "vip", through: 1, until }),
            play({ action: "vip", through: 1, until }),
          ]);
          assert.equal(
            await scalar(
              "select claimed as value from darkup.vip_status where user_id=$1",
            ),
            1,
          );
          await play({ action: "profile", avatar: "rocket", frame: "vip" });
          await pg.query(
            "update darkup.vip_status set expires_at=now()-interval '1 hour' where user_id=$1",
            [uid],
          );
          assert.equal(
            (
              await send("/api/play", {
                action: "profile",
                avatar: "bear",
                frame: "vip",
              })
            ).res.status,
            400,
          );
          const p = await pg.query(
            "select balance,plays from darkup.profiles where user_id=$1",
            [uid],
          );
          assert.equal(
            p.rows[0].balance,
            await scalar(
              "select sum(amount)::int as value from darkup.star_transactions where user_id=$1",
            ),
          );
          assert.equal(p.rows[0].plays, 4);
        },
      );
    } finally {
      if (uid)
        await pg.query("delete from darkup.users where id=$1 and email=$2", [
          uid,
          email,
        ]);
      await pg.end();
    }
  },
);
