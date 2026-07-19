import type { Lang } from "@/lib/types";
import type { UiKey } from "@/lib/i18n";
import { LogoPulse } from "./icons";

export function Topbar({
  lang,
  t,
  onToggleLang,
  onNew,
}: {
  lang: Lang;
  t: (k: UiKey) => string;
  onToggleLang: () => void;
  onNew: () => void;
}) {
  return (
    <header className="top">
      <div className="top-in">
        <button className="brand" onClick={onNew} aria-label="CRO Audits">
          <span className="pulse">
            <LogoPulse />
          </span>
          CRO Audits
        </button>
        <div className="top-right">
          <button
            className="lang"
            onClick={onToggleLang}
            aria-label={lang === "es" ? "Switch to English" : "Cambiar a español"}
          >
            {lang === "es" ? "EN" : "ES"}
          </button>
          <button className="btn ghost" onClick={onNew}>
            {t("nav_cta")}
          </button>
        </div>
      </div>
    </header>
  );
}
