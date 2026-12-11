import { Check, PackageOpen, Star } from "lucide-react";
import { snapshot } from "@/lib/server/snapshot";
import { quests, utcDay } from "@/lib/catalog";
import { Guest, PageHeader } from "@/components/collection/shared";
import { Action, RefreshAt } from "@/components/collection/action";
export const metadata = { title: "Задания" };
export default async function QuestsPage() {
  const p = await snapshot(),
    today = utcDay(),
    next = new Date(Date.parse(today) + 86400000).toISOString();
  const rows =
    p?.quests ?? quests.map((q) => ({ ...q, progress: 0, claimed: false }));
  return (
    <>
      <PageHeader
        title="Задания"
        description="Выполняйте игровые цели и забирайте звёзды."
      />
      {!p && (
        <Guest path="/quests">
          Создайте профиль, чтобы сохранять прогресс заданий.
        </Guest>
      )}
      <RefreshAt at={next} />
      {[true, false].map((daily) => (
        <section key={String(daily)}>
          <h2 className="collect-section">
            {daily ? "Ежедневные" : "Постоянные"}{" "}
            {daily && <small>Обновление в 00:00 UTC</small>}
          </h2>
          <div className="quest-grid">
            {rows
              .filter((q) => q.daily === daily)
              .map((q) => {
                const ready = q.progress >= q.goal;
                return (
                  <article
                    key={q.id}
                    className={
                      "panel quest-card" +
                      (ready && !q.claimed ? " quest-ready" : "")
                    }
                  >
                    <div className="quest-top">
                      <h3>{q.name}</h3>
                      <span className="reward-number">
                        <Star size={14} fill="currentColor" />
                        {q.stars}
                      </span>
                    </div>
                    <p>{q.description}</p>
                    {q.box && (
                      <span className="quest-box">
                        <PackageOpen size={14} /> Полевой кейс
                      </span>
                    )}
                    <div className="quest-end">
                      <label>
                        <span>
                          {q.claimed
                            ? "Выполнено"
                            : ready
                              ? "Цель достигнута"
                              : "Прогресс"}
                        </span>
                        <span>
                          {q.progress} / {q.goal}
                        </span>
                        <progress
                          max={q.goal}
                          value={q.progress}
                          aria-label={q.name}
                        />
                      </label>
                      {p && (
                        <Action
                          data={{
                            action: "quest",
                            quest: q.id,
                            period: daily ? today : "once",
                          }}
                          disabled={q.claimed || !ready}
                          variant={
                            ready && !q.claimed ? "primary" : "secondary"
                          }
                        >
                          {q.claimed ? (
                            <>
                              <Check />
                              Получено
                            </>
                          ) : ready ? (
                            "Получить награду"
                          ) : (
                            "В процессе"
                          )}
                        </Action>
                      )}
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </>
  );
}
