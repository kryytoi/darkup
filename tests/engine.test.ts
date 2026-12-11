import { test } from "node:test";
import assert from "node:assert/strict";
import {
  course,
  cowMultiplier,
  cowStep,
  FINISH,
  flightStep,
  HZ,
  initial,
  mineMultiplier,
  replay,
  traffic,
  JUMP,
  type Input,
} from "../lib/games/engine";
import { chance } from "../lib/catalog";
test("Upgrader returns basis points for valid targets and caps boosted chance", () => {
  assert.equal(chance(5, 10, 0), 4800);
  assert.equal(chance(5, 10, 5), 9500);
  assert.equal(chance(10, 5, 0), 0);
});
test("Mines follows the first three basic steps", () => {
  assert.deepEqual(
    [1, 2, 3].map((i) => mineMultiplier(i, "easy")),
    [1.25, 1.5, 1.75],
  );
});
test("flight replay matches the client at all simulation rates", () => {
  for (const speed of [0.5, 1, 1.5, 2]) {
    const seed = 33,
      world = initial(),
      objects = course(seed),
      inputs: Input[] = [];
    let acc = 0,
      frames = 0;
    while (!world.ended && frames++ < 6000) {
      acc += speed / 2;
      while (acc >= 1 && !world.ended) {
        acc--;
        const next = world.tick + 1;
        const lane =
          next === 50 ? 0 : next === 150 ? 1 : next === 220 ? 2 : undefined;
        if (lane !== undefined) inputs.push({ tick: next, value: lane });
        flightStep(world, objects, lane);
      }
    }
    assert.ok(world.ended);
    assert.deepEqual(replay("plane", seed, 0, world.tick, inputs), world);
  }
});
test("plane obstacles halve the multiplier, slow time on the route and time out a missed landing", () => {
  const w = initial();
  w.mult = 4;
  flightStep(w, [{ at: 1, lane: 2, kind: "rocket" }]);
  assert.equal(w.mult, 2);
  w.cursor = 0;
  flightStep(w, [{ at: 1, lane: 2, kind: "heli" }]);
  assert.ok(w.slow > 0);
  while (!w.ended) flightStep(w, [], 0);
  assert.equal(w.won, false);
});
test("the cow can wait safely on every manhole and reach all 25 finishes on every difficulty", () => {
  for (let d = 0; d < 4; d++) {
    const w = initial(),
      seed = 1047,
      inputs: Input[] = [];
    while (!w.ended) {
      const next = w.tick + 1;
      const safe =
        !w.hop &&
        Array.from({ length: 7 }, (_, i) => next + 3 + i).every((t) =>
          traffic(seed, w.steps, t, d).every((x) => Math.abs(x - 320) >= 39),
        );
      if (safe) inputs.push({ tick: next, value: 0 });
      cowStep(w, seed, d, safe);
    }
    assert.equal(w.steps, FINISH);
    assert.ok(w.won);
    assert.deepEqual(replay("cow", seed, d, w.tick, inputs), w);
  }
  assert.equal(cowMultiplier(4, 0), 1);
  assert.ok(cowMultiplier(5, 0) > 1);
});
test("replay rejects unfinished and malformed input", () => {
  assert.throws(() => replay("cow", 2, 0, JUMP, []));
  assert.throws(() => replay("plane", 2, 0, HZ, [{ tick: 2, value: 3 }]));
});
