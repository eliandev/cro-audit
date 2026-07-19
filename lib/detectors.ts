import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import type {
  Issue,
  PsiResult,
  Signals,
  ImageSignals,
  SeoSignals,
  TrustSignals,
} from "./types";

/**
 * Motor de señales: del HTML real (home + PDP) sale un objeto `Signals`, y de
 * ahí + PSI salen los `Issue[]`, cada uno con su `evidence` medida. Ninguna
 * regla inventa datos: si no se detecta la señal, no se afirma (guardrail).
 */

/* ── Catálogos de detección ────────────────────────────────── */

const REVIEW_APPS: ReadonlyArray<{ id: string; re: RegExp }> = [
  { id: "Judge.me", re: /judge\.me|judgeme/i },
  { id: "Loox", re: /loox\.io|\bloox\b/i },
  { id: "Yotpo", re: /yotpo/i },
  { id: "Stamped", re: /stamped\.io/i },
  { id: "Okendo", re: /okendo/i },
  { id: "Reviews.io", re: /reviews\.io/i },
  { id: "Trustpilot", re: /trustpilot/i },
  { id: "Fera", re: /fera\.ai/i },
];

const PAYMENTS: ReadonlyArray<{ id: string; re: RegExp; local: boolean }> = [
  { id: "Shop Pay", re: /shop[\s_-]?pay|shopify-payment-button/i, local: false },
  { id: "PayPal", re: /paypal/i, local: false },
  { id: "Apple Pay", re: /apple[\s_-]?pay/i, local: false },
  { id: "Google Pay", re: /google[\s_-]?pay|gpay/i, local: false },
  { id: "Mercado Pago", re: /mercado[\s_-]?pago/i, local: true },
  { id: "Contra entrega", re: /contra[\s_-]?entrega|cash[\s_-]?on[\s_-]?delivery|pago contra entrega/i, local: true },
  { id: "Transferencia", re: /transferencia bancaria|pago por transferencia|bank transfer/i, local: true },
  { id: "Nequi", re: /\bnequi\b/i, local: true },
  { id: "Yape", re: /\byape\b/i, local: true },
  { id: "Pix", re: /\bpix\b/i, local: true },
  { id: "OXXO", re: /\boxxo\b/i, local: true },
  { id: "PSE", re: /\bpse\b/i, local: true },
];

const SOCIAL_RE =
  /(instagram\.com|facebook\.com|tiktok\.com|youtube\.com|twitter\.com|x\.com\/|wa\.me|whatsapp)/i;

/* ── Detección de señales ──────────────────────────────────── */

export function detectSignals(
  homeHtml: string,
  pdpHtml: string | null,
  homeUrl: string,
): Signals {
  const $home = cheerio.load(homeHtml);
  const $pdp = pdpHtml ? cheerio.load(pdpHtml) : null;
  const $product = $pdp ?? $home; // la PDP manda para señales de producto

  const combined = `${homeHtml}\n${pdpHtml ?? ""}`;
  const combinedLower = combined.toLowerCase();

  const isShopify =
    /cdn\.shopify\.com|myshopify\.com|window\.shopify|x-shopify|shopify\.theme|powered by shopify/i.test(
      combined,
    );

  // Reseñas
  const reviewApps = REVIEW_APPS.filter((a) => a.re.test(combined)).map(
    (a) => a.id,
  );
  const hasAggregateRating =
    /"@type"\s*:\s*"?(aggregaterating|review)"?/i.test(combined) ||
    $product('[itemprop="aggregateRating"], [data-rating], .stars, .star-rating')
      .length > 0;
  const hasReviews = reviewApps.length > 0 || hasAggregateRating;

  // Pagos
  const payments = PAYMENTS.filter((p) => p.re.test(combined));
  const paymentIds = dedupe(payments.map((p) => p.id));
  const hasLocalPay = payments.some((p) => p.local);
  const acceleratedCheckout =
    /shopify-payment-button|shop[\s_-]?pay|data-shopify="payment-button"|dynamic-checkout/i.test(
      combined,
    );

  // Imágenes (de la PDP si existe)
  const images = analyzeImages($product);

  // CTA de compra
  const hasAddToCart =
    /add[\s_-]?to[\s_-]?cart|agregar al carrito|añadir al carrito|comprar ahora|buy it now|agregar al carro/i.test(
      combinedLower,
    ) ||
    $product(
      'button[name="add"], form[action*="/cart/add"], [data-add-to-cart]',
    ).length > 0;
  const hasStickyCta = detectStickyCta($product);

  // SEO (a nivel home)
  const seo = analyzeSeo($home);

  // Confianza
  const trust = analyzeTrust($home, homeUrl, combinedLower);

  return {
    isShopify,
    hasReviews,
    reviewApps,
    payments: paymentIds,
    hasLocalPay,
    acceleratedCheckout,
    images,
    hasStickyCta,
    hasAddToCart,
    seo,
    trust,
    pdpFound: pdpHtml !== null,
  };
}

function analyzeImages($: CheerioAPI): ImageSignals {
  let count = 0;
  let webp = 0;
  let lazy = 0;
  let unsized = 0;
  let srcset = 0;

  $("img").each((_, el) => {
    count++;
    const src = ($(el).attr("src") ?? "") + " " + ($(el).attr("data-src") ?? "");
    const ss = $(el).attr("srcset") ?? $(el).attr("data-srcset") ?? "";
    if (/\.(webp|avif)/i.test(src) || /\.(webp|avif)/i.test(ss)) webp++;
    if (($(el).attr("loading") ?? "").toLowerCase() === "lazy") lazy++;
    if (ss) srcset++;
    const w = $(el).attr("width");
    const h = $(el).attr("height");
    if (!w || !h) unsized++;
  });

  return { count, webp, lazy, unsized, srcset };
}

function detectStickyCta($: CheerioAPI): boolean {
  let sticky = false;
  $('[class*="sticky"], [class*="fixed"], [class*="Sticky"]').each((_, el) => {
    if (sticky) return;
    const text = $(el).text().toLowerCase();
    const html = $(el).html()?.toLowerCase() ?? "";
    if (
      /agregar al carrito|add to cart|comprar|buy|añadir/.test(text) ||
      /name="add"|\/cart\/add|add-to-cart/.test(html)
    ) {
      sticky = true;
    }
  });
  return sticky;
}

function analyzeSeo($: CheerioAPI): SeoSignals {
  const title = ($("title").first().text() || "").trim() || null;
  const metaDesc =
    ($('meta[name="description"]').attr("content") ?? "").trim().length > 0;
  const canonical = $('link[rel="canonical"]').length > 0;
  const hreflang = $('link[rel="alternate"][hreflang]').length > 0;
  const h1 = $("h1").length;
  const structuredData = $('script[type="application/ld+json"]').length > 0;
  return { title, metaDesc, canonical, hreflang, h1, structuredData };
}

function analyzeTrust(
  $: CheerioAPI,
  homeUrl: string,
  combinedLower: string,
): TrustSignals {
  const https = homeUrl.startsWith("https://");

  let contact = false;
  let policies = false;
  $("a[href]").each((_, el) => {
    const href = ($(el).attr("href") ?? "").toLowerCase();
    const text = $(el).text().toLowerCase();
    if (/contact|contacto|ayuda|soporte|help/.test(href + text)) contact = true;
    if (
      /polic|politica|política|privacy|privacidad|terminos|términos|terms|refund|devolucion|devolución|shipping|envio|envío/.test(
        href,
      )
    ) {
      policies = true;
    }
  });
  // Respaldo por texto plano (footers con enlaces raros).
  if (!contact && /contacto|contact us|contáctanos/.test(combinedLower)) {
    contact = true;
  }

  const socials = SOCIAL_RE.test(combinedLower);

  return { https, contact, policies, socials };
}

/* ── Derivación de issues (reglas deterministas) ───────────── */

/**
 * De las señales + PSI salen los issues, cada uno con su evidencia real.
 * Todo el "juicio" (severidad, impacto, esfuerzo, uplift) vive acá, no en la IA.
 */
export function deriveIssues(signals: Signals, psi: PsiResult | null): Issue[] {
  const issues: Issue[] = [];
  const s = signals;

  /* Velocidad */
  const lcp = psi?.lcp ?? null;
  const perf = psi?.performance ?? null;
  if (lcp !== null || perf !== null) {
    const slow = (lcp !== null && lcp > 2.5) || (perf !== null && perf < 70);
    if (slow) {
      const critical = (lcp !== null && lcp > 4) || (perf !== null && perf < 50);
      issues.push({
        id: "slow-loading",
        category: "speed",
        severity: critical ? "critical" : "warn",
        impact: "high",
        effort: "mid",
        uplift: critical ? 14 : 9,
        evidence: buildEvidence([
          lcp !== null ? `LCP ${lcp}s` : null,
          perf !== null ? `performance ${perf}/100` : null,
          "PageSpeed mobile",
        ]),
      });
    }
  }

  /* Imágenes pesadas / formatos modernos */
  const noModern =
    psi?.audits.modernImages === false ||
    (psi === null && s.images.count > 4 && s.images.webp === 0);
  if (noModern) {
    issues.push({
      id: "heavy-images",
      category: "speed",
      severity: "warn",
      impact: "high",
      effort: "low",
      uplift: 8,
      evidence:
        psi?.audits.modernImages === false
          ? "Imágenes sin formatos modernos (WebP/AVIF) detectadas por PageSpeed"
          : `${s.images.count} imágenes en la PDP, 0 en WebP/AVIF`,
    });
  }

  /* Layout shift / imágenes sin dimensiones */
  const cls = psi?.cls ?? null;
  const shifty =
    (cls !== null && cls > 0.1) ||
    psi?.audits.unsizedImages === true ||
    (psi === null && s.images.unsized > Math.max(2, s.images.count * 0.5));
  if (shifty) {
    issues.push({
      id: "layout-shift",
      category: "mobile",
      severity: cls !== null && cls > 0.25 ? "warn" : "good",
      impact: "mid",
      effort: "low",
      uplift: 4,
      evidence: buildEvidence([
        cls !== null ? `CLS ${cls}` : null,
        s.images.unsized > 0 ? `${s.images.unsized} imágenes sin width/height` : null,
      ]),
    });
  }

  /* Checkout acelerado (solo tiene sentido en Shopify) */
  if (s.isShopify && !s.acceleratedCheckout) {
    issues.push({
      id: "no-accelerated-checkout",
      category: "checkout",
      severity: "warn",
      impact: "high",
      effort: "low",
      uplift: 9,
      evidence: "Shop Pay / botón de checkout acelerado no detectado",
    });
  }

  /* Pagos locales */
  if (!s.hasLocalPay) {
    issues.push({
      id: "no-local-payments",
      category: "checkout",
      severity: "warn",
      impact: "high",
      effort: "low",
      uplift: 9,
      evidence:
        s.payments.length > 0
          ? `Métodos detectados: ${s.payments.join(", ")}; ninguno local`
          : "0 métodos de pago locales detectados (contra entrega / transferencia)",
    });
  }

  /* Reseñas / prueba social */
  if (!s.hasReviews) {
    issues.push({
      id: "no-reviews",
      category: "pdp",
      severity: "warn",
      impact: "mid",
      effort: "low",
      uplift: 7,
      evidence: "0 apps de reseñas ni AggregateRating detectados en la PDP",
    });
  }

  /* CTA sticky en mobile (solo si tenemos PDP para juzgar) */
  if (s.pdpFound && s.hasAddToCart && !s.hasStickyCta) {
    issues.push({
      id: "weak-cta",
      category: "pdp",
      severity: "warn",
      impact: "mid",
      effort: "mid",
      uplift: 6,
      evidence: "Botón de compra presente pero no fijo (sticky) en mobile",
    });
  }

  /* Confianza */
  if (!s.trust.contact || !s.trust.policies) {
    issues.push({
      id: "no-trust-signals",
      category: "trust",
      severity: !s.trust.contact && !s.trust.policies ? "warn" : "good",
      impact: "mid",
      effort: "low",
      uplift: 4,
      evidence: `contacto: ${yn(s.trust.contact)} · políticas: ${yn(
        s.trust.policies,
      )} · redes: ${yn(s.trust.socials)}`,
    });
  }

  /* SEO on-page */
  const seoGaps =
    !s.seo.canonical || !s.seo.metaDesc || s.seo.h1 !== 1;
  if (seoGaps) {
    issues.push({
      id: "seo-basics",
      category: "seo",
      severity: "good",
      impact: "low",
      effort: "low",
      uplift: 3,
      evidence: `canonical: ${yn(s.seo.canonical)} · meta description: ${yn(
        s.seo.metaDesc,
      )} · H1: ${s.seo.h1}`,
    });
  }

  /* Usabilidad mobile (viewport / tap targets) */
  if (psi && (psi.audits.viewport === false || psi.audits.tapTargets === false)) {
    issues.push({
      id: "mobile-usability",
      category: "mobile",
      severity: "warn",
      impact: "mid",
      effort: "low",
      uplift: 5,
      evidence: `viewport: ${yn(psi.audits.viewport)} · tap targets: ${yn(
        psi.audits.tapTargets,
      )} (PageSpeed)`,
    });
  }

  return issues;
}

/* ── Helpers ───────────────────────────────────────────────── */

function dedupe(arr: string[]): string[] {
  return Array.from(new Set(arr));
}

function yn(v: boolean | null): string {
  if (v === null) return "n/d";
  return v ? "sí" : "no";
}

function buildEvidence(parts: Array<string | null>): string {
  return parts.filter((p): p is string => Boolean(p)).join(" · ");
}
