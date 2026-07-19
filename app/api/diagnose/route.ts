import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { runDiagnosis } from "@/lib/diagnose";
import { rateLimit, clientIp } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const BodySchema = z.object({ url: z.string().min(1).max(2000) });

// 8 diagnósticos por IP por minuto: generoso para uso real, corta abuso.
const RATE_LIMIT = 8;
const RATE_WINDOW_MS = 60_000;

export async function POST(req: NextRequest): Promise<NextResponse> {
  const ip = clientIp(req.headers);
  const rl = rateLimit(`diagnose:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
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
    return NextResponse.json({ error: "invalid_url" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_url" }, { status: 400 });
  }

  const result = await runDiagnosis(parsed.data.url);
  if (!result.ok) {
    const status =
      result.error === "invalid_url"
        ? 400
        : result.error === "unreachable"
          ? 502
          : 500;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result.diagnosis, {
    status: 200,
    headers: { "cache-control": "no-store" },
  });
}
