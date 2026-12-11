import { and, desc, eq, gt, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { ArcadeGame } from "@/components/games/arcade";
import { Mines, type MineView } from "@/components/games/mines";
import { games } from "@/lib/catalog";
import { db } from "@/lib/db";
import { rounds } from "@/lib/db/schema";
import { currentUser } from "@/lib/server/auth";
import "./games.css";
type Props = { params: Promise<{ game: string }> };
export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  return { title: games.find((g) => g.id === game)?.name ?? "Аркады" };
}
export default async function Page({ params }: Props) {
  const { game } = await params,
    definition = games.find((g) => g.id === game);
  if (!definition || game === "upgrader") notFound();
  const user = await currentUser();
  let initial: MineView | null = null;
  if (game === "mines" && user) {
    const [r] = await db()
      .select()
      .from(rounds)
      .where(
        and(
          eq(rounds.userId, user.id),
          eq(rounds.game, "mines"),
          eq(rounds.status, "active"),
          gt(rounds.startedAt, sql`now() - interval '2 hours'`),
        ),
      )
      .orderBy(desc(rounds.startedAt))
      .limit(1);
    if (r && "mines" in r.state)
      initial = {
        id: r.id,
        size: r.state.size,
        count: r.state.mines.length,
        opened: r.state.opened,
        difficulty: r.state.difficulty,
        mines: [],
        status: "active",
        result: null,
      };
  }
  return (
    <>
      <div className="page-head">
        <h1>{definition.name}</h1>
        <p className="sub">{definition.description}</p>
      </div>
      {game === "mines" ? (
        <Mines signed={!!user} initial={initial} />
      ) : (
        <ArcadeGame game={game === "plane" ? "plane" : "cow"} signed={!!user} />
      )}
    </>
  );
}
