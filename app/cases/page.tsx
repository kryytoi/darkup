import Link from "next/link";
import { PackageOpen } from "lucide-react";
import { snapshot } from "@/lib/server/snapshot";
import { art, byId, caseDefs, rarities } from "@/lib/catalog";
import { Art } from "@/components/art";
import { Action } from "@/components/collection/action";
import { Guest, PageHeader, formatDate } from "@/components/collection/shared";
export const metadata = { title: "Кейсы" };
export default async function CasesPage() {
  const p = await snapshot();
  return (
    <>
      <PageHeader
        title="Кейсы"
        description="Кейсы выдаются за задания, достижения и адвент. В каждом заранее указан предмет."
      />
      {!p && (
        <Guest path="/cases">Войдите, чтобы открыть полученный кейс.</Guest>
      )}
      {p && (
        <section>
          <h2 className="collect-section">Мои кейсы</h2>
          {p.boxes.length === 0 ? (
            <p className="panel collection-empty">
              <PackageOpen size={18} />
              <span>
                Первый кейс можно получить за задание{" "}
                <Link className="text-link" href="/quests">
                  «Первый запуск»
                </Link>
                .
              </span>
            </p>
          ) : (
            <div className="box-grid">
              {p.boxes.map((b) => {
                const def = caseDefs.find((c) => c.id === b.definition);
                if (!def) return null;
                const d = byId[def.reward];
                return (
                  <article className="panel box-card" key={b.id}>
                    <div className="box-art">
                      <Art src={b.openedAt ? art(d) : "/art/case.svg"} />
                    </div>
                    <div>
                      <small>
                        {b.openedAt
                          ? "Открыт " + formatDate(b.openedAt)
                          : "Получен " + formatDate(b.createdAt)}
                      </small>
                      <h3>{def.name}</h3>
                      <p>Внутри — {d.name}</p>
                    </div>
                    <Action
                      data={{ action: "case", id: b.id }}
                      disabled={!!b.openedAt}
                    >
                      {b.openedAt ? "Кейс открыт" : "Открыть кейс"}
                    </Action>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      <h2 className="collect-section">Содержимое кейсов</h2>
      <div className="box-grid">
        {caseDefs.map((c) => {
          const d = byId[c.reward];
          return (
            <article className="panel case-definition" key={c.id}>
              <div className="case-cover">
                <Art className="case-img" src="/art/case.svg" />
                <Art className="case-drop" src={art(d)} />
              </div>
              <h3>{c.name}</h3>
              <p>{c.description}</p>
              <div className={"case-prize rarity-" + d.rarity}>
                <span>{d.name}</span>
                <small className="inv-rarity">{rarities[d.rarity]}</small>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
