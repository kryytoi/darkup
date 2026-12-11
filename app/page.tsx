import Link from "next/link";
import { ArrowRight, ChevronRight, Plane } from "lucide-react";
import { Art } from "@/components/art";
import { Button } from "@/components/ui/button";
import { Dashboard, Shortcuts } from "@/components/lobby/dashboard";
import { GameGrid } from "@/components/lobby/game-grid";
import { snapshot } from "@/lib/server/snapshot";
import "@/components/lobby/lobby.css";

export default async function Home() {
  const player = await snapshot();
  return (
    <div className="lobby">
      <header className="lobby-heading">
        <div>
          <h1>Игровой центр</h1>
          <p>
            {player
              ? "С возвращением, " + player.username + "!"
              : "Добро пожаловать в darkup."}
          </p>
        </div>
      </header>
      <div className="lobby-featured">
        <section className="lobby-hero" aria-labelledby="featured-game">
          <div className="lobby-hero-copy">
            <span className="lobby-genre">
              <Plane size={15} aria-hidden="true" /> Воздушная аркада
            </span>
            <h2 id="featured-game">Самолётик</h2>
            <p>
              Пролетите над ледяной бухтой, соберите звёзды и посадите самолёт
              на острове.
            </p>
            <Button asChild>
              <Link href="/games/plane">
                Начать полёт <ArrowRight />
              </Link>
            </Button>
          </div>
          <div className="lobby-panorama">
            <Art
              src="/art/plane.svg"
              priority
              alt="Красный самолётик над заснеженными островами"
            />
          </div>
        </section>
        <Shortcuts player={player} />
      </div>
      <section aria-labelledby="lobby-games-heading">
        <div className="section-head">
          <h2 id="lobby-games-heading">Аркады</h2>
          <Link href="/games">
            Все игры <ChevronRight size={15} />
          </Link>
        </div>
        <GameGrid />
      </section>
      <Dashboard player={player} />
    </div>
  );
}
