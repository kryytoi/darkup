"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorText, post } from "@/lib/client";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export function AuthForm({
  mode,
  next,
}: {
  mode: "register" | "login";
  next: string;
}) {
  const registering = mode === "register";
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const alternate =
    (registering ? "/login" : "/register") +
    (next === "/" ? "" : "?next=" + encodeURIComponent(next));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const confirmation = String(data.get("confirmation") ?? "");
    const username = String(data.get("username") ?? "").trim();
    if (registering && !/^[\p{L}\p{N}_-]{3,24}$/u.test(username)) {
      setError(
        "Используйте от 3 до 24 букв, цифр, дефисов или подчёркиваний в имени.",
      );
      return;
    }
    if (registering && password !== confirmation) {
      setError("Пароли должны совпадать.");
      return;
    }
    setError("");
    setBusy(true);
    pending.current = true;
    try {
      await post(
        "/api/auth/" + mode,
        registering
          ? { username, email, password, confirmation }
          : { email, password },
      );
      window.location.replace(next);
    } catch (cause) {
      setError(errorText(cause));
      setBusy(false);
      pending.current = false;
    }
  }

  return (
    <form
      className="lobby-form"
      method="post"
      action={"/api/auth/" + mode}
      onSubmit={submit}
      aria-busy={busy}
    >
      {registering && (
        <label>
          Имя пользователя
          <input
            name="username"
            autoComplete="username"
            required
            minLength={3}
            maxLength={24}
            placeholder="Ваш игровой ник"
          />
        </label>
      )}
      <label>
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          placeholder="name@example.com"
        />
      </label>
      <label>
        Пароль
        <span className="lobby-password">
          <input
            name="password"
            type={visible ? "text" : "password"}
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={registering ? 10 : 1}
            maxLength={128}
            required
            aria-describedby={registering ? "password-hint" : undefined}
          />
          <button
            className="icon-btn"
            type="button"
            aria-pressed={visible}
            aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </span>
      </label>
      {registering && (
        <>
          <small id="password-hint">Не менее 10 символов.</small>
          <label>
            Подтвердите пароль
            <input
              type={visible ? "text" : "password"}
              name="confirmation"
              autoComplete="new-password"
              maxLength={128}
              required
            />
          </label>
        </>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!ready || busy}>
        {busy ? "Подождите…" : registering ? "Создать аккаунт" : "Войти"}
        <ArrowRight aria-hidden="true" />
      </Button>
      <p className="lobby-switch">
        {registering ? "Уже есть аккаунт?" : "Впервые в darkup?"}{" "}
        <Link href={alternate}>
          {registering ? "Войти" : "Создать аккаунт"}
        </Link>
      </p>
    </form>
  );
}

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  async function logout() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await post("/api/auth/logout", {});
      window.location.replace("/");
    } catch (cause) {
      setError(errorText(cause));
      setBusy(false);
      pending.current = false;
    }
  }
  return (
    <div>
      <Button
        variant="secondary"
        type="button"
        disabled={busy}
        onClick={logout}
      >
        <LogOut aria-hidden="true" />
        {busy ? "Выходим…" : "Выйти из аккаунта"}
      </Button>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
    </div>
  );
}
