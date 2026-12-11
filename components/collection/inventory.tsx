"use client";
import { useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronsUp, Layers3, Search, X } from "lucide-react";
import {
  art,
  byId,
  categories,
  rarities,
  type Definition,
  type SkinCategory,
} from "@/lib/catalog";
import { Art } from "@/components/art";
import { Button } from "@/components/ui/button";
import { Action } from "./action";
import { formatDate } from "./shared";

type Item = { id: string; definition: string; level: number; earned: string };
const kindName = { gift: "Подарок", skin: "Скин", frame: "Рамка" };
function category(d: Definition) {
  return d.kind === "skin"
    ? categories[d.category as SkinCategory]
    : kindName[d.kind];
}
export function Inventory({
  items,
  avatar,
  frame,
}: {
  items: Item[];
  avatar: string;
  frame: string;
}) {
  const [kind, setKind] = useState("all"),
    [rarity, setRarity] = useState("all"),
    [sort, setSort] = useState("recent"),
    [query, setQuery] = useState("");
  const results = items
    .filter((i) => {
      const d = byId[i.definition];
      return (
        d &&
        (kind === "all" || d.kind === kind) &&
        (rarity === "all" || d.rarity === Number(rarity)) &&
        d.name
          .toLocaleLowerCase("ru")
          .includes(query.trim().toLocaleLowerCase("ru"))
      );
    })
    .sort((a, b) => {
      const x = byId[a.definition],
        y = byId[b.definition];
      if (sort === "rare") return y.rarity - x.rarity || y.cost - x.cost;
      if (sort === "price")
        return y.cost - x.cost || x.name.localeCompare(y.name, "ru");
      if (sort === "name") return x.name.localeCompare(y.name, "ru");
      return b.earned.localeCompare(a.earned);
    });
  return (
    <>
      <div className="collection-filters">
        <label className="search">
          <Search size={16} />
          <input
            aria-label="Название предмета"
            placeholder="Найти предмет"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Тип предмета"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          <option value="all">Все предметы</option>
          <option value="skin">Скины</option>
          <option value="gift">Подарки</option>
          <option value="frame">Рамки</option>
        </select>
        <select
          aria-label="Редкость предмета"
          value={rarity}
          onChange={(e) => setRarity(e.target.value)}
        >
          <option value="all">Любая редкость</option>
          {rarities.map((r, i) => (
            <option key={r} value={i}>
              {r}
            </option>
          ))}
        </select>
        <select
          aria-label="Сортировка предметов"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Сначала новые</option>
          <option value="rare">По редкости</option>
          <option value="price">По стоимости</option>
          <option value="name">По названию</option>
        </select>
      </div>
      {results.length === 0 && (
        <p className="panel collection-empty">
          <Layers3 size={19} /> Предметов по этому запросу нет.
        </p>
      )}
      <div className="inventory-grid">
        {results.map((i) => {
          const d = byId[i.definition];
          return (
            <Dialog.Root key={i.id}>
              <Dialog.Trigger asChild>
                <button className={"inv-item rarity-" + d.rarity}>
                  <span className="inv-rarity">{rarities[d.rarity]}</span>
                  <Art src={art(d)} />
                  <strong>{d.name}</strong>
                  <small>
                    {category(d)}
                    {d.kind === "skin" && " · " + d.cost + " очк."}
                  </small>
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="overlay" />
                <Dialog.Content
                  className={"collect-dialog panel rarity-" + d.rarity}
                >
                  <div className="collect-dialog-head">
                    <span className="inv-rarity">{rarities[d.rarity]}</span>
                    <Dialog.Close className="icon-btn" aria-label="Закрыть">
                      <X size={19} />
                    </Dialog.Close>
                  </div>
                  <Art src={art(d)} className="dialog-art" />
                  <Dialog.Title>{d.name}</Dialog.Title>
                  <Dialog.Description>{d.description}</Dialog.Description>
                  <dl className="collect-facts">
                    <div>
                      <dt>Тип</dt>
                      <dd>{category(d)}</dd>
                    </div>
                    <div>
                      <dt>Получен</dt>
                      <dd>{formatDate(i.earned)}</dd>
                    </div>
                    {d.kind === "skin" && (
                      <div>
                        <dt>Игровая стоимость</dt>
                        <dd>{d.cost} очков</dd>
                      </div>
                    )}
                    {d.kind === "gift" && (
                      <div>
                        <dt>Уровень</dt>
                        <dd>{i.level}</dd>
                      </div>
                    )}
                    <div>
                      <dt>ID предмета</dt>
                      <dd className="collect-id">{i.id}</dd>
                    </div>
                  </dl>
                  {d.kind === "skin" && (
                    <Button asChild>
                      <Link href={"/games/upgrader?item=" + i.id}>
                        <ChevronsUp />
                        Открыть в Upgrader
                      </Link>
                    </Button>
                  )}
                  {d.kind === "frame" && (
                    <Action
                      data={{ action: "profile", avatar, frame: d.id }}
                      disabled={frame === d.id}
                    >
                      {frame === d.id ? "Рамка выбрана" : "Использовать рамку"}
                    </Action>
                  )}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          );
        })}
      </div>
    </>
  );
}
