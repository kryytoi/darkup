import { drizzle as postgres } from "drizzle-orm/node-postgres";
import { Agent } from "node:https";
import { drizzle as neon } from "drizzle-orm/neon-serverless";
import { Pool, type PoolClient } from "pg";
import {
  Pool as NeonPool,
  neonConfig,
  type PoolClient as NeonClient,
} from "@neondatabase/serverless";
import WebSocket from "ws";
import * as schema from "./schema";

// A workstation can use its existing HTTPS proxy for the TLS tunnel to Neon.
// Node 22.21+ supports proxyEnv on the built-in Agent.
const proxy = process.env.NEON_HTTPS_PROXY;
if (proxy) {
  const options = { keepAlive: true, proxyEnv: { HTTPS_PROXY: proxy } };
  const agent = new Agent(options);
  neonConfig.webSocketConstructor = class extends WebSocket {
    constructor(address: string, protocols?: string | string[]) {
      super(address, protocols, { agent });
    }
  };
} else {
  neonConfig.webSocketConstructor = WebSocket;
}
const runtime = globalThis as typeof globalThis & {
  zoneLocal?: Pool;
  zoneNeon?: NeonPool;
};

// Database exceptions can contain a connection URI or SQL parameters. Log codes only.
export function databaseErrorCode(error: unknown): string {
  const e = error as { code?: unknown; cause?: { code?: unknown } } | undefined;
  const code = e?.cause?.code ?? e?.code;
  return typeof code === "string" && /^[A-Z0-9_]{3,32}$/.test(code)
    ? code
    : "DATABASE_ERROR";
}

function reportDisconnect(error: unknown) {
  console.error("Database connection closed:", databaseErrorCode(error));
}

export function isNeon(url: string) {
  const host = new URL(url).hostname;
  return host.endsWith(".neon.tech") || host.endsWith(".neon.build");
}

export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw Error("DATABASE_URL is required");
  const opts = {
    connectionString: url,
    max: 4,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 15000,
    enableChannelBinding: true,
  };
  if (isNeon(url)) {
    if (!runtime.zoneNeon) {
      runtime.zoneNeon = new NeonPool(opts);
      runtime.zoneNeon.on("error", reportDisconnect);
      runtime.zoneNeon.on("connect", (client: NeonClient) =>
        client.on("error", reportDisconnect),
      );
    }
    return neon(runtime.zoneNeon, { schema });
  }
  if (!runtime.zoneLocal) {
    runtime.zoneLocal = new Pool(opts);
    runtime.zoneLocal.on("error", reportDisconnect);
    runtime.zoneLocal.on("connect", (client: PoolClient) =>
      client.on("error", reportDisconnect),
    );
  }
  return postgres(runtime.zoneLocal, { schema });
}

export async function closeDb() {
  await Promise.all([runtime.zoneLocal?.end(), runtime.zoneNeon?.end()]);
  delete runtime.zoneNeon;
  delete runtime.zoneLocal;
}
export type Tx = Parameters<
  Parameters<ReturnType<typeof db>["transaction"]>[0]
>[0];
