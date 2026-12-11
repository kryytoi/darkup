import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  Crown,
  Gift,
  Star,
  Ticket,
  Trophy,
} from "lucide-react";
import { Art } from "@/components/art";
import { Button } from "@/components/ui/button";
import {
  art,
  byId,
  days,
  level,
  quests,
  rarities,
  rewardName,
} from "@/lib/catalog";
import type { Player } from "@/lib/server/snapshot";

export function Shortcuts({ player }: { player: Player | null }) {
  const step = ((player?.dayCount ?? 0) % days.length) + 1;
  const unopened = player?.boxes.filter((box) => !box.openedAt).length ?? 0;
  const available =
    player?.quests.filter((q) => q.progress >= q.goal && !q.claimed).length ??
    0;
  const tiles = [
    {
      key: "balance",
      href: player ? "/history" : "/register",
      label: player ? "Баланс звёзд" : "Стартовые звёзды",
      value: (player?.balance ?? 35).toLocaleString("ru-RU"),
      image: "/art/gift-star.svg",
    },
    {
      key: "advent",
      href: "/advent",
      label: player?.claimedToday ? "Завтра в календаре" : "Адвент-календарь",
      value: "День " + step,
      image: "/art/gift-bear.svg",
    },
    {
      key: "case",
      href: "/cases",
      label: unopened
        ? "Доступно к открытию · " + unopened
        : "За задания и достижения",
      value: "Кейсы",
      image: "/art/case.svg",
    },
    {
      key: "quests",
      href: "/quests",
      label: available
        ? "Наград к получению · " + available
        : "Звёзды за прогресс",
      value: "Задания",
      image: "/art/gift-trophy.svg",
    },
  ];
  return (
    <nav className="lobby-shortcuts" aria-label="Награды и коллекция">
      {tiles.map((tile) => (
        <Link
          key={tile.key}
          className={"lobby-shortcut lobby-shortcut-" + tile.key}
          href={tile.href}
        >
          <div>
            <small>{tile.label}</small>
            <strong>{tile.value}</strong>
          </div>
          <Art src={tile.image} priority />
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

function DailyQuests({ player }: { player: Player | null }) {
  const list =
    player?.quests ??
    quests.map((q) => ({ ...q, progress: 0, claimed: false }));
  return (
    <section className="lobby-dash-panel">
      <div className="lobby-panel-title">
        <ClipboardList aria-hidden="true" />
        <h2>Ежедневные задания</h2>
        <Link href="/quests" aria-label="Все задания">
          <ArrowUpRight />
        </Link>
      </div>
      <ul className="lobby-quests">
        {list
          .filter((q) => q.daily)
          .map((q) => (
            <li key={q.id}>
              <div className="lobby-quest-heading">
                <strong>{q.name}</strong>
                <span className="lobby-stars">
                  {q.claimed ? (
                    <Check size={15} />
                  ) : (
                    <Star size={13} fill="currentColor" />
                  )}{" "}
                  {q.claimed ? "Получено" : "+" + q.stars}
                </span>
              </div>
              <p>{q.description}</p>
              {player && (
                <div className="lobby-progress">
                  <progress
                    aria-label={q.name}
                    max={q.goal}
                    value={q.progress}
                  />
                  <small>
                    {q.progress} / {q.goal}
                  </small>
                </div>
              )}
              {player && !q.claimed && q.progress >= q.goal && (
                <Link className="text-link" href="/quests">
                  Забрать награду <ChevronRight size={14} />
                </Link>
              )}
            </li>
          ))}
      </ul>
    </section>
  );
}

type DailyReward = (typeof days)[number];
function RewardArt({ reward }: { reward: DailyReward }) {
  if (reward.kind === "item") return <Art src={art(byId[reward.item])} />;
  if (reward.kind === "case") return <Art src="/art/case.svg" />;
  if (reward.kind === "vip") return <Crown />;
  if (reward.kind === "points") return <Ticket />;
  return <Star fill="currentColor" />;
}

function Calendar({ player }: { player: Player | null }) {
  const count = player?.dayCount ?? 0;
  const current =
    (player?.claimedToday ? Math.max(0, count - 1) : count) % days.length;
  const start = Math.min(current, days.length - 4);
  return (
    <section className="lobby-dash-panel">
      <div className="lobby-panel-title">
        <CalendarDays aria-hidden="true" />
        <h2>Адвент-календарь</h2>
        <Link href="/advent" aria-label="Открыть календарь">
          <ArrowUpRight />
        </Link>
      </div>
      <div className="lobby-days">
        {days.slice(start, start + 4).map((r, offset) => {
          const index = start + offset;
          return (
            <div
              className={"lobby-day" + (index === current ? " current" : "")}
              key={index}
            >
              <span>День {index + 1}</span>
              <RewardArt reward={r} />
              <small>{rewardName(r)}</small>
            </div>
          );
        })}
      </div>
      <Link
        className="text-link"
        href={player ? "/advent" : "/register?next=/advent"}
      >
        {player?.claimedToday
          ? "Посмотреть следующие награды"
          : player
            ? "Получить награду дня"
            : "Открыть свой календарь"}{" "}
        <ChevronRight size={15} />
      </Link>
    </section>
  );
}

export function Dashboard({ player }: { player: Player | null }) {
  const gifts =
    player?.items
      .filter((item) => byId[item.definition]?.kind === "gift")
      .slice(0, 3) ?? [];
  return (
    <div className="lobby-dashboard">
      <DailyQuests player={player} />
      <Calendar player={player} />
      <section className="lobby-dash-panel">
        <div className="lobby-panel-title">
          <Gift aria-hidden="true" />
          <h2>Последние подарки</h2>
          <Link href="/inventory" aria-label="Открыть инвентарь">
            <ArrowUpRight />
          </Link>
        </div>
        {gifts.length > 0 ? (
          <ul className="lobby-gifts">
            {gifts.map((item) => {
              const definition = byId[item.definition];
              return (
                <li key={item.id}>
                  <Art src={art(definition)} />
                  <div>
                    <strong>{definition.name}</strong>
                    <small>{rarities[definition.rarity]}</small>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="lobby-empty-gift">
            <Art src="/art/gift-bear.svg" />
            <p>
              {player
                ? "Новые подарки из заданий и календаря появятся здесь."
                : "При регистрации в коллекции появится первый Bear."}
            </p>
          </div>
        )}
      </section>
      <section className="lobby-dash-panel">
        <div className="lobby-panel-title">
          <Trophy aria-hidden="true" />
          <h2>Личный прогресс</h2>
          <Link href="/profile" aria-label="Открыть профиль">
            <ArrowUpRight />
          </Link>
        </div>
        {player ? (
          <>
            <div className="lobby-quest-heading">
              <strong>Уровень {level(player.xp)}</strong>
              <span className="muted">{player.xp} XP</span>
            </div>
            <div className="lobby-progress">
              <progress
                aria-label="Опыт текущего уровня"
                max={100}
                value={player.xp % 100}
              />
              <small>{player.xp % 100} / 100</small>
            </div>
            <div className="lobby-vip">
              <Crown size={16} />
              <span>
                {player.vipActive ? "VIP активен" : "VIP доступен в календаре"}
              </span>
              <Link href={player.vipActive ? "/profile" : "/advent"}>
                {player.vipActive && player.vipHours
                  ? "+" + player.vipHours * 10 + " ★"
                  : "Подробнее"}
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="lobby-muted">
              Сохраняйте опыт за партии и открывайте новые уровни. На четвёртый
              день календаря вас ждёт VIP на 24 часа.
            </p>
            <Button asChild variant="secondary">
              <Link href="/register">
                Создать аккаунт <ChevronRight />
              </Link>
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
