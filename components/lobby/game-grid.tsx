import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Art } from "@/components/art";
import { games } from "@/lib/catalog";
import "./lobby.css";

export function GameGrid({ detailed = false }: { detailed?: boolean }) {
  return (
    <div className={"lobby-games" + (detailed ? " lobby-games-detailed" : "")}>
      {games.map((game) => (
        <Link
          key={game.id}
          href={"/games/" + game.id}
          className="lobby-game"
          aria-label={"Открыть игру «" + game.name + "»"}
        >
          <div className="lobby-game-art">
            <Art src={"/art/" + game.id + ".svg"} priority />
          </div>
          <div className="lobby-game-info">
            <div>
              <span>{game.genre}</span>
              <h3>{game.name}</h3>
            </div>
            <ArrowUpRight aria-hidden="true" />
          </div>
          {detailed && <p>{game.description}</p>}
        </Link>
      ))}
    </div>
  );
}
