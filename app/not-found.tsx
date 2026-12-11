import Link from "next/link";
export default function NotFound() {
  return (
    <div className="panel">
      <h1>Страница не найдена</h1>
      <p className="sub">Проверьте адрес или откройте каталог игр.</p>
      <Link className="btn btn-primary" href="/games">
        Все игры
      </Link>
    </div>
  );
}
