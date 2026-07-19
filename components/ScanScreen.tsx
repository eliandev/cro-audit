"use client";

import { useEffect, useState } from "react";
import type { CategoryKey, Lang } from "@/lib/types";
import { CATEGORY_LABELS, type UiKey } from "@/lib/i18n";
import { CheckThick } from "./icons";

const STEP_ORDER: CategoryKey[] = [
  "speed",
  "checkout",
  "mobile",
  "trust",
  "pdp",
  "seo",
];
const STEP_MS = 520;

/**
 * Pantalla de escaneo. La animación es visual y corre en paralelo al fetch
 * real; se detiene en el último paso y lo mantiene "activo" hasta que llegan
 * los datos (la navegación a resultados la decide el contenedor).
 */
export function ScanScreen({
  t,
  lang,
  target,
}: {
  t: (k: UiKey) => string;
  lang: Lang;
  target: string;
}) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (active >= STEP_ORDER.length - 1) return;
    const id = setTimeout(() => setActive((a) => a + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [active]);

  const progress = Math.min(92, Math.round(((active + 1) / STEP_ORDER.length) * 100));

  return (
    <section className="screen">
      <div className="wrap">
        <div className="scan">
          <div className="scan-card">
            <div className="scan-target">
              {t("scan_analyzing")} <b>{target}</b>
            </div>
            <h2>{t("scan_title")}</h2>
            <div className="scan-list">
              {STEP_ORDER.map((key, i) => {
                const state = i < active ? "done" : i === active ? "active" : "";
                return (
                  <div key={key} className={`scan-item ${state}`}>
                    <span className="si-ico">
                      <CheckThick />
                    </span>
                    <span className="si-label">{CATEGORY_LABELS[key][lang]}</span>
                    <span className="si-status">
                      {i < active ? t("ok") : t("scanning")}
                    </span>
                  </div>
                );
              })}
            </div>
            <div
              className="scan-bar"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
