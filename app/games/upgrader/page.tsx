import { desc, eq, and } from "drizzle-orm";
import { Upgrader } from "@/components/games/upgrader";
import { snapshot } from "@/lib/server/snapshot";
import { db } from "@/lib/db";
import { results } from "@/lib/db/schema";
export const metadata = { title: "Skin Upgrader" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ item?: string }>;
}) {
  const { item } = await searchParams;
  const p = await snapshot();
  const history = p
    ? await db()
        .select({ id: results.sessionId, summary: results.summary })
        .from(results)
        .where(and(eq(results.userId, p.id), eq(results.game, "upgrader")))
        .orderBy(desc(results.createdAt))
        .limit(8)
    : [];
  return (
    <>
      <div className="page-head">
        <h1>Skin Upgrader</h1>
        <p className="sub">Выберите свой скин и цель для улучшения.</p>
      </div>
      <Upgrader
        initialItem={item}
        player={
          p ? { items: p.items, balance: p.balance, points: p.points } : null
        }
        history={history}
      />
    </>
  );
}
