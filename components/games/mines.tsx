"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bomb, Flag, Play, Star } from "lucide-react";
import { mineMultiplier, type MineDifficulty } from "@/lib/games/engine";
import { command, errorText } from "@/lib/client";
import { Button } from "../ui/button";
import { SoundButton, useSound } from "../sound";
import { useHydrated } from "../use-hydrated";
export type MineView = {
  id: string;
  size: number;
  count: number;
  difficulty: string;
  opened: number[];
  mines: number[];
  status: string;
  result: { summary: string; score: number; stars: number } | null;
};
export function Mines({
  signed,
  initial,
}: {
  signed: boolean;
  initial: MineView | null;
}) {
  const [size, setSize] = useState(initial?.size ?? 5),
    [count, setCount] = useState(initial?.count ?? 4),
    [mode, setMode] = useState<MineDifficulty>(
      (initial?.difficulty as MineDifficulty) ?? "easy",
    );
  const [round, setRound] = useState<MineView | null>(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false),
    key = useRef<string | null>(null),
    router = useRouter(),
    sound = useSound();
  const ready = useHydrated();
  const active = round?.status === "active",
    shown = round?.size ?? size;
  async function action(kind: "start" | "reveal" | "stopMines", cell?: number) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const r = await command<MineView>(
        kind === "start"
          ? {
              action: kind,
              id: (key.current ??= crypto.randomUUID()),
              game: "mines",
              size,
              count,
              mode,
            }
          : {
              action: kind,
              id: round?.id,
              ...(cell !== undefined ? { cell } : {}),
            },
      );
      key.current = null;
      setRound(r);
      sound.tone(
        r.result ? (r.result.summary.includes("мина") ? "hit" : "win") : "move",
      );
      if (r.result) router.refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="game-layout">
      <div className="arena panel">
        <div className="hud">
          <span>
            Мины <b>{round?.count ?? count}</b>
          </span>
          <span>
            Множитель{" "}
            <b>
              ×
              {mineMultiplier(
                round?.opened.length ?? 0,
                (round?.difficulty ?? mode) as MineDifficulty,
              ).toFixed(2)}
            </b>
          </span>
          <span>
            Открыто <b>{round?.opened.length ?? 0}</b>
          </span>
        </div>
        <div
          className="mine-field"
          style={{ gridTemplateColumns: "repeat(" + shown + ",1fr)" }}
        >
          {Array.from({ length: shown * shown }, (_, i) => {
            const safe = round?.opened.includes(i),
              mine = round?.mines.includes(i);
            return (
              <button
                key={i}
                onClick={() => action("reveal", i)}
                disabled={!ready || !active || safe || busy}
                className={safe ? "safe" : mine ? "mine" : ""}
                aria-label={
                  "Клетка " +
                  (i + 1) +
                  (safe ? " · звезда" : mine ? " · мина" : "")
                }
              >
                {safe ? <Star fill="currentColor" /> : mine ? <Bomb /> : <i />}
              </button>
            );
          })}
        </div>
        {round?.result && (
          <div className="round-outcome" role="status">
            <h2>{round.result.summary}</h2>
            <p>
              {round.result.score} очков · +{round.result.stars} ★
            </p>
          </div>
        )}
      </div>
      <div className="panel game-settings">
        <h2>Настройки поля</h2>
        <label>
          Размер
          <select
            value={size}
            disabled={!ready || active || busy}
            onChange={(e) => {
              setSize(+e.target.value);
              setRound(null);
            }}
          >
            {[4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} × {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          Количество мин
          <input
            type="number"
            min={1}
            max={15}
            value={count}
            disabled={!ready || active || busy}
            onChange={(e) =>
              setCount(Math.max(1, Math.min(15, +e.target.value)))
            }
          />
        </label>
        <label>
          Сложность
          <select
            value={mode}
            disabled={!ready || active || busy}
            onChange={(e) => setMode(e.target.value as MineDifficulty)}
          >
            <option value="easy">Easy · +0,25</option>
            <option value="normal">Normal · +0,35</option>
            <option value="hard">Hard · +0,50</option>
          </select>
        </label>
        {signed ? (
          active ? (
            <Button
              disabled={!ready || busy || !round.opened.length}
              onClick={() => action("stopMines")}
            >
              <Flag />
              Завершить
            </Button>
          ) : (
            <Button disabled={!ready || busy} onClick={() => action("start")}>
              <Play />
              {round ? "Новая игра" : "Начать игру"}
            </Button>
          )
        ) : (
          <Button asChild>
            <Link href="/login?next=/games/mines">Войти и играть</Link>
          </Button>
        )}
        <p className="muted">
          Открывайте клетки по одной. Можно закончить после любого безопасного
          шага. Мина завершает попытку.
        </p>
        <SoundButton />
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
