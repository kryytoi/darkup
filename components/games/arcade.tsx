"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Pause, Play, RotateCcw } from "lucide-react";
import { command, errorText } from "@/lib/client";
import {
  course,
  cowRules,
  cowStep,
  difficultyNames,
  flightStep,
  HZ,
  initial,
  speeds,
  type Arcade,
  type Input,
} from "@/lib/games/engine";
import { Button } from "../ui/button";
import { SoundButton, useSound } from "../sound";
import { CowScene, FlightScene } from "./scene";
type Ticket = { id: string; seed: number; difficulty: number };
type Result = { score: number; stars: number; won: boolean; summary: string };
export function ArcadeGame({
  game,
  signed,
}: {
  game: Arcade;
  signed: boolean;
}) {
  const plane = game === "plane",
    router = useRouter(),
    { tone } = useSound();
  const [mode, setMode] = useState<
      "idle" | "starting" | "playing" | "paused" | "saving" | "over"
    >("idle"),
    [speed, setSpeed] = useState(1),
    [difficulty, setDifficulty] = useState(0);
  const [frame, setFrame] = useState(initial),
    [ticket, setTicket] = useState<Ticket | null>(null),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState("");
  const world = useRef(initial()),
    inputs = useRef<Input[]>([]),
    queued = useRef<number | undefined>(undefined),
    id = useRef<string | null>(null),
    locked = useRef(false);
  const objects = useMemo(() => course(ticket?.seed ?? 1), [ticket?.seed]);
  const started = ticket !== null,
    paused = mode === "paused";
  const save = useCallback(
    async (t: Ticket) => {
      if (locked.current) return;
      locked.current = true;
      setMode("saving");
      setError("");
      try {
        const r = await command<Result>({
          action: "finish",
          id: t.id,
          ticks: world.current.tick,
          inputs: inputs.current,
        });
        setResult(r);
        tone(r.won ? "win" : "hit");
        router.refresh();
      } catch (e) {
        setError(errorText(e));
      } finally {
        locked.current = false;
        setMode("over");
      }
    },
    [tone, router],
  );
  async function start() {
    if (locked.current) return;
    locked.current = true;
    setMode("starting");
    setError("");
    try {
      const t = await command<Ticket>({
        action: "start",
        id: (id.current ??= crypto.randomUUID()),
        game,
        difficulty,
      });
      id.current = null;
      world.current = initial();
      inputs.current = [];
      queued.current = undefined;
      setFrame({ ...world.current });
      setTicket(t);
      setResult(null);
      setMode("playing");
      tone();
    } catch (e) {
      setError(errorText(e));
      setMode("idle");
    } finally {
      locked.current = false;
    }
  }
  const control = useCallback(
    (direction: number) => {
      if (mode !== "playing") return;
      const value = plane
        ? Math.min(
            2,
            Math.max(0, (queued.current ?? world.current.lane) + direction),
          )
        : 0;
      if (
        (plane && value === world.current.lane) ||
        (!plane && world.current.hop)
      )
        return;
      queued.current = value;
    },
    [mode, plane],
  );
  useEffect(() => {
    if (mode !== "playing" || !ticket) return;
    let last = performance.now(),
      acc = 0,
      raf = 0;
    function loop(now: number) {
      acc += Math.min(100, now - last) * (plane ? speed : 1);
      last = now;
      const w = world.current;
      while (acc >= 1000 / HZ && !w.ended) {
        acc -= 1000 / HZ;
        const value = queued.current;
        queued.current = undefined;
        if (value !== undefined)
          inputs.current.push({ tick: w.tick + 1, value });
        const prev = w.stars,
          step = w.steps,
          hit = w.hit;
        if (plane) flightStep(w, objects, value);
        else cowStep(w, ticket!.seed, ticket!.difficulty, value !== undefined);
        if (w.hit > hit) tone("hit");
        else if (w.stars > prev || w.steps > step) tone("move");
      }
      setFrame({ ...w });
      if (w.ended) {
        void save(ticket!);
        return;
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    const hide = () => {
      if (document.hidden) setMode("paused");
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [mode, objects, plane, save, speed, ticket, tone]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        mode !== "playing" ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target instanceof HTMLElement &&
          e.target.closest("input,select,textarea"))
      )
        return;
      if (
        e.code === "ArrowUp" ||
        e.code === "KeyW" ||
        (!plane && e.code === "Space")
      ) {
        e.preventDefault();
        if (!e.repeat) control(-1);
      }
      if (plane && (e.code === "ArrowDown" || e.code === "KeyS")) {
        e.preventDefault();
        if (!e.repeat) control(1);
      }
      if (e.code === "KeyP") {
        e.preventDefault();
        setMode("paused");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [control, plane, mode]);
  return (
    <div className="game-layout">
      <div className="panel arena">
        <div className="hud">
          <span>
            Счёт <b>{frame.score}</b>
          </span>
          <span>
            Множитель <b>×{frame.mult.toFixed(2)}</b>
          </span>
          <span>
            {plane ? "Звёзды" : "Люки"}{" "}
            <b>{plane ? frame.stars : frame.steps + " / 25"}</b>
          </span>
          {plane && (
            <span>
              Время <b>{Math.ceil(frame.timer / HZ)} с</b>
            </span>
          )}
        </div>
        <div className="game-scene">
          {plane ? (
            <FlightScene w={frame} objects={objects} />
          ) : (
            <CowScene
              w={frame}
              seed={ticket?.seed ?? 1}
              difficulty={difficulty}
            />
          )}
          {(paused || mode === "saving" || mode === "over") && (
            <div className="scene-overlay">
              <strong>
                {paused
                  ? "Пауза"
                  : mode === "saving"
                    ? "Сохраняем результат…"
                    : result?.won
                      ? "Финиш!"
                      : "Попытка завершена"}
              </strong>
              {result && (
                <span>
                  {result.score} очков · +{result.stars} ★
                </span>
              )}
              {paused && (
                <Button onClick={() => setMode("playing")}>
                  <Play />
                  Продолжить
                </Button>
              )}
              {mode === "over" && result && (
                <Button onClick={start}>
                  <RotateCcw />
                  Ещё раз
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="controls">
          <button
            className="btn btn-secondary"
            disabled={mode !== "playing"}
            onClick={() => control(-1)}
          >
            <ArrowUp />
            {plane ? "Выше" : "Прыжок"}
          </button>
          {plane && (
            <button
              className="btn btn-secondary"
              disabled={mode !== "playing"}
              onClick={() => control(1)}
            >
              <ArrowDown />
              Ниже
            </button>
          )}
          <SoundButton />
        </div>
      </div>
      <div className="panel game-settings">
        <h2>{plane ? "Параметры полёта" : "Переход"}</h2>
        {plane ? (
          <>
            <label>
              Игровое время
              <select value={speed} onChange={(e) => setSpeed(+e.target.value)}>
                {speeds.map((x, i) => (
                  <option key={x} value={x}>
                    {["Slow-mo", "Standard", "Fast", "Turbo"][i]} · {x}×
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              Стрелки ↑ и ↓ меняют высоту. Собирайте звёзды и опуститесь к
              последней платформе. Ракета делит множитель пополам, вертолёт
              замедляет полёт.
            </p>
          </>
        ) : (
          <>
            <label>
              Сложность
              <select
                value={difficulty}
                disabled={mode !== "idle" && mode !== "over"}
                onChange={(e) => setDifficulty(+e.target.value)}
              >
                {difficultyNames.map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              Пробел или ↑ — прыжок. Переждите поток на люке. Финиш после 25
              переходов. Множитель растёт на {cowRules[difficulty].growth} за
              шаг после {cowRules[difficulty].safe}-го люка.
            </p>
          </>
        )}
        {!signed ? (
          <Button asChild>
            <Link href={"/login?next=/games/" + game}>Войти и играть</Link>
          </Button>
        ) : mode === "playing" || paused ? (
          <Button
            variant="secondary"
            onClick={() => setMode(paused ? "playing" : "paused")}
          >
            {paused ? <Play /> : <Pause />}
            {paused ? "Продолжить" : "Пауза"}
          </Button>
        ) : mode === "over" && !result && ticket ? (
          <Button onClick={() => save(ticket)}>Повторить сохранение</Button>
        ) : (
          <Button
            disabled={mode === "starting" || mode === "saving"}
            onClick={start}
          >
            <Play />
            {mode === "starting"
              ? "Запуск…"
              : started
                ? "Новая игра"
                : "Начать игру"}
          </Button>
        )}
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
