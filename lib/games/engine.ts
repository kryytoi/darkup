export const HZ = 30;
export const speeds = [0.5, 1, 1.5, 2] as const;
export const difficultyNames = ["Easy", "Normal", "Hard", "Extreme"] as const;
export const cowRules = [
  { speed: 2.3, spacing: 335, cars: 1, safe: 4, growth: 0.12 },
  { speed: 3.0, spacing: 268, cars: 2, safe: 2, growth: 0.19 },
  { speed: 3.7, spacing: 214, cars: 3, safe: 1, growth: 0.27 },
  { speed: 4.4, spacing: 180, cars: 4, safe: 0, growth: 0.38 },
] as const;
export const JUMP = 14;
export const FINISH = 25;
export const LANDING = 1900;
export const laneY = (lane: number) => 76 + lane * 60;
export type Arcade = "plane" | "cow";
export type Input = { tick: number; value: number };
export type FlightObject = {
  at: number;
  lane: number;
  kind: "star" | "gold" | "double" | "rocket" | "heli" | "clock";
};
export type World = {
  tick: number;
  ended: boolean;
  won: boolean;
  score: number;
  mult: number;
  stars: number;
  steps: number;
  distance: number;
  y: number;
  lane: number;
  slow: number;
  timer: number;
  cursor: number;
  hop: number;
  hit: number;
};
export function initial(): World {
  return {
    tick: 0,
    ended: false,
    won: false,
    score: 0,
    mult: 1,
    stars: 0,
    steps: 0,
    distance: 0,
    y: laneY(2),
    lane: 2,
    slow: 0,
    timer: 32 * HZ,
    cursor: 0,
    hop: 0,
    hit: 0,
  };
}
function noise(seed: number, n: number) {
  let v = Math.imul(seed ^ (n + 1), 0x45d9f3b);
  v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
  return (v ^ (v >>> 16)) >>> 0;
}
export function course(seed: number): FlightObject[] {
  const kinds: FlightObject["kind"][] = [
    "star",
    "star",
    "gold",
    "star",
    "rocket",
    "double",
    "heli",
    "star",
    "clock",
  ];
  return Array.from({ length: 30 }, (_, i) => ({
    at: 90 + i * 59,
    lane: noise(seed, i) % 3,
    kind: kinds[(i + (seed % 4)) % kinds.length],
  }));
}
export function flightStep(w: World, objects: FlightObject[], input?: number) {
  if (w.ended) return;
  ++w.tick;
  --w.timer;
  if (input !== undefined) w.lane = input;
  w.y += Math.max(-5, Math.min(5, laneY(w.lane) - w.y));
  w.distance = Math.min(LANDING, w.distance + (w.slow > 0 ? 1.05 : 2.25));
  w.slow = Math.max(0, w.slow - 1);
  w.hit = Math.max(0, w.hit - 1);
  while (w.cursor < objects.length && objects[w.cursor].at <= w.distance) {
    const obj = objects[w.cursor++];
    if (Math.abs(w.y - laneY(obj.lane)) > 24) continue;
    if (obj.kind === "rocket") {
      w.mult = Math.max(0.25, w.mult / 2);
      w.hit = 12;
    } else if (obj.kind === "heli") {
      w.slow = 85;
      w.hit = 10;
    } else if (obj.kind === "clock") {
      w.timer += 60;
    } else {
      w.stars++;
      w.mult = Math.min(
        12,
        w.mult * (obj.kind === "gold" ? 1.5 : obj.kind === "double" ? 2 : 1),
      );
      w.score += Math.round(10 * w.mult);
    }
  }
  if (w.distance >= LANDING && w.y >= laneY(2) - 12) {
    w.ended = w.won = true;
    w.score += 100;
  } else if (w.timer <= 0) w.ended = true;
}
export const cowMultiplier = (steps: number, difficulty: number) =>
  Number(
    (
      1 +
      Math.max(0, steps - cowRules[difficulty].safe) *
        cowRules[difficulty].growth
    ).toFixed(2),
  );
export function traffic(
  seed: number,
  lane: number,
  tick: number,
  difficulty: number,
) {
  const r = cowRules[difficulty],
    sign = lane % 2 ? 1 : -1;
  const spacing = r.spacing + (noise(seed, lane) % 39),
    span = spacing * (r.cars + 1);
  const phase = noise(seed, lane + 45) % span;
  const center =
    (((phase + sign * tick * (r.speed + (lane % 3) * 0.2)) % span) + span) %
    span;
  const xs: number[] = [];
  for (let slot = 0; slot < r.cars; slot++) {
    const first = (center + slot * spacing) % span;
    for (let x = first - span; x <= 685; x += span) if (x >= -45) xs.push(x);
  }
  return xs;
}
export function cowStep(
  w: World,
  seed: number,
  difficulty: number,
  jump: boolean,
) {
  if (w.ended) return;
  ++w.tick;
  if (!w.hop && jump) w.hop = 1;
  else if (w.hop) ++w.hop;
  if (
    w.hop >= 4 &&
    w.hop <= 10 &&
    traffic(seed, w.steps, w.tick, difficulty).some(
      (x) => Math.abs(x - 320) < 39,
    )
  ) {
    w.ended = true;
    w.hit = 14;
    return;
  }
  if (w.hop >= JUMP) {
    w.hop = 0;
    ++w.steps;
    w.mult = cowMultiplier(w.steps, difficulty);
    w.score += Math.round(10 * w.mult);
  }
  if (w.steps === FINISH) w.ended = w.won = true;
  else if (w.tick >= 180 * HZ) w.ended = true;
}
export function replay(
  game: Arcade,
  seed: number,
  difficulty: number,
  ticks: number,
  inputs: Input[],
) {
  if (
    !Number.isInteger(ticks) ||
    ticks < 1 ||
    ticks > (game === "cow" ? 180 : 40) * HZ
  )
    throw Error("Некорректная длительность партии.");
  let previous = 0;
  for (const cmd of inputs) {
    if (
      !Number.isInteger(cmd.tick) ||
      cmd.tick <= previous ||
      cmd.tick > ticks ||
      !Number.isInteger(cmd.value) ||
      cmd.value < 0 ||
      cmd.value > (game === "cow" ? 0 : 2)
    )
      throw Error("Некорректное управление.");
    previous = cmd.tick;
  }
  const w = initial(),
    objects = course(seed);
  let index = 0;
  for (let tick = 1; tick <= ticks; tick++) {
    if (w.ended) throw Error("Партия уже завершилась.");
    const value =
      inputs[index]?.tick === tick ? inputs[index++].value : undefined;
    if (game === "plane") flightStep(w, objects, value);
    else cowStep(w, seed, difficulty, value !== undefined);
  }
  if (!w.ended) throw Error("Сначала завершите партию.");
  return w;
}
export const mineDifficulties = {
  easy: 0.25,
  normal: 0.35,
  hard: 0.5,
} as const;
export type MineDifficulty = keyof typeof mineDifficulties;
export const mineMultiplier = (opened: number, difficulty: MineDifficulty) =>
  1 + opened * mineDifficulties[difficulty];
