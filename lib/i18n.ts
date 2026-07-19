import type { Lang } from "./types";

/**
 * Diccionario ES/EN de la UI (chrome estático). Portado del prototipo y
 * ampliado con las claves de los estados nuevos (loading, errores, captura de
 * lead). Los textos dinámicos (findings, labels de categoría) llegan ya
 * bilingües desde el servidor.
 */
export type UiKey =
  | "nav_cta"
  | "hero_kicker"
  | "hero_title"
  | "hero_sub"
  | "hero_btn"
  | "hero_btn_loading"
  | "trust1"
  | "trust2"
  | "trust3"
  | "scan_analyzing"
  | "scan_title"
  | "res_diag_for"
  | "res_title"
  | "res_plan_btn"
  | "cats_title"
  | "fixes_title"
  | "fixes_sub"
  | "fixes_empty"
  | "res_cta_audit"
  | "res_cta_plan"
  | "back"
  | "d_problem"
  | "d_why"
  | "d_fix"
  | "d_before"
  | "d_after"
  | "d_uplift"
  | "d_evidence"
  | "plan_title"
  | "plan_sub"
  | "plan_of"
  | "plan_completed"
  | "plan_cta_title"
  | "plan_cta_sub"
  | "plan_cta_btn"
  | "footnote"
  | "modal_title"
  | "modal_sub"
  | "modal_btn"
  | "share_btn"
  | "share_title"
  | "share_sub"
  | "share_copy"
  | "share_copied"
  | "shared_banner"
  | "impact"
  | "effort"
  | "high"
  | "mid"
  | "low"
  | "verdict_low"
  | "verdict_mid"
  | "verdict_high"
  | "scanning"
  | "ok"
  | "lead_title"
  | "lead_sub"
  | "lead_email_label"
  | "lead_placeholder"
  | "lead_consent"
  | "lead_send"
  | "lead_sending"
  | "lead_error"
  | "lead_invalid_email"
  | "err_invalid_url"
  | "err_unreachable"
  | "err_generic"
  | "err_retry"
  | "not_shopify"
  | "psi_unavailable"
  | "pdp_missing";

export const I18N: Record<Lang, Record<UiKey, string>> = {
  es: {
    nav_cta: "Nuevo diagnóstico",
    hero_kicker: "◍ Diagnóstico de conversión con IA",
    hero_title: "¿Por qué tu tienda Shopify no convierte?",
    hero_sub:
      "Pegá la URL de tu tienda y en segundos te decimos exactamente qué frena tus ventas — y cómo arreglarlo, ordenado por impacto.",
    hero_btn: "Diagnosticar",
    hero_btn_loading: "Diagnosticando…",
    trust1: "Sin instalar nada",
    trust2: "Resultados en segundos",
    trust3: "Basado en +40 auditorías reales",
    scan_analyzing: "Analizando",
    scan_title: "Auditando tu tienda…",
    res_diag_for: "Diagnóstico para",
    res_title: "Reporte de salud de conversión",
    res_plan_btn: "Ver plan de acción →",
    cats_title: "Salud por área",
    fixes_title: "Fugas de conversión detectadas",
    fixes_sub:
      "Ordenadas por impacto. Tocá una para ver el diagnóstico completo y cómo arreglarla.",
    fixes_empty:
      "No detectamos fugas mayores con las señales medidas. ¡Buen trabajo!",
    res_cta_audit: "Agendar auditoría completa",
    res_cta_plan: "Ver plan de acción",
    back: "Volver al reporte",
    d_problem: "El problema",
    d_why: "Por qué te cuesta ventas",
    d_fix: "La solución",
    d_before: "Antes",
    d_after: "Después",
    d_uplift: "de mejora estimada en conversión al aplicar este fix",
    d_evidence: "Señal medida",
    plan_title: "Tu plan de acción",
    plan_sub:
      "Marcá cada fix a medida que lo aplicás. Estimamos la mejora total al completarlos.",
    plan_of: "de",
    plan_completed: "completados",
    plan_cta_title: "¿Querés que lo apliquemos por vos?",
    plan_cta_sub:
      "Agendá una auditoría completa y te dejamos la tienda optimizada.",
    plan_cta_btn: "Agendar auditoría completa",
    footnote: "CRO Audits · diagnóstico con datos reales · by LourDevs",
    modal_title: "¡Listo!",
    modal_sub:
      "Recibimos tu solicitud. Te enviamos el reporte y te contactamos para agendar tu auditoría completa.",
    modal_btn: "Entendido",
    share_btn: "Compartir",
    share_title: "Compartí este diagnóstico",
    share_sub:
      "Envialo antes de tu reunión: en vez de imaginar tu idea, la van a tocar.",
    share_copy: "Copiar link",
    share_copied: "¡Copiado! ✓",
    shared_banner:
      "Alguien compartió este diagnóstico con vos — recorrelo y reaccioná.",
    impact: "Impacto",
    effort: "Esfuerzo",
    high: "Alto",
    mid: "Medio",
    low: "Bajo",
    verdict_low: "Necesita cuidados intensivos",
    verdict_mid: "Sala de recuperación",
    verdict_high: "En buena forma",
    scanning: "revisando…",
    ok: "ok",
    lead_title: "Recibí tu reporte completo",
    lead_sub:
      "Te lo enviamos por correo con el plan de acción. Sin spam, solo tu diagnóstico.",
    lead_email_label: "Tu email",
    lead_placeholder: "vos@tutienda.com",
    lead_consent:
      "Quiero recibir el reporte y tips de conversión. Puedo desuscribirme cuando quiera.",
    lead_send: "Enviarme el reporte",
    lead_sending: "Enviando…",
    lead_error: "No pudimos guardar tu email. Probá de nuevo.",
    lead_invalid_email: "Ingresá un email válido.",
    err_invalid_url:
      "Esa URL no parece válida. Probá con algo como tutienda.com",
    err_unreachable:
      "No pudimos acceder a ese sitio. ¿Está online y es público?",
    err_generic: "Algo salió mal al diagnosticar. Probá de nuevo en un momento.",
    err_retry: "Reintentar",
    not_shopify:
      "Este sitio no parece ser Shopify. Analizamos lo que pudimos igual.",
    psi_unavailable:
      "La medición de velocidad (PageSpeed) no estuvo disponible; el resto del diagnóstico es válido.",
    pdp_missing:
      "No encontramos una página de producto para analizar; revisamos solo el home.",
  },
  en: {
    nav_cta: "New diagnosis",
    hero_kicker: "◍ AI conversion diagnosis",
    hero_title: "Why isn't your Shopify store converting?",
    hero_sub:
      "Paste your store URL and in seconds we tell you exactly what's blocking sales — and how to fix it, sorted by impact.",
    hero_btn: "Diagnose",
    hero_btn_loading: "Diagnosing…",
    trust1: "No install needed",
    trust2: "Results in seconds",
    trust3: "Based on 40+ real audits",
    scan_analyzing: "Analyzing",
    scan_title: "Auditing your store…",
    res_diag_for: "Diagnosis for",
    res_title: "Conversion health report",
    res_plan_btn: "See action plan →",
    cats_title: "Health by area",
    fixes_title: "Conversion leaks detected",
    fixes_sub:
      "Sorted by impact. Tap one to see the full diagnosis and how to fix it.",
    fixes_empty:
      "We didn't detect major leaks with the measured signals. Nice work!",
    res_cta_audit: "Book a full audit",
    res_cta_plan: "See action plan",
    back: "Back to report",
    d_problem: "The problem",
    d_why: "Why it costs you sales",
    d_fix: "The fix",
    d_before: "Before",
    d_after: "After",
    d_uplift: "estimated conversion uplift from this fix",
    d_evidence: "Measured signal",
    plan_title: "Your action plan",
    plan_sub:
      "Check off each fix as you apply it. We estimate the total uplift when complete.",
    plan_of: "of",
    plan_completed: "completed",
    plan_cta_title: "Want us to do it for you?",
    plan_cta_sub:
      "Book a full audit and we'll hand back your store optimized.",
    plan_cta_btn: "Book a full audit",
    footnote: "CRO Audits · diagnosis with real data · by LourDevs",
    modal_title: "Done!",
    modal_sub:
      "We got your request. We've sent the report and we'll reach out to schedule your full audit.",
    modal_btn: "Got it",
    share_btn: "Share",
    share_title: "Share this diagnosis",
    share_sub:
      "Send it before your meeting: instead of imagining your idea, they'll touch it.",
    share_copy: "Copy link",
    share_copied: "Copied! ✓",
    shared_banner:
      "Someone shared this diagnosis with you — walk through it and react.",
    impact: "Impact",
    effort: "Effort",
    high: "High",
    mid: "Medium",
    low: "Low",
    verdict_low: "Needs intensive care",
    verdict_mid: "Recovery room",
    verdict_high: "In good shape",
    scanning: "scanning…",
    ok: "ok",
    lead_title: "Get your full report",
    lead_sub:
      "We'll email it to you with the action plan. No spam, just your diagnosis.",
    lead_email_label: "Your email",
    lead_placeholder: "you@yourstore.com",
    lead_consent:
      "I want to receive the report and conversion tips. I can unsubscribe anytime.",
    lead_send: "Send me the report",
    lead_sending: "Sending…",
    lead_error: "We couldn't save your email. Please try again.",
    lead_invalid_email: "Enter a valid email.",
    err_invalid_url: "That URL doesn't look valid. Try something like yourstore.com",
    err_unreachable:
      "We couldn't reach that site. Is it online and public?",
    err_generic: "Something went wrong while diagnosing. Try again in a moment.",
    err_retry: "Retry",
    not_shopify:
      "This site doesn't look like Shopify. We analyzed what we could anyway.",
    psi_unavailable:
      "Speed measurement (PageSpeed) was unavailable; the rest of the diagnosis is valid.",
    pdp_missing:
      "We couldn't find a product page to analyze; we reviewed the home only.",
  },
};

/** Devuelve un traductor `t(key)` para el idioma dado. */
export function makeT(lang: Lang) {
  return (key: UiKey): string => I18N[lang][key] ?? key;
}

/** Etiquetas bilingües de las categorías (fuente única de verdad). */
export const CATEGORY_LABELS: Record<
  import("./types").CategoryKey,
  { es: string; en: string }
> = {
  speed: { es: "Velocidad", en: "Speed" },
  checkout: { es: "Checkout", en: "Checkout" },
  mobile: { es: "Mobile", en: "Mobile" },
  trust: { es: "Confianza", en: "Trust" },
  pdp: { es: "Página de producto", en: "Product page" },
  seo: { es: "SEO", en: "SEO" },
};
