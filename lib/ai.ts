import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Finding, FindingCopy, Issue, Signals } from "./types";
import { FINDINGS_BASE } from "./findings-base";

/**
 * Redacción de findings con IA (rol acotado, PRD §10).
 *
 * La IA SOLO escribe el texto bilingüe a partir de la evidencia provista; nunca
 * produce métricas ni toca severidad/impacto/esfuerzo/uplift/evidence (los fija
 * el código). Si no hay API key o el JSON es inválido, caemos a los textos base
 * por `id` — nunca rompemos el diagnóstico.
 */

const DEFAULT_MODEL = "claude-haiku-4-5-20251001";
const AI_TIMEOUT_MS = 20_000;

const Bilingual = z.object({ es: z.string().min(1), en: z.string().min(1) });
const AiFindingSchema = z.object({
  id: z.string(),
  title: Bilingual,
  summary: Bilingual,
  problem: Bilingual,
  why: Bilingual,
  fix: Bilingual,
  before: Bilingual,
  after: Bilingual,
});
const AiOutputSchema = z.object({ findings: z.array(AiFindingSchema) });

const SYSTEM_PROMPT = `You are a senior conversion-rate-optimization (CRO) copywriter for Shopify stores, writing for merchants in Latin America.

You receive a JSON list of DETECTED issues. Each has: id, category, severity, and a measured "evidence" string. You also get light store "context".

Your ONLY job: write clear, professional, actionable copy for EACH issue, in BOTH Spanish (es — neutral Latin American, use "vos"/"tu" naturally, no regionalisms) and English (en).

HARD RULES (violating these breaks the product):
- NEVER invent metrics, numbers, percentages, prices or facts. Use ONLY what "evidence" states. If evidence contains a number (e.g. "LCP 4.6s"), you may cite it; otherwise stay qualitative.
- NEVER contradict the evidence, the category or the severity.
- Do not mention that an AI wrote this. No emojis. No markdown.
- Keep problem/why/fix to 1–2 concrete sentences each. title ≤ 7 words. summary ≤ 12 words. before/after ≤ 10 words each, as contrasting phrases.
- Output STRICT JSON only (no prose, no code fences) with shape:
{"findings":[{"id","title":{"es","en"},"summary":{...},"problem":{...},"why":{...},"fix":{...},"before":{...},"after":{...}}]}
- One object per input issue, preserving the same "id". Same order.`;

export async function writeFindings(
  issues: Issue[],
  signals: Signals,
): Promise<Finding[]> {
  if (issues.length === 0) return [];

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fallbackFindings(issues);

  try {
    const client = new Anthropic({ apiKey });
    const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;

    const userPayload = {
      issues: issues.map((i) => ({
        id: i.id,
        category: i.category,
        severity: i.severity,
        evidence: i.evidence,
      })),
      context: {
        isShopify: signals.isShopify,
        reviewApps: signals.reviewApps,
        payments: signals.payments,
        hasLocalPay: signals.hasLocalPay,
        acceleratedCheckout: signals.acceleratedCheckout,
        pdpFound: signals.pdpFound,
      },
    };

    const msg = await client.messages.create(
      {
        model,
        max_tokens: 2400,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: JSON.stringify(userPayload) }],
      },
      { timeout: AI_TIMEOUT_MS },
    );

    const text = msg.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");

    const json = extractJson(text);
    if (!json) return fallbackFindings(issues);

    const parsed = AiOutputSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return fallbackFindings(issues);

    const byId = new Map<string, FindingCopy>();
    for (const f of parsed.data.findings) {
      const { id, ...copy } = f;
      byId.set(id, copy);
    }

    // La IA aporta el texto; el resto del finding viene del Issue.
    return issues.map((issue) =>
      mergeCopy(issue, byId.get(issue.id) ?? baseCopy(issue.id)),
    );
  } catch {
    // Error de red, timeout, JSON roto, etc. → fallback silencioso.
    return fallbackFindings(issues);
  }
}

/* ── Fallback ──────────────────────────────────────────────── */

function fallbackFindings(issues: Issue[]): Finding[] {
  return issues.map((issue) => mergeCopy(issue, baseCopy(issue.id)));
}

function baseCopy(id: string): FindingCopy {
  return FINDINGS_BASE[id] ?? GENERIC_COPY;
}

function mergeCopy(issue: Issue, copy: FindingCopy): Finding {
  return { ...issue, ...copy };
}

/** Copy neutro si aparece un id sin texto base (no debería ocurrir). */
const GENERIC_COPY: FindingCopy = {
  title: { es: "Oportunidad de mejora detectada", en: "Improvement opportunity detected" },
  summary: { es: "Encontramos una señal a optimizar.", en: "We found a signal worth optimizing." },
  problem: {
    es: "Detectamos una señal que puede estar frenando tu conversión.",
    en: "We detected a signal that may be holding back your conversion.",
  },
  why: {
    es: "Resolverla suele mejorar la experiencia y las ventas.",
    en: "Fixing it usually improves experience and sales.",
  },
  fix: {
    es: "Revisá la evidencia y aplicá la mejora correspondiente.",
    en: "Review the evidence and apply the corresponding fix.",
  },
  before: { es: "Estado actual sin optimizar.", en: "Current, unoptimized state." },
  after: { es: "Señal corregida y optimizada.", en: "Signal fixed and optimized." },
};

/* ── Helpers ───────────────────────────────────────────────── */

function extractJson(text: string): string | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced?.[1] ?? text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  return body.slice(start, end + 1);
}
