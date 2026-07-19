import type { PsiResult } from "./types";

/**
 * Cliente de PageSpeed Insights (Lighthouse) — mobile.
 *
 * Devuelve métricas de laboratorio reales (LCP, CLS, TBT, Speed Index) y los
 * scores de performance/SEO. Si algo falla (timeout, cuota, sitio caído),
 * devuelve `null` para que el orquestador degrade con gracia y marque la
 * velocidad como "no disponible" — nunca rompe el diagnóstico (PRD §19).
 */

const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const TIMEOUT_MS = 25_000;

/** Subconjunto tipado de la respuesta de PSI que consumimos. */
interface LighthouseAudit {
  score: number | null;
  numericValue?: number;
}
interface PsiApiResponse {
  error?: { message?: string };
  lighthouseResult?: {
    categories?: {
      performance?: { score: number | null };
      seo?: { score: number | null };
    };
    audits?: Record<string, LighthouseAudit | undefined>;
  };
}

function pct(score: number | null | undefined): number | null {
  if (typeof score !== "number") return null;
  return Math.round(score * 100);
}

/** numericValue del audit, o null. */
function numeric(
  audits: Record<string, LighthouseAudit | undefined> | undefined,
  id: string,
): number | null {
  const v = audits?.[id]?.numericValue;
  return typeof v === "number" ? v : null;
}

/** true si el audit pasa (score === 1); false si no; null si no aplica. */
function passed(
  audits: Record<string, LighthouseAudit | undefined> | undefined,
  id: string,
): boolean | null {
  const s = audits?.[id]?.score;
  if (typeof s !== "number") return null;
  return s >= 0.9;
}

export async function getPageSpeed(url: string): Promise<PsiResult | null> {
  const params = new URLSearchParams({ url, strategy: "mobile" });
  params.append("category", "performance");
  params.append("category", "seo");
  const key = process.env.PAGESPEED_API_KEY;
  if (key) params.append("key", key);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as PsiApiResponse;
    if (data.error || !data.lighthouseResult) return null;

    const lh = data.lighthouseResult;
    const audits = lh.audits;

    const lcpMs = numeric(audits, "largest-contentful-paint");
    const siMs = numeric(audits, "speed-index");

    return {
      performance: pct(lh.categories?.performance?.score),
      seo: pct(lh.categories?.seo?.score),
      lcp: lcpMs === null ? null : round(lcpMs / 1000, 2),
      cls: numeric(audits, "cumulative-layout-shift"),
      tbt: numeric(audits, "total-blocking-time"),
      speedIndex: siMs === null ? null : round(siMs / 1000, 2),
      audits: {
        // 'modern-image-formats' pasa (score alto) cuando ya se usan webp/avif.
        modernImages: passed(audits, "modern-image-formats"),
        // 'unsized-images' pasa cuando NO hay imágenes sin dimensiones;
        // invertimos para exponer "hay imágenes sin width/height".
        unsizedImages: invert(passed(audits, "unsized-images")),
        viewport: passed(audits, "viewport"),
        tapTargets: passed(audits, "tap-targets"),
      },
    };
  } catch {
    // AbortError, red caída, JSON inválido, etc. → degradar.
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function round(n: number, decimals: number): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

function invert(b: boolean | null): boolean | null {
  return b === null ? null : !b;
}
