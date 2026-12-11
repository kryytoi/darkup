import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { Star } from "lucide-react";
import { currentUser } from "@/lib/server/auth";
import { db } from "@/lib/db";
import { ledger, results } from "@/lib/db/schema";
import { games } from "@/lib/catalog";
import { Guest, PageHeader, formatDate } from "@/components/collection/shared";
export const metadata = { title: "История" };
const types: Record<string, string> = {
  signup: "Регистрация",
  quest: "Задание",
  game: "Игра",
  advent: "Адвент",
  achievement: "Достижение",
  vip: "VIP",
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [u, query] = await Promise.all([currentUser(), searchParams]);
  if (!u)
    return (
      <>
        <PageHeader title="История" />
        <Guest path="/history">
          Войдите, чтобы посмотреть свои операции и результаты партий.
        </Guest>
      </>
    );
  const gamesTab = query.tab === "games",
    tab = gamesTab ? "games" : "stars",
    pageSize = 20;
  const table = gamesTab ? results : ledger,
    d = db();
  const [total] = await d
    .select({ n: count() })
    .from(table)
    .where(eq(table.userId, u.id));
  const pages = Math.max(1, Math.ceil(total.n / pageSize));
  const candidate = Number(query.page),
    page = Number.isSafeInteger(candidate)
      ? Math.max(1, Math.min(pages, candidate))
      : 1;
  const offset = (page - 1) * pageSize;
  const events = gamesTab
    ? (
        await d
          .select()
          .from(results)
          .where(eq(results.userId, u.id))
          .orderBy(desc(results.createdAt), desc(results.sessionId))
          .limit(pageSize)
          .offset(offset)
      ).map((r) => ({
        id: r.sessionId,
        time: r.createdAt,
        title: r.summary,
        kind: games.find((g) => g.id === r.game)?.name ?? r.game,
        score: r.score,
        stars: r.stars,
      }))
    : (
        await d
          .select()
          .from(ledger)
          .where(eq(ledger.userId, u.id))
          .orderBy(desc(ledger.createdAt), desc(ledger.id))
          .limit(pageSize)
          .offset(offset)
      ).map((r) => ({
        id: r.id,
        time: r.createdAt,
        title: r.reason,
        kind: types[r.type] ?? r.type,
        score: 0,
        stars: r.amount,
      }));
  return (
    <>
      <PageHeader
        title="История"
        description="Начисления звёзд и результаты ваших игровых сессий."
      />
      <nav className="collection-tabs" aria-label="Раздел истории">
        <Link href="/history" aria-current={!gamesTab ? "page" : undefined}>
          Звёзды
        </Link>
        <Link
          href="/history?tab=games"
          aria-current={gamesTab ? "page" : undefined}
        >
          Игровые партии
        </Link>
      </nav>
      <div className="panel">
        {events.length === 0 ? (
          <p className="muted">Завершите партию, чтобы увидеть результат.</p>
        ) : (
          events.map((r) => (
            <article className="history-row" key={r.id}>
              <div>
                <small>
                  {r.kind} · {formatDate(r.time, true)}
                </small>
                <h3>{r.title}</h3>
                <details>
                  <summary>Показать ID</summary>
                  <span className="collect-id">{r.id}</span>
                </details>
              </div>
              <div>
                {gamesTab ? (
                  <strong className="score">{r.score} очк.</strong>
                ) : (
                  <span className="reward-number">
                    +{r.stars}
                    <Star size={15} fill="currentColor" />
                  </span>
                )}
              </div>
            </article>
          ))
        )}
      </div>
      {pages > 1 && (
        <nav className="history-page-links" aria-label="Страницы истории">
          <span>
            {page} из {pages}
          </span>
          <div>
            {page > 1 && (
              <Link href={"/history?tab=" + tab + "&page=" + (page - 1)}>
                ← Назад
              </Link>
            )}
            {page < pages && (
              <Link href={"/history?tab=" + tab + "&page=" + (page + 1)}>
                Далее →
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
