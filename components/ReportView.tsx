import type { Diagnosis, Lang, Verdict } from "@/lib/types";
import type { UiKey } from "@/lib/i18n";
import { Gauge } from "./Gauge";
import { ArrowRight } from "./icons";

const VERDICT_KEY: Record<Verdict, UiKey> = {
  critical: "verdict_low",
  recovering: "verdict_mid",
  healthy: "verdict_high",
};
const VERDICT_COLOR: Record<Verdict, string> = {
  critical: "var(--critical)",
  recovering: "var(--warn)",
  healthy: "var(--good)",
};
const VERDICT_SUB: Record<Verdict, { es: string; en: string }> = {
  critical: {
    es: "Hay fugas de conversión claras y arreglables que te están costando ventas.",
    en: "There are clear, fixable conversion leaks costing you sales.",
  },
  recovering: {
    es: "Tu tienda tiene buenos cimientos, pero hay fugas de conversión por cerrar.",
    en: "Your store has solid foundations, but there are conversion leaks to close.",
  },
  healthy: {
    es: "Tu tienda está sana. Quedan detalles finos para exprimir la conversión.",
    en: "Your store is healthy. A few fine details remain to squeeze conversion.",
  },
};

function barColor(score: number): string {
  if (score < 50) return "var(--critical)";
  if (score < 70) return "var(--warn)";
  return "var(--good)";
}

export function ReportView({
  diagnosis,
  lang,
  t,
  onOpenDetail,
  onOpenPlan,
  onOpenShare,
  onOpenLead,
}: {
  diagnosis: Diagnosis;
  lang: Lang;
  t: (k: UiKey) => string;
  onOpenDetail: (index: number) => void;
  onOpenPlan: () => void;
  onOpenShare: () => void;
  onOpenLead: () => void;
}) {
  const { healthScore, verdict, categories, findings } = diagnosis;

  return (
    <section className="screen">
      <div className="wrap results">
        {/* Avisos según la calidad de la medición */}
        {diagnosis.warning === "not_shopify" && (
          <div className="warning-bar" role="status">
            {t("not_shopify")}
          </div>
        )}
        {!diagnosis.psiAvailable && (
          <div className="warning-bar" role="status">
            {t("psi_unavailable")}
          </div>
        )}
        {!diagnosis.pdpFound && (
          <div className="warning-bar" role="status">
            {t("pdp_missing")}
          </div>
        )}

        <div className="res-head">
          <div className="rh-l">
            <div className="site">
              {t("res_diag_for")} <b>{diagnosis.target}</b>
            </div>
            <h2>{t("res_title")}</h2>
          </div>
          <button className="btn" onClick={onOpenPlan}>
            {t("res_plan_btn")}
          </button>
        </div>

        <div className="grid">
          <div className="card score-card">
            <Gauge score={healthScore} verdict={verdict} />
            <div
              className="score-verdict"
              style={{ color: VERDICT_COLOR[verdict] }}
            >
              {t(VERDICT_KEY[verdict])}
            </div>
            <div className="score-sub">{VERDICT_SUB[verdict][lang]}</div>
          </div>

          <div className="card">
            <div className="sec-sub" style={{ marginBottom: 16 }}>
              {t("cats_title")}
            </div>
            <div className="cats">
              {categories.map((c) => {
                const col = barColor(c.score);
                return (
                  <div className="cat" key={c.key}>
                    <div className="cat-top">
                      <b>{c.label[lang]}</b>
                      <span className="cscore" style={{ color: col }}>
                        {c.score}
                      </span>
                    </div>
                    <div className="cbar">
                      <span
                        style={{ width: `${c.score}%`, background: col }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <h3 className="sec-title">{t("fixes_title")}</h3>
        <p className="sec-sub">{t("fixes_sub")}</p>

        {findings.length === 0 ? (
          <div className="card">{t("fixes_empty")}</div>
        ) : (
          <div className="fixes">
            {findings.map((f, idx) => (
              <button
                className="fix"
                key={f.id}
                onClick={() => onOpenDetail(idx)}
              >
                <span className={`sev ${f.severity}`} aria-hidden="true" />
                <span className="fix-main">
                  <span className="ft">{f.title[lang]}</span>
                  <span className="fd">{f.summary[lang]}</span>
                  <span className="fix-evidence">◍ {f.evidence}</span>
                </span>
                <span className="tags">
                  <span className="tag impact">
                    {t("impact")}: {t(f.impact)}
                  </span>
                  <span className="tag effort">
                    {t("effort")}: {t(f.effort)}
                  </span>
                </span>
                <span className="arr">
                  <ArrowRight width={18} height={18} />
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="res-cta">
          <button className="btn dark" onClick={onOpenLead}>
            {t("res_cta_audit")}
          </button>
          <button className="btn ghost" onClick={onOpenPlan}>
            {t("res_cta_plan")}
          </button>
          <button className="btn ghost" onClick={onOpenShare}>
            {t("share_btn")}
          </button>
        </div>
      </div>
    </section>
  );
}
