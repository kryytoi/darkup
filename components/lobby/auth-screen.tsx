import { redirect } from "next/navigation";
import { Snowflake } from "lucide-react";
import { Art } from "@/components/art";
import { currentUser } from "@/lib/server/auth";
import { games } from "@/lib/catalog";
import { AuthForm } from "./auth-form";
import "./lobby.css";

const destinations = new Set([
  "/",
  "/games",
  "/inventory",
  "/cases",
  "/advent",
  "/profile",
  "/history",
  "/quests",
  ...games.map((game) => "/games/" + game.id),
]);
export type AuthQuery = Promise<{ next?: string | string[] }>;

export async function AuthScreen({
  mode,
  searchParams,
}: {
  mode: "login" | "register";
  searchParams: AuthQuery;
}) {
  const [{ next }, user] = await Promise.all([searchParams, currentUser()]);
  const destination =
    typeof next === "string" && destinations.has(next) ? next : "/";
  if (user) redirect(destination);
  const registering = mode === "register";
  return (
    <section className="lobby-auth">
      <div className="lobby-auth-art" aria-hidden="true">
        <Art src="/art/plane.svg" priority />
      </div>
      <div className="lobby-auth-body">
        <Snowflake className="lobby-auth-mark" aria-hidden="true" />
        <h1>{registering ? "Регистрация" : "С возвращением"}</h1>
        <p className="sub">
          {registering
            ? "Ваша первая коллекция начинается с медвежонка, скина и 35 звёзд."
            : "Войдите, чтобы продолжить игры и открыть свою коллекцию."}
        </p>
        <AuthForm mode={mode} next={destination} />
      </div>
    </section>
  );
}
