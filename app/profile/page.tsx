import Link from "next/link";
import { Award, Crown } from "lucide-react";
import { snapshot } from "@/lib/server/snapshot";
import { achievements, art, byId, level } from "@/lib/catalog";
import { Art } from "@/components/art";
import { Action, RefreshAt } from "@/components/collection/action";
import { ProfileEditor } from "@/components/collection/profile-editor";
import { Guest, PageHeader, formatDate } from "@/components/collection/shared";
import { LogoutButton } from "@/components/lobby/auth-form";
export const metadata = { title: "Профиль" };

export default async function ProfilePage() {
  const p = await snapshot();
  if (!p)
    return (
      <>
        <PageHeader title="Профиль" />
        <Guest path="/profile">
          Войдите, чтобы увидеть прогресс, достижения и настройки профиля.
        </Guest>
      </>
    );
  const frames = [
    { id: "plain", name: "Классика" },
    ...Array.from(new Set(p.items.map((i) => i.definition)))
      .filter((k) => byId[k]?.kind === "frame")
      .map((id) => ({ id, name: byId[id].name })),
  ];
  if (p.vipActive) frames.push({ id: "vip", name: "Полярное золото · VIP" });
  const through = p.vipClaimed + p.vipHours;
  const until = p.vipUntil ? Date.parse(p.vipUntil) : 0;
  const nextSlot = until - (24 - through) * 3600000;
  return (
    <>
      <PageHeader title="Профиль">
        <LogoutButton />
      </PageHeader>
      <section
        className={"panel profile-head" + (p.vipActive ? " profile-vip" : "")}
      >
        <div className={"profile-avatar frame-" + p.avatarFrame}>
          <Art src={art(byId[p.avatar])} alt="Аватар" />
        </div>
        <div className="profile-info">
          <div className="profile-title">
            <h2>{p.username}</h2>
            {p.vipActive && (
              <span className="vip-mark">
                <Crown size={15} />
                VIP
              </span>
            )}
          </div>
          <p className="profile-id">
            ID <span className="collect-id">{p.id}</span>
          </p>
          <small>В darkup с {formatDate(p.joined)}</small>
        </div>
      </section>
      <dl className="account-stats">
        <div>
          <dt>Звёзды</dt>
          <dd>{p.balance} ★</dd>
        </div>
        <div>
          <dt>Подарки</dt>
          <dd>
            {p.items.filter((i) => byId[i.definition]?.kind === "gift").length}
          </dd>
        </div>
        <div>
          <dt>Сыграно партий</dt>
          <dd>{p.plays}</dd>
        </div>
        <div>
          <dt>Очки настройки</dt>
          <dd>{p.points}</dd>
        </div>
      </dl>
      <div className="profile-columns">
        <section className="panel">
          <h2>Уровень {level(p.xp)}</h2>
          <label className="profile-level">
            {p.xp} XP · ещё {100 - (p.xp % 100)} XP до следующего уровня
            <progress value={p.xp % 100} max={100} />
          </label>
        </section>
        <section className="panel vip-benefits">
          <h2>Полярный VIP</h2>
          {p.vipActive && p.vipUntil ? (
            <>
              <RefreshAt
                at={new Date(Math.min(nextSlot, until)).toISOString()}
              />
              <p>
                Действует до {formatDate(p.vipUntil, true)}. В каждом доступном
                часе — 10 звёзд.
              </p>
              <Action
                data={{ action: "vip", through, until: p.vipUntil }}
                disabled={!p.vipHours}
              >
                {p.vipHours
                  ? "Забрать " + p.vipHours * 10 + " ★"
                  : "Награда получена"}
              </Action>
            </>
          ) : (
            <>
              <p>
                В адвент-календаре можно получить VIP на 24 часа с ежечасными
                звёздами и особой рамкой.
              </p>
              <Link className="text-link" href="/advent">
                Открыть календарь →
              </Link>
            </>
          )}
        </section>
      </div>
      <h2 className="collect-section">Оформление</h2>
      <section className="panel">
        <ProfileEditor
          avatar={p.avatar}
          frame={p.avatarFrame}
          available={frames}
        />
      </section>
      <h2 className="collect-section">Достижения</h2>
      <div className="achievement-grid">
        {achievements.map((a) => {
          const earned = p.badges.includes(a.id);
          return (
            <article
              className={"panel achievement" + (earned ? " earned" : "")}
              key={a.id}
            >
              <Award />
              <h3>{a.name}</h3>
              <p>{a.description}</p>
              <small>
                {earned
                  ? "Получено · 5 ★ и Полярный кейс"
                  : Math.min(p.plays, a.goal) + " / " + a.goal + " партий"}
              </small>
            </article>
          );
        })}
      </div>
    </>
  );
}
