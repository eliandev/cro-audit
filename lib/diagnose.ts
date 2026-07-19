import type { Diagnosis, Issue, Severity } from "./types";
import { getPageSpeed } from "./pagespeed";
import { scrapeStore, normalizeUrl, displayTarget } from "./scrape";
import { detectSignals, deriveIssues } from "./detectors";
import { computeScores } from "./score";
import { writeFindings } from "./ai";
import { getCachedDiagnosis, setCachedDiagnosis } from "./cache";

/**
 * Orquestación pura del diagnóstico (sin HTTP). La reutilizan tanto
 * `/api/diagnose` como la página del link compartible `/report`.
 *
 * Flujo (PRD §7): normalizar → caché → PSI ∥ scrape → señales → issues →
 * scores → findings (IA) → componer Diagnosis → cachear.
 */

export type DiagnoseResult =
  | { ok: true; diagnosis: Diagnosis; cached: boolean }
  | { ok: false; error: "invalid_url" | "unreachable" | "internal" };

const SEVERITY_RANK: Record<Severity, number> = {
  critical: 0,
  warn: 1,
  good: 2,
};

/** Ordena por severidad y, dentro de cada nivel, por uplift descendente. */
function sortIssues(issues: Issue[]): Issue[] {
  return [...issues].sort((a, b) => {
    const bySeverity = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (bySeverity !== 0) return bySeverity;
    return b.uplift - a.uplift;
  });
}

export async function runDiagnosis(inputUrl: string): Promise<DiagnoseResult> {
  const url = normalizeUrl(inputUrl);
  if (!url) return { ok: false, error: "invalid_url" };

  const cached = await getCachedDiagnosis(url);
  if (cached) return { ok: true, diagnosis: cached, cached: true };

  try {
    const [psi, scrape] = await Promise.all([
      getPageSpeed(url),
      scrapeStore(url),
    ]);

    if (!scrape.reachable || !scrape.home) {
      return { ok: false, error: "unreachable" };
    }

    const signals = detectSignals(
      scrape.home.html,
      scrape.pdp?.html ?? null,
      scrape.home.url,
    );
    const issues = sortIssues(deriveIssues(signals, psi));
    const { healthScore, verdict, categories } = computeScores(
      signals,
      psi,
      issues,
    );
    const findings = await writeFindings(issues, signals);

    const diagnosis: Diagnosis = {
      target: displayTarget(scrape.home.url),
      url,
      isShopify: signals.isShopify,
      warning: signals.isShopify ? undefined : "not_shopify",
      healthScore,
      verdict,
      categories,
      findings,
      measuredAt: new Date().toISOString(),
      evidence: findings.map((f) => `${f.id}: ${f.evidence}`),
      psiAvailable: psi !== null,
      pdpFound: signals.pdpFound,
    };

    await setCachedDiagnosis(url, diagnosis);
    return { ok: true, diagnosis, cached: false };
  } catch {
    return { ok: false, error: "internal" };
  }
}
