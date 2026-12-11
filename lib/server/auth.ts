import {
  createHmac,
  randomBytes,
  scrypt as derive,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { cache } from "react";
import { cookies } from "next/headers";
import { db, type Tx } from "../db";
import * as t from "../db/schema";
import { award, grantItem, progress, visit } from "./economy";
import { requireRule } from "./errors";

export const COOKIE = "sz_session";
export const MAX_AGE = 30 * 86400;
export function digest(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32)
    throw Error("AUTH_SECRET must contain at least 32 characters");
  return createHmac("sha256", secret).update(value).digest("hex");
}
const key = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) =>
    derive(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (err, value) => (err ? reject(err) : resolve(value)),
    ),
  );
async function passwordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + "." + (await key(password, salt)).toString("hex");
}
async function newSession(tx: Tx, uid: string) {
  const token = randomBytes(32).toString("base64url");
  await tx
    .insert(t.sessions)
    .values({
      token: digest(token),
      userId: uid,
      expiresAt: new Date(Date.now() + MAX_AGE * 1000),
    });
  await tx
    .delete(t.sessions)
    .where(
      and(eq(t.sessions.userId, uid), sql`${t.sessions.expiresAt}<=now()`),
    );
  return token;
}
export async function register(
  username: string,
  email: string,
  password: string,
) {
  const hash = await passwordHash(password);
  return db().transaction(async (tx) => {
    const [u] = await tx
      .insert(t.users)
      .values({
        username,
        handle: username.toLowerCase(),
        email,
        passwordHash: hash,
      })
      .onConflictDoNothing()
      .returning({ id: t.users.id });
    requireRule(u, "Это имя или email уже заняты.", 409);
    await tx.insert(t.profiles).values({ userId: u.id });
    await tx.insert(t.settings).values({ userId: u.id });
    await award(tx, u.id, 30, "signup", "Стартовый подарок", "signup/start");
    await award(
      tx,
      u.id,
      5,
      "quest",
      "Добро пожаловать в darkup",
      "quest/welcome/once",
    );
    await progress(tx, u.id, "signup");
    await tx
      .update(t.userQuests)
      .set({ claimedAt: new Date() })
      .where(
        and(eq(t.userQuests.userId, u.id), eq(t.userQuests.quest, "welcome")),
      );
    await grantItem(tx, u.id, "bear", "signup/gift");
    await grantItem(tx, u.id, "drift", "signup/skin");
    await visit(tx, u.id);
    return newSession(tx, u.id);
  });
}
export async function login(email: string, password: string) {
  const [u] = await db().select().from(t.users).where(eq(t.users.email, email));
  const [salt, hash] = u?.passwordHash.split(".") ?? [
    "absent-account",
    Buffer.alloc(64).toString("hex"),
  ];
  const match = timingSafeEqual(
    await key(password, salt),
    Buffer.from(hash, "hex"),
  );
  requireRule(u && match, "Проверьте email и пароль.", 401);
  return db().transaction(async (tx) => {
    await visit(tx, u.id);
    return newSession(tx, u.id);
  });
}
export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const [u] = await db()
    .select({
      id: t.users.id,
      username: t.users.username,
      createdAt: t.users.createdAt,
    })
    .from(t.sessions)
    .innerJoin(t.users, eq(t.sessions.userId, t.users.id))
    .where(
      and(
        eq(t.sessions.token, digest(token)),
        gt(t.sessions.expiresAt, new Date()),
      ),
    );
  return u ?? null;
});
export async function logout(token?: string) {
  if (token)
    await db()
      .delete(t.sessions)
      .where(eq(t.sessions.token, digest(token)));
}
