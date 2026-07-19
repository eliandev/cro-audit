import type { Finding, Lang } from "@/lib/types";
import type { UiKey } from "@/lib/i18n";
import { ChevronLeft, CheckThick } from "./icons";

export function PlanView({
  findings,
  lang,
  t,
  done,
  onToggle,
  onBack,
  onOpenLead,
}: {
  findings: Finding[];
  lang: Lang;
  t: (k: UiKey) => string;
  done: Record<string, boolean>;
  onToggle: (id: string) => void;
  onBack: () => void;
  onOpenLead: () => void;
}) {
  const total = findings.length;
  const doneCount = findings.filter((f) => done[f.id]).length;
  const doneUplift = findings.reduce(
    (sum, f) => (done[f.id] ? sum + f.uplift : sum),
    0,
  );
  const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);

  return (
    <section className="screen">
      <div className="wrap plan">
        <button className="back" onClick={onBack}>
          <ChevronLeft width={16} height={16} />
          <span>{t("back")}</span>
        </button>
        <h2>{t("plan_title")}</h2>
        <p className="plan-sub">{t("plan_sub")}</p>

        <div className="progress">
          <div className="progress-top">
            <span className="pt-l">
              {doneCount} {t("plan_of")} {total} {t("plan_completed")}
            </span>
            <span className="pt-r mono-num">+{doneUplift}%</span>
          </div>
          <div
            className="pbar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div>
          {findings.map((f) => {
            const isDone = Boolean(done[f.id]);
            return (
              <button
                key={f.id}
                className={`task${isDone ? " done" : ""}`}
                onClick={() => onToggle(f.id)}
                aria-pressed={isDone}
              >
                <span className="check">
                  <CheckThick />
                </span>
                <span>
                  <span className="tk-title">{f.title[lang]}</span>
                  <span className="tk-meta">
                    {t("impact")}: {t(f.impact)} · +{f.uplift}%
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="plan-cta">
          <h3>{t("plan_cta_title")}</h3>
          <p>{t("plan_cta_sub")}</p>
          <button className="btn" onClick={onOpenLead}>
            {t("plan_cta_btn")}
          </button>
        </div>
      </div>
    </section>
  );
}
