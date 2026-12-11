import { Check, LockKeyhole, Snowflake, Zap } from "lucide-react";
import { snapshot } from "@/lib/server/snapshot";
import { art, byId, days, rewardName, utcDay } from "@/lib/catalog";
import { Art } from "@/components/art";
import { Action, RefreshAt } from "@/components/collection/action";
import { Guest, PageHeader } from "@/components/collection/shared";
export const metadata = { title: "Адвент-календарь" };
function RewardArt({ reward }: { reward: (typeof days)[number] }) {
  switch (reward.kind) {
    case "item":
      return <Art src={art(byId[reward.item])} />;
    case "vip":
      return <Art src="/art/gift-crown.svg" />;
    case "case":
      return <Art src="/art/case.svg" />;
    case "stars":
      return <Art src="/art/gift-star.svg" />;
    case "points":
      return <Zap className="day-points" size={33} />;
  }
}
export default async function AdventPage() {
  const p = await snapshot(),
    today = utcDay(),
    total = p?.dayCount ?? 0;
  const claimedToday = p?.claimedToday ?? false;
  const current = (claimedToday ? Math.max(0, total - 1) : total) % days.length;
  const next = new Date(Date.parse(today) + 86400000).toISOString();
  return (
    <>
      <PageHeader
        title="Адвент-календарь"
        description="Открывайте по одной награде в сутки. После пропуска вы продолжите со следующей закрытой ячейки."
      />
      <RefreshAt at={next} />
      <div className="panel advent-hero">
        <div className="advent-token">
          <RewardArt reward={days[current]} />
        </div>
        <div className="advent-summary">
          <small>
            <Snowflake size={15} /> День {current + 1} из {days.length}
          </small>
          <h2>{rewardName(days[current])}</h2>
          <p>
            {claimedToday
              ? "Сегодняшняя ячейка открыта. Следующая награда появится в 00:00 UTC."
              : "Сегодняшняя награда доступна до 00:00 UTC."}
          </p>
        </div>
        {p && (
          <Action
            data={{ action: "daily", step: total + 1, date: today }}
            disabled={claimedToday}
          >
            {claimedToday ? (
              <>
                <Check />
                Получено
              </>
            ) : (
              "Забрать награду"
            )}
          </Action>
        )}
      </div>
      {!p && (
        <Guest path="/advent">
          Войдите, чтобы получить подарок первого дня.
        </Guest>
      )}
      <h2 className="collect-section">Награды сезона</h2>
      <div className="calendar-grid">
        {days.map((d, i) => {
          const obtained = i < current || (i === current && claimedToday),
            available = i === current && !claimedToday;
          return (
            <article
              key={i}
              className={
                "day-cell" +
                (available ? " day-current" : "") +
                (obtained ? " day-obtained" : "")
              }
            >
              <div>
                <small>День {i + 1}</small>
                {obtained ? (
                  <Check aria-label="Получена" size={14} />
                ) : available ? (
                  <Snowflake aria-label="Сегодня" size={14} />
                ) : (
                  <LockKeyhole aria-label="Позже" size={12} />
                )}
              </div>
              <RewardArt reward={d} />
              <span>{rewardName(d)}</span>
            </article>
          );
        })}
      </div>
      <p className="calendar-caption">
        После дня {days.length} начинается новый круг наград.
      </p>
    </>
  );
}
