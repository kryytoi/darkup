"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Bell,
  Boxes,
  CalendarDays,
  CheckCheck,
  ChevronDown,
  ChevronsUp,
  CircleUserRound,
  ClipboardList,
  Gamepad2,
  Grid2x2,
  History,
  House,
  Layers3,
  Menu,
  PackageOpen,
  Plane,
  Route,
  Snowflake,
  Star,
  X,
} from "lucide-react";
import { Art } from "./art";
import { SoundButton, SoundProvider } from "./sound";
const sections = [
  {
    name: "Платформа",
    links: [
      { url: "/", title: "Главная", icon: House },
      { url: "/games", title: "Все игры", icon: Gamepad2 },
      { url: "/quests", title: "Задания", icon: ClipboardList },
      { url: "/advent", title: "Адвент-календарь", icon: CalendarDays },
    ],
  },
  {
    name: "Аркады",
    links: [
      { url: "/games/plane", title: "Самолётик", icon: Plane },
      { url: "/games/mines", title: "Mines", icon: Grid2x2 },
      { url: "/games/cow", title: "Коровка", icon: Route },
      { url: "/games/upgrader", title: "Upgrader", icon: ChevronsUp },
    ],
  },
  {
    name: "Коллекция",
    links: [
      { url: "/inventory", title: "Инвентарь", icon: Layers3 },
      { url: "/cases", title: "Кейсы", icon: PackageOpen },
      { url: "/history", title: "История", icon: History },
      { url: "/profile", title: "Профиль", icon: CircleUserRound },
    ],
  },
];
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="darkup · Главная">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path
          d="m5 25 13-16h13L18 25Zm11 7 8-10h12l-8 10Z"
          fill="currentColor"
        />
      </svg>
      <span>
        dark<em>up</em>
      </span>
    </Link>
  );
}
type ShellUser = {
  name: string;
  avatar: string;
  balance: number;
  ready: number;
  sound: boolean;
} | null;
export function Shell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const path = usePathname(),
    [open, setOpen] = useState(false),
    [pop, setPop] = useState<"bell" | "user" | null>(null);
  function links() {
    return sections.map((g) => (
      <div className="nav-group" key={g.name}>
        <span>{g.name}</span>
        {g.links.map((l) => (
          <Link
            href={l.url}
            key={l.url}
            aria-current={l.url === path ? "page" : undefined}
            className={path === l.url ? "active" : ""}
            onClick={() => setOpen(false)}
          >
            <l.icon />
            {l.title}
          </Link>
        ))}
      </div>
    ));
  }
  const popLink = (url: string, title: string) => (
    <Link href={url} onClick={() => setPop(null)}>
      {title}
    </Link>
  );
  return (
    <SoundProvider
      key={user?.name ?? "guest"}
      enabled={user?.sound ?? true}
      signed={!!user}
    >
      <a className="skip" href="#main">
        К содержимому
      </a>
      <header className="topbar">
        <Logo />
        <div className="toplinks">
          <Link href="/" className={path === "/" ? "active" : ""}>
            Обзор
          </Link>
          <Link
            href="/games"
            className={path.startsWith("/games") ? "active" : ""}
          >
            Игры
          </Link>
          <Link
            href="/inventory"
            className={path === "/inventory" ? "active" : ""}
          >
            Коллекция
          </Link>
        </div>
        <div className="top-actions">
          {user && (
            <Link href="/history" className="balance-chip">
              <Star fill="currentColor" />
              {user.balance}
            </Link>
          )}
          <SoundButton />
          <button
            className="icon-btn bell"
            aria-expanded={pop === "bell"}
            aria-label="Уведомления"
            onClick={() => setPop(pop === "bell" ? null : "bell")}
          >
            <Bell />
            {!!user?.ready && <i />}
          </button>
          {user ? (
            <button
              aria-expanded={pop === "user"}
              aria-label="Меню профиля"
              className="avatar-btn"
              onClick={() => setPop(pop === "user" ? null : "user")}
            >
              <Art src={"/art/gift-" + user.avatar + ".svg"} />
              <ChevronDown size={14} />
            </button>
          ) : (
            <Link href="/login" className="login-link">
              Войти
            </Link>
          )}
        </div>
        {pop && (
          <>
            <button
              className="pop-dismiss"
              tabIndex={-1}
              aria-label="Закрыть панель"
              onClick={() => setPop(null)}
            />
            <div
              className="popover"
              onKeyDown={(e) => {
                if (e.key === "Escape") setPop(null);
              }}
            >
              {pop === "bell" ? (
                <>
                  <strong>
                    <CheckCheck size={17} /> Уведомления
                  </strong>
                  <p>
                    {user
                      ? user.ready
                        ? "Можно получить награды за задания."
                        : "Все уведомления прочитаны."
                      : "Войдите, чтобы получать награды."}
                  </p>
                  {popLink(
                    user ? "/quests" : "/login",
                    user ? "Открыть задания" : "Войти",
                  )}
                </>
              ) : (
                <>
                  <strong>{user?.name}</strong>
                  {popLink("/profile", "Мой профиль")}
                  {popLink("/history", "История операций")}
                </>
              )}
            </div>
          </>
        )}
      </header>
      <div className="workspace">
        <aside className="sidebar">
          <nav aria-label="Боковое меню">{links()}</nav>
          <div className="side-season">
            <Snowflake size={18} /> Зимний сезон
          </div>
        </aside>
        <main id="main">{children}</main>
      </div>
      <nav className="mobile-nav" aria-label="Мобильная навигация">
        {[
          { url: "/", title: "Главная", icon: House },
          { url: "/games", title: "Игры", icon: Gamepad2 },
          { url: "/inventory", title: "Предметы", icon: Boxes },
          { url: "/quests", title: "Задания", icon: ClipboardList },
        ].map((l) => (
          <Link
            key={l.url}
            href={l.url}
            aria-current={path === l.url ? "page" : undefined}
          >
            <l.icon />
            {l.title}
          </Link>
        ))}
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <button>
              <Menu />
              Меню
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content className="drawer" aria-describedby={undefined}>
              <div className="section-head">
                <Dialog.Title>Навигация</Dialog.Title>
                <Dialog.Close className="icon-btn" aria-label="Закрыть меню">
                  <X />
                </Dialog.Close>
              </div>
              <nav>{links()}</nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </nav>
    </SoundProvider>
  );
}
