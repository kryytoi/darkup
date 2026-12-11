import { GameGrid } from "@/components/lobby/game-grid";
export const metadata = { title: "Все игры" };
export default function Page() {
  return (
    <>
      <header className="page-head">
        <h1>Все игры</h1>
        <p className="sub">Выберите аркаду для следующей партии.</p>
      </header>
      <GameGrid detailed />
    </>
  );
}
