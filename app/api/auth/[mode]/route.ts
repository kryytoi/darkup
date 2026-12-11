import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { COOKIE, MAX_AGE, login, logout, register } from "@/lib/server/auth";
import { body, clientKey, failure, limit } from "@/lib/server/http";
import { requireRule } from "@/lib/server/errors";
const email = z
  .email("Проверьте адрес email.")
  .max(254)
  .transform((s) => s.toLowerCase());
const credentials = z.object({ email, password: z.string().min(1).max(128) });
const signup = credentials
  .extend({
    username: z
      .string()
      .trim()
      .min(3, "Имя должно содержать от 3 до 24 символов.")
      .max(24)
      .regex(
        /^[\p{L}\p{N}_-]+$/u,
        "В имени допустимы буквы, цифры, дефис и подчёркивание.",
      ),
    password: z
      .string()
      .min(10, "Пароль должен содержать не менее 10 символов.")
      .max(128),
    confirmation: z.string().max(128),
  })
  .refine((v) => v.password === v.confirmation, "Пароли должны совпадать.");
export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ mode: string }> },
) {
  try {
    const { mode } = await ctx.params;
    requireRule(
      ["login", "register", "logout"].includes(mode),
      "Маршрут не найден.",
      404,
    );
    const data = await body(req);
    const res = NextResponse.json({ ok: true });
    if (mode === "logout") {
      await logout(req.cookies.get(COOKIE)?.value);
      res.cookies.delete(COOKIE);
      return res;
    }
    await limit(
      mode + "/ip",
      clientKey(req),
      mode === "register" ? 12 : 45,
      600,
    );
    const v = credentials.parse(data);
    await limit(mode + "/email", v.email, 12, 600);
    const token =
      mode === "register"
        ? await (async () => {
            const s = signup.parse(data);
            return register(s.username, s.email, s.password);
          })()
        : await login(v.email, v.password);
    res.cookies.set(COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: MAX_AGE,
    });
    return res;
  } catch (err) {
    return failure(err);
  }
}
