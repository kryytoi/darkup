import { sql } from "drizzle-orm";
import { ZodError } from "zod";
import { NextResponse } from "next/server";
import { db } from "../db";
import { digest } from "./auth";
import { Fault, requireRule } from "./errors";

export async function body(req: Request) {
  const origin = req.headers.get("origin"),
    host = req.headers.get("host");
  requireRule(
    host && origin === new URL(req.url).protocol + "//" + host,
    "Проверьте источник запроса.",
    403,
  );
  requireRule(
    req.headers.get("content-type")?.split(";")[0] === "application/json",
    "Нужен JSON.",
    415,
  );
  const reader = req.body?.getReader();
  requireRule(reader, "Пустой запрос.");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > 65536) {
      await reader.cancel();
      throw new Fault("Запрос слишком большой.", 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new Fault("Некорректный JSON.");
  }
}
export function clientKey(req: Request) {
  return process.env.VERCEL === "1"
    ? (
        req.headers.get("x-vercel-forwarded-for") ??
        req.headers.get("x-forwarded-for") ??
        "unknown"
      )
        .split(",")[0]
        .trim()
    : "local";
}
export async function limit(
  name: string,
  identity: string,
  max: number,
  seconds: number,
) {
  const k = digest(name + "/" + identity);
  const r = await db().execute<{
    count: number;
  }>(sql`insert into darkup.rate_limits as l (key,count,until) values (${k},1,now()+${seconds}*interval '1 second')
    on conflict (key) do update set count=case when l.until<=now() then 1 else least(l.count+1,${max + 1}) end,
    until=case when l.until<=now() then excluded.until else l.until end returning count`);
  if (Math.random() < 0.01)
    await db().execute(
      sql`delete from darkup.rate_limits where until<now()-interval '1 day'`,
    );
  requireRule(
    r.rows[0].count <= max,
    "Слишком много запросов. Попробуйте позже.",
    429,
  );
}
export function failure(err: unknown) {
  if (err instanceof Fault)
    return NextResponse.json({ error: err.message }, { status: err.status });
  if (err instanceof ZodError)
    return NextResponse.json(
      { error: err.issues[0]?.message ?? "Проверьте поля." },
      { status: 400 },
    );
  const code =
    (err as { cause?: { code?: string }; code?: string })?.cause?.code ??
    (err as { code?: string })?.code;
  console.error("darkup request failed", code ?? "service unavailable");
  return NextResponse.json(
    { error: "Не удалось связаться с игровым сервером. Попробуйте ещё раз." },
    { status: 503 },
  );
}
