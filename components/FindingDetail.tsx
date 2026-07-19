import type { Finding, Lang } from "@/lib/types";
import type { UiKey } from "@/lib/i18n";
import { ChevronLeft } from "./icons";

export function FindingDetail({
  finding,
  lang,
  t,
  onBack,
}: {
  finding: Finding;
  lang: Lang;
  t: (k: UiKey) => string;
  onBack: () => void;
}) {
  return (
    <section className="screen">
      <div className="wrap detail">
        <button className="back" onClick={onBack}>
          <ChevronLeft width={16} height={16} />
          <span>{t("back")}</span>
        </button>

        <h2>{finding.title[lang]}</h2>
        <div className="badges">
          <span className="tag impact">
            {t("impact")}: {t(finding.impact)}
          </span>
          <span className="tag effort">
            {t("effort")}: {t(finding.effort)}
          </span>
        </div>

        <div className="dblock">
          <h3>{t("d_problem")}</h3>
          <p>{finding.problem[lang]}</p>
          <div className="evidence-note">
            {t("d_evidence")}: {finding.evidence}
          </div>
        </div>

        <div className="dblock">
          <h3>{t("d_why")}</h3>
          <p>{finding.why[lang]}</p>
        </div>

        <div className="dblock">
          <h3>{t("d_fix")}</h3>
          <p>{finding.fix[lang]}</p>
          <div className="ba" style={{ marginTop: 14 }}>
            <div className="col before">
              <div className="lbl">{t("d_before")}</div>
              <p>{finding.before[lang]}</p>
            </div>
            <div className="col after">
              <div className="lbl">{t("d_after")}</div>
              <p>{finding.after[lang]}</p>
            </div>
          </div>
        </div>

        <div className="uplift">
          <span className="u-num mono-num">+{finding.uplift}%</span>
          <span className="u-txt">{t("d_uplift")}</span>
        </div>
      </div>
    </section>
  );
}
