"use client";

import { useCallback, useMemo, useState } from "react";
import type { Diagnosis, Lang } from "@/lib/types";
import { makeT } from "@/lib/i18n";
import { Topbar } from "./Topbar";
import { InputScreen } from "./InputScreen";
import { ScanScreen } from "./ScanScreen";
import { ReportView } from "./ReportView";
import { FindingDetail } from "./FindingDetail";
import { PlanView } from "./PlanView";
import { ShareModal } from "./ShareModal";
import { LeadModal } from "./LeadModal";

type Screen = "input" | "scan" | "results" | "detail" | "plan";
const MIN_SCAN_MS = 1400;

function displayTargetClient(input: string): string {
  return input
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/$/, "");
}

export function CroApp({
  initialDiagnosis,
  initialScreen = "input",
  initialLang = "es",
  shared = false,
}: {
  initialDiagnosis?: Diagnosis;
  initialScreen?: Screen;
  initialLang?: Lang;
  shared?: boolean;
}) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [url, setUrl] = useState(initialDiagnosis?.target ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<Diagnosis | null>(
    initialDiagnosis ?? null,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [shareOpen, setShareOpen] = useState(false);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadTipo, setLeadTipo] = useState<"reporte" | "plan">("reporte");
  const [bannerOpen, setBannerOpen] = useState(shared);

  const t = useMemo(() => makeT(lang), [lang]);

  const toggleLang = useCallback(() => {
    setLang((l) => (l === "es" ? "en" : "es"));
  }, []);

  const goNew = useCallback(() => {
    setError(null);
    setScreen("input");
  }, []);

  const runDiagnose = useCallback(async () => {
    const value = url.trim();
    if (!value) {
      setError(makeT(lang)("err_invalid_url"));
      return;
    }
    setError(null);
    setLoading(true);
    setScreen("scan");
    const started = Date.now();

    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: value }),
      });

      const elapsed = Date.now() - started;
      if (elapsed < MIN_SCAN_MS) {
        await new Promise((r) => setTimeout(r, MIN_SCAN_MS - elapsed));
      }

      if (!res.ok) {
        let code = "err_generic";
        if (res.status === 400) code = "err_invalid_url";
        else if (res.status === 502) code = "err_unreachable";
        setError(makeT(lang)(code as never));
        setScreen("input");
        return;
      }

      const data = (await res.json()) as Diagnosis;
      setDiagnosis(data);
      setDone({});
      setActiveIndex(0);
      setScreen("results");
    } catch {
      setError(makeT(lang)("err_generic"));
      setScreen("input");
    } finally {
      setLoading(false);
    }
  }, [url, lang]);

  const openDetail = useCallback((index: number) => {
    setActiveIndex(index);
    setScreen("detail");
  }, []);

  const openLead = useCallback((tipo: "reporte" | "plan") => {
    setLeadTipo(tipo);
    setLeadOpen(true);
  }, []);

  const shareUrl = useMemo(() => {
    if (!diagnosis) return "";
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : process.env.NEXT_PUBLIC_APP_URL ?? "";
    return `${origin}/report?shared=1&store=${encodeURIComponent(diagnosis.target)}`;
  }, [diagnosis]);

  const activeFinding = diagnosis?.findings[activeIndex] ?? null;

  return (
    <>
      <Topbar lang={lang} t={t} onToggleLang={toggleLang} onNew={goNew} />

      {bannerOpen && (
        <div className="shared-bar">
          📩 <span>{t("shared_banner")}</span>
          <button
            className="x"
            onClick={() => setBannerOpen(false)}
            aria-label="cerrar"
          >
            ×
          </button>
        </div>
      )}

      {screen === "input" && (
        <InputScreen
          t={t}
          urlValue={url}
          onUrlChange={setUrl}
          onSubmit={runDiagnose}
          loading={loading}
          error={error}
        />
      )}

      {screen === "scan" && (
        <ScanScreen t={t} lang={lang} target={displayTargetClient(url)} />
      )}

      {screen === "results" && diagnosis && (
        <ReportView
          diagnosis={diagnosis}
          lang={lang}
          t={t}
          onOpenDetail={openDetail}
          onOpenPlan={() => setScreen("plan")}
          onOpenShare={() => setShareOpen(true)}
          onOpenLead={() => openLead("reporte")}
        />
      )}

      {screen === "detail" && activeFinding && (
        <FindingDetail
          finding={activeFinding}
          lang={lang}
          t={t}
          onBack={() => setScreen("results")}
        />
      )}

      {screen === "plan" && diagnosis && (
        <PlanView
          findings={diagnosis.findings}
          lang={lang}
          t={t}
          done={done}
          onToggle={(id) => setDone((d) => ({ ...d, [id]: !d[id] }))}
          onBack={() => setScreen("results")}
          onOpenLead={() => openLead("plan")}
        />
      )}

      <div className="footnote">{t("footnote")}</div>

      {shareOpen && (
        <ShareModal t={t} shareUrl={shareUrl} onClose={() => setShareOpen(false)} />
      )}

      {leadOpen && diagnosis && (
        <LeadModal
          t={t}
          store={diagnosis.target}
          healthScore={diagnosis.healthScore}
          tipo={leadTipo}
          onClose={() => setLeadOpen(false)}
        />
      )}
    </>
  );
}
