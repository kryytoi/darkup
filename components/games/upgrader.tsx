"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowUpDown,
  Check,
  ChevronsUp,
  Crosshair,
  Layers3,
  Search,
  Star,
} from "lucide-react";
import {
  art,
  byId,
  categories,
  chance,
  rarities,
  skins,
  type Definition,
  type SkinCategory,
} from "@/lib/catalog";
import { command, errorText } from "@/lib/client";
import { Art } from "../art";
import { Button } from "../ui/button";
import { useSound } from "../sound";
type Owned = { id: string; definition: string };
type UpgradeResult = {
  won: boolean;
  roll: number;
  chance: number;
  summary: string;
};
function SkinTile({
  d,
  selected,
  onClick,
  disabled = false,
}: {
  d: Definition;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      className={"skin-tile rarity-" + d.rarity + (selected ? " selected" : "")}
      aria-pressed={selected}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="tile-rarity">
        {rarities[d.rarity]}
        {selected && <Check size={13} />}
      </span>
      <Art src={art(d)} />
      <strong>{d.name}</strong>
      <small>
        {categories[d.category as SkinCategory]} · {d.cost} очк.
      </small>
    </button>
  );
}
export function Upgrader({
  player,
  history,
  initialItem,
}: {
  player: { balance: number; points: number; items: Owned[] } | null;
  history: { id: string; summary: string }[];
  initialItem?: string;
}) {
  const router = useRouter(),
    sound = useSound(),
    items =
      player?.items.filter((i) => byId[i.definition]?.kind === "skin") ?? [];
  const first = items.find((i) => i.id === initialItem) ?? items[0],
    firstCost = first ? byId[first.definition].cost : 5;
  const [sourceId, setSource] = useState(first?.id ?? ""),
    [targetId, setTarget] = useState(
      skins.find((s) => s.cost >= firstCost * 2)?.id ?? "solstice",
    ),
    [points, setPoints] = useState(0),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState("all"),
    [rarity, setRarity] = useState("all"),
    [asc, setAsc] = useState(true),
    [mineQuery, setMineQuery] = useState("");
  const [busy, setBusy] = useState(false),
    [result, setResult] = useState<UpgradeResult | null>(null),
    [error, setError] = useState(""),
    [rotation, setRotation] = useState(0);
  const pending = useRef<{ key: string; id: string } | null>(null),
    lock = useRef(false);
  const chosen = items.find((i) => i.id === sourceId) ?? items[0],
    source = chosen ? byId[chosen.definition] : undefined,
    target = byId[targetId];
  const selectedPoints = Math.min(points, player?.points ?? 0),
    bp = chance(source?.cost ?? 0, target.cost, selectedPoints);
  const mult = source ? target.cost / (source.cost + selectedPoints) : 0;
  const visible = skins
    .filter(
      (s) =>
        (category === "all" || s.category === category) &&
        (rarity === "all" || s.rarity === Number(rarity)) &&
        s.name.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) => (asc ? a.cost - b.cost : b.cost - a.cost));
  function chooseSource(i: Owned) {
    setSource(i.id);
    setResult(null);
    if (byId[i.definition].cost >= target.cost) {
      const next = skins.find((t) => t.cost > byId[i.definition].cost);
      if (next) setTarget(next.id);
    }
  }
  function preset(x: number) {
    const cost = source?.cost ?? skins[0].cost;
    const choices = skins.filter((s) => s.cost > cost);
    const nearest = choices.sort(
      (a, b) =>
        Math.abs(a.cost - (cost + selectedPoints) * x) -
        Math.abs(b.cost - (cost + selectedPoints) * x),
    )[0];
    if (nearest) {
      setTarget(nearest.id);
      setResult(null);
    }
  }
  async function run() {
    if (!chosen || lock.current || !bp) return;
    lock.current = true;
    setBusy(true);
    setResult(null);
    setError("");
    const key = [chosen.id, targetId, selectedPoints].join("/");
    if (pending.current?.key !== key)
      pending.current = { key, id: crypto.randomUUID() };
    try {
      const r = await command<UpgradeResult>({
        action: "upgrade",
        id: pending.current.id,
        source: chosen.id,
        target: targetId,
        points: selectedPoints,
      });
      const angle = (r.roll / 10000) * 360;
      setRotation((prev) => (Math.floor(prev / 360) + 4) * 360 + angle);
      await new Promise((resolve) =>
        setTimeout(
          resolve,
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? 40
            : 1250,
        ),
      );
      setResult(r);
      sound.tone(r.won ? "win" : "hit");
      pending.current = null;
      router.refresh();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <section className="upgrade" aria-label="Skin Upgrader">
      <div className="upgrade-grid">
        <div className="upgrade-bank pod">
          <span className="pod-label">
            <Star size={16} /> Баланс звёзд
          </span>
          <div className="bank-center">
            <Star className="bank-star" fill="currentColor" />
            <strong>{player?.balance ?? "—"}</strong>
            <span>виртуальных звёзд</span>
          </div>
          <label className="range-label" htmlFor="points">
            Очки попытки{" "}
            <b>
              {selectedPoints} / {player?.points ?? 0}
            </b>
          </label>
          <input
            id="points"
            type="range"
            min="0"
            max={player?.points ?? 0}
            value={selectedPoints}
            disabled={busy || !player?.points}
            onChange={(e) => {
              setPoints(+e.target.value);
              setResult(null);
            }}
          />
        </div>
        <div className="dial-pod">
          <div
            className="dial"
            aria-label={"Шанс " + bp / 100 + " процентов"}
            style={{ "--chance": bp / 100 + "%" } as React.CSSProperties}
          >
            <div className="dial-track" />
            <div className="dial-core">
              <small>Шанс улучшения</small>
              <strong>
                {(bp / 100).toLocaleString("ru", { minimumFractionDigits: 2 })}
                <em>%</em>
              </strong>
              <span>{mult ? "×" + mult.toFixed(2) : "Выберите скин"}</span>
            </div>
            <div
              className="dial-hand"
              style={{ transform: "rotate(" + rotation + "deg)" }}
            >
              <i />
            </div>
          </div>
          {player ? (
            <Button onClick={run} disabled={busy || !bp}>
              <ChevronsUp />
              {busy ? "Вращение…" : "Улучшить"}
            </Button>
          ) : (
            <Button asChild>
              <Link href="/login?next=/games/upgrader">
                <ChevronsUp />
                Войти для улучшения
              </Link>
            </Button>
          )}
        </div>
        <div className={"target pod rarity-" + target.rarity}>
          <span className="pod-label">
            <Crosshair size={16} /> Целевой скин
          </span>
          <Art src={art(target)} className="target-art" />
          <strong>{target.name}</strong>
          <small>
            {categories[target.category as SkinCategory]} ·{" "}
            {rarities[target.rarity]} · {target.cost} очк.
          </small>
          <div className="presets">
            {[2, 4, 8, 16].map((x) => (
              <button
                key={x}
                disabled={busy}
                aria-label={"Подобрать цель ×" + x}
                onClick={() => preset(x)}
              >
                ×{x}
              </button>
            ))}
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      {result && (
        <p role="status" className={"notice " + (result.won ? "success" : "")}>
          {result.summary}
        </p>
      )}
      <div className="catalog-columns">
        <div className="catalog-panel">
          <h2>
            <Layers3 size={19} /> Мои скины <small>{items.length}</small>
          </h2>
          <label className="search">
            <Search />
            <input
              aria-label="Поиск по инвентарю"
              placeholder="Найти свой скин"
              value={mineQuery}
              onChange={(e) => setMineQuery(e.target.value)}
            />
          </label>
          <div className="skin-grid">
            {items
              .filter((i) =>
                byId[i.definition].name
                  .toLowerCase()
                  .includes(mineQuery.toLowerCase()),
              )
              .map((i) => (
                <SkinTile
                  key={i.id}
                  d={byId[i.definition]}
                  disabled={busy}
                  selected={i.id === chosen?.id}
                  onClick={() => chooseSource(i)}
                />
              ))}
          </div>
          {!items.length && (
            <p className="muted">
              Стартовый скин «Снежный след» появится после регистрации.
            </p>
          )}
        </div>
        <div className="catalog-panel">
          <h2>
            <Crosshair size={19} /> Выберите цель
          </h2>
          <label className="search">
            <Search />
            <input
              aria-label="Поиск цели"
              placeholder="Найти скин"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="filter-row">
            <select
              aria-label="Категория скина"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="all">Все категории</option>
              {Object.entries(categories).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <select
              aria-label="Редкость"
              value={rarity}
              onChange={(e) => setRarity(e.target.value)}
            >
              <option value="all">Все редкости</option>
              {rarities.map((v, i) => (
                <option key={v} value={i}>
                  {v}
                </option>
              ))}
            </select>
            <button
              className="icon-btn"
              aria-label={asc ? "Сначала дорогие" : "Сначала дешёвые"}
              title={asc ? "Сначала дорогие" : "Сначала дешёвые"}
              onClick={() => setAsc(!asc)}
            >
              <ArrowUpDown />
            </button>
          </div>
          <div className="skin-grid">
            {visible.map((s) => (
              <SkinTile
                key={s.id}
                d={s}
                disabled={busy || (!!source && s.cost <= source.cost)}
                selected={target.id === s.id}
                onClick={() => {
                  setTarget(s.id);
                  setResult(null);
                }}
              />
            ))}
          </div>
          {!visible.length && <p>Скины не найдены.</p>}
        </div>
      </div>
      <details className="panel rules">
        <summary>Правила улучшения</summary>
        <p>
          Выберите свой скин и более дорогую цель. Шанс равен 96% × (стоимость
          скина + очки попытки) / стоимость цели, до 95%. Очки настройки
          выдаются за игры и календарь. Выбранные очки расходуются при попытке.
          Скины и звёзды сохраняются при любом результате.
        </p>
      </details>
      {history.length > 0 && (
        <div className="panel">
          <h2>История улучшений</h2>
          {history.map((r) => (
            <p key={r.id}>{r.summary}</p>
          ))}
        </div>
      )}
    </section>
  );
}
