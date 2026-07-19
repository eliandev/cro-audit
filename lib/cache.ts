import type { Diagnosis } from "./types";

/**
 * Caché de diagnósticos por URL (TTL ~30 min).
 *
 * Por defecto usa memoria del proceso (por lambda). Si están seteadas las
 * variables de Upstash, usa su API REST (vía fetch, sin dependencia dura) para
 * compartir caché entre invocaciones — así el link compartible es rápido y no
 * re-corre PageSpeed (PRD §7).
 */

const TTL_SECONDS = 1_800; // 30 min
const KEY_PREFIX = "diag:";

/* ── Memoria (fallback) ────────────────────────────────────── */

interface MemEntry {
  value: Diagnosis;
  expires: number;
}
const mem = new Map<string, MemEntry>();

function memGet(key: string): Diagnosis | null {
  const hit = mem.get(key);
  if (!hit) return null;
  if (hit.expires < nowMs()) {
    mem.delete(key);
    return null;
  }
  return hit.value;
}

function memSet(key: string, value: Diagnosis): void {
  mem.set(key, { value, expires: nowMs() + TTL_SECONDS * 1000 });
}

/* ── Upstash (opcional, vía REST) ──────────────────────────── */

function upstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN,
  );
}

async function upstashCommand(cmd: (string | number)[]): Promise<unknown> {
  const url = process.env.UPSTASH_REDIS_REST_URL as string;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN as string;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(cmd),
  });
  if (!res.ok) throw new Error(`upstash ${res.status}`);
  const data = (await res.json()) as { result?: unknown };
  return data.result ?? null;
}

/* ── API pública ───────────────────────────────────────────── */

export async function getCachedDiagnosis(
  urlKey: string,
): Promise<Diagnosis | null> {
  const key = KEY_PREFIX + urlKey;
  if (upstashConfigured()) {
    try {
      const raw = await upstashCommand(["GET", key]);
      if (typeof raw === "string") return JSON.parse(raw) as Diagnosis;
      return null;
    } catch {
      // Si Upstash falla, intentamos memoria.
      return memGet(key);
    }
  }
  return memGet(key);
}

export async function setCachedDiagnosis(
  urlKey: string,
  value: Diagnosis,
): Promise<void> {
  const key = KEY_PREFIX + urlKey;
  memSet(key, value); // siempre cacheamos en memoria también
  if (upstashConfigured()) {
    try {
      await upstashCommand([
        "SET",
        key,
        JSON.stringify(value),
        "EX",
        TTL_SECONDS,
      ]);
    } catch {
      // no-op: la memoria ya cubre esta invocación
    }
  }
}

// `Date.now` está permitido en runtime de servidor (no en scripts de workflow).
function nowMs(): number {
  return Date.now();
}
