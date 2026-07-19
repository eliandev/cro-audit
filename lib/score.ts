import type {
  Category,
  CategoryKey,
  Issue,
  PsiResult,
  Signals,
  Verdict,
} from "./types";
import { CATEGORY_LABELS } from "./i18n";

/**
 * Scoring determinista (PRD §9). Los números salen SIEMPRE del código a partir
 * de señales + PSI; son estables para la misma tienda y la IA no los altera.
 *
 * Cada sub-score degrada con gracia si PSI no está disponible (usa señales del
 * scraping). Como cierre de consistencia, una categoría con un issue crítico no
 * puede quedar "sana": se topea para que la barra y los findings cuenten lo mismo.
 */

const WEIGHTS: Record<CategoryKey, number> = {
  speed: 0.25,
  checkout: 0.2,
  pdp: 0.2,
  trust: 0.15,
  mobile: 0.1,
  seo: 0.1,
};

export interface ScoreResult {
  healthScore: number;
  verdict: Verdict;
  categories: Category[];
}

export function computeScores(
  signals: Signals,
  psi: PsiResult | null,
  issues: Issue[],
): ScoreResult {
  const raw: Record<CategoryKey, number> = {
    speed: scoreSpeed(signals, psi),
    checkout: scoreCheckout(signals),
    pdp: scorePdp(signals),
    trust: scoreTrust(signals),
    mobile: scoreMobile(signals, psi),
    seo: scoreSeo(signals, psi),
  };

  // Cierre de consistencia: topear categorías con issues abiertos.
  const capped = applyIssueCaps(raw, issues);

  const categories: Category[] = (
    Object.keys(WEIGHTS) as CategoryKey[]
  ).map((key) => ({
    key,
    label: CATEGORY_LABELS[key],
    score: capped[key],
  }));

  const healthScore = clamp(
    Math.round(
      (Object.keys(WEIGHTS) as CategoryKey[]).reduce(
        (sum, key) => sum + capped[key] * WEIGHTS[key],
        0,
      ),
    ),
  );

  const verdict: Verdict =
    healthScore < 60 ? "critical" : healthScore < 75 ? "recovering" : "healthy";

  return { healthScore, verdict, categories };
}

/* ── Sub-scores por área ───────────────────────────────────── */

function scoreSpeed(s: Signals, psi: PsiResult | null): number {
  if (psi?.performance !== null && psi?.performance !== undefined) {
    let v = psi.performance;
    if (psi.lcp !== null) {
      if (psi.lcp > 4) v -= 15;
      else if (psi.lcp > 2.5) v -= 8;
    }
    if (psi.audits.modernImages === false) v -= 6;
    return clamp(v);
  }
  // Fallback sin PSI: estimación por señales de imágenes.
  let v = 72;
  if (s.images.count > 4 && s.images.webp === 0) v -= 22;
  if (s.images.unsized > s.images.count * 0.5) v -= 10;
  if (s.images.lazy === 0 && s.images.count > 6) v -= 6;
  return clamp(v);
}

function scoreSeo(s: Signals, psi: PsiResult | null): number {
  if (psi?.seo !== null && psi?.seo !== undefined) {
    let v = psi.seo;
    if (!s.seo.canonical) v -= 8;
    if (!s.seo.metaDesc) v -= 8;
    if (s.seo.h1 !== 1) v -= 4;
    return clamp(v);
  }
  let v = 82;
  if (!s.seo.canonical) v -= 15;
  if (!s.seo.metaDesc) v -= 15;
  if (s.seo.h1 !== 1) v -= 10;
  if (!s.seo.structuredData) v -= 5;
  return clamp(v);
}

function scoreMobile(s: Signals, psi: PsiResult | null): number {
  if (psi?.performance !== null && psi?.performance !== undefined) {
    let v = psi.performance;
    if (psi.audits.viewport === false) v -= 20;
    if (psi.audits.tapTargets === false) v -= 15;
    return clamp(v);
  }
  let v = 66;
  if (s.images.unsized > s.images.count * 0.5) v -= 8;
  if (!s.hasStickyCta && s.pdpFound) v -= 6;
  return clamp(v);
}

function scoreTrust(s: Signals): number {
  let v = 60;
  v += s.hasReviews ? 15 : -15;
  v += s.trust.https ? 8 : -25;
  v += s.trust.contact ? 7 : -8;
  v += s.trust.policies ? 7 : -8;
  v += s.trust.socials ? 5 : -3;
  return clamp(v);
}

function scoreCheckout(s: Signals): number {
  let v = 20; // el checkout de Shopify ya existe de base
  v += Math.min(s.payments.length, 4) * 10; // 0–40
  v += s.acceleratedCheckout ? 20 : 0;
  v += s.hasLocalPay ? 20 : 0;
  return clamp(v);
}

function scorePdp(s: Signals): number {
  let v = 45;
  v += s.hasReviews ? 22 : -5;
  v += s.images.webp > 0 || s.images.srcset > 0 ? 13 : 0;
  v += s.hasAddToCart ? 10 : -10;
  v += s.hasStickyCta ? 10 : 0;
  if (!s.pdpFound) v -= 5; // menos confianza sin PDP
  return clamp(v);
}

/* ── Cierre de consistencia ────────────────────────────────── */

function applyIssueCaps(
  raw: Record<CategoryKey, number>,
  issues: Issue[],
): Record<CategoryKey, number> {
  const out = { ...raw };
  for (const issue of issues) {
    if (issue.severity === "critical") {
      out[issue.category] = Math.min(out[issue.category], 55);
    } else if (issue.severity === "warn") {
      out[issue.category] = Math.min(out[issue.category], 72);
    }
  }
  return out;
}

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}
