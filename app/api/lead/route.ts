import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import { rateLimit, clientIp } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BodySchema = z.object({
  email: z.string().min(3).max(320),
  url: z.string().max(2000).optional(),
  tipo: z.enum(["reporte", "plan"]).optional(),
  resumen: z.string().max(500).optional(),
  consent: z.boolean().optional(),
  website: z.string().max(200).optional(), // honeypot
});

function sha256(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ip = clientIp(req.headers);
  const rl = rateLimit(`lead:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "rate_limited" },
      { status: 429, headers: { "retry-after": String(rl.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  const { email, url, tipo, resumen, consent, website } = parsed.data;

  // Honeypot: si un bot llenó el campo oculto, fingimos éxito y descartamos.
  if (website && website.trim().length > 0) {
    return NextResponse.json({ ok: true, duplicate: false });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_RE.test(normalizedEmail)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }

  const emailHash = sha256(normalizedEmail);
  let duplicate = false;

  // Persistencia en Firestore (best-effort si está configurado).
  const db = getDb();
  if (db) {
    try {
      const ref = db.collection("leads").doc(emailHash);
      const snap = await ref.get();
      duplicate = snap.exists;
      await ref.set(
        {
          email: normalizedEmail,
          url: url ?? null,
          resumen: resumen ?? null,
          tipo: tipo ?? "reporte",
          fuente: "cro-audits",
          consent: consent ?? false,
          user_agent: req.headers.get("user-agent") ?? null,
          ip_hash: sha256(ip),
          submissions: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
          ...(duplicate ? {} : { createdAt: FieldValue.serverTimestamp() }),
        },
        { merge: true },
      );
    } catch (err) {
      console.error("[lead] Firestore write failed:", err);
      return NextResponse.json({ error: "internal" }, { status: 500 });
    }
  } else {
    console.warn(
      "[lead] Firebase no configurado: lead recibido pero no persistido.",
    );
  }

  // Disparar el Lead Engine (n8n) si hay webhook — no bloquea la respuesta.
  const webhook = process.env.N8N_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          url: url ?? null,
          tipo: tipo ?? "reporte",
          resumen: resumen ?? null,
          fuente: "cro-audits",
        }),
      });
    } catch (err) {
      console.error("[lead] webhook n8n failed:", err);
      // no rompemos: el lead ya quedó guardado
    }
  }

  return NextResponse.json({ ok: true, duplicate });
}
