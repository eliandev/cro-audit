/**
 * Tipos compartidos de CRO Audits.
 *
 * Contrato central: el CÓDIGO fija números, severidad y evidencia; la IA solo
 * redacta el texto bilingüe de cada finding (ver PRD §9–§10). Nunca inventamos
 * métricas: cada Issue nace de una señal medida y arrastra su `evidence`.
 */

export type Lang = "es" | "en";

/** Texto bilingüe: todo lo de cara al usuario existe en ES y EN. */
export interface Bilingual {
  es: string;
  en: string;
}

export type Severity = "critical" | "warn" | "good";
export type Level = "high" | "mid" | "low";
export type CategoryKey =
  | "speed"
  | "checkout"
  | "mobile"
  | "trust"
  | "pdp"
  | "seo";
export type Verdict = "critical" | "recovering" | "healthy";

/* ── Medición: PageSpeed Insights ──────────────────────────── */

export interface PsiAudits {
  /** usa formatos modernos (webp/avif) */
  modernImages: boolean | null;
  /** hay imágenes sin width/height (provoca CLS) */
  unsizedImages: boolean | null;
  /** viewport meta correcto */
  viewport: boolean | null;
  /** tap targets suficientemente grandes en mobile */
  tapTargets: boolean | null;
}

export interface PsiResult {
  performance: number | null; // 0–100
  seo: number | null; // 0–100
  lcp: number | null; // segundos
  cls: number | null; // score sin unidad
  tbt: number | null; // ms
  speedIndex: number | null; // segundos
  audits: PsiAudits;
}

/* ── Señales del HTML (scraping) ───────────────────────────── */

export interface ImageSignals {
  count: number;
  webp: number;
  lazy: number;
  unsized: number;
  srcset: number;
}

export interface SeoSignals {
  title: string | null;
  metaDesc: boolean;
  canonical: boolean;
  hreflang: boolean;
  h1: number;
  structuredData: boolean;
}

export interface TrustSignals {
  https: boolean;
  contact: boolean;
  policies: boolean;
  socials: boolean;
}

export interface Signals {
  isShopify: boolean;
  hasReviews: boolean;
  reviewApps: string[];
  payments: string[];
  hasLocalPay: boolean;
  acceleratedCheckout: boolean;
  images: ImageSignals;
  hasStickyCta: boolean;
  hasAddToCart: boolean;
  seo: SeoSignals;
  trust: TrustSignals;
  pdpFound: boolean;
}

/* ── Issues y findings ─────────────────────────────────────── */

/** Lo que dispara una regla determinista. La IA NO toca estos campos. */
export interface Issue {
  id: string;
  category: CategoryKey;
  severity: Severity;
  impact: Level;
  effort: Level;
  uplift: number; // % de mejora estimada
  /** dato real que sostiene el hallazgo, p. ej. "LCP 4.6s (PageSpeed)" */
  evidence: string;
}

/** El texto bilingüe redactado (por IA o por el fallback base). */
export interface FindingCopy {
  title: Bilingual;
  summary: Bilingual;
  problem: Bilingual;
  why: Bilingual;
  fix: Bilingual;
  before: Bilingual;
  after: Bilingual;
}

/** Issue + copy = finding completo que consume la UI. */
export type Finding = Issue & FindingCopy;

/* ── Diagnóstico (respuesta de /api/diagnose) ──────────────── */

export interface Category {
  key: CategoryKey;
  label: Bilingual;
  score: number; // 0–100
}

export interface Diagnosis {
  target: string; // host sin esquema, p. ej. "tutienda.com"
  url: string; // URL normalizada con esquema
  isShopify: boolean;
  warning?: string;
  healthScore: number; // 0–100
  verdict: Verdict;
  categories: Category[];
  findings: Finding[];
  measuredAt: string; // ISO
  evidence: string[]; // resumen de todas las evidencias
  psiAvailable: boolean;
  pdpFound: boolean;
}

/* ── Errores tipados de la API ─────────────────────────────── */

export type DiagnoseError =
  | "invalid_url"
  | "unreachable"
  | "rate_limited"
  | "internal";

export interface ApiErrorBody {
  error: DiagnoseError | "not_shopify";
  warning?: string;
}
