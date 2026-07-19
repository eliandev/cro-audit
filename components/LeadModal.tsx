"use client";

import { useState, type FormEvent } from "react";
import type { UiKey } from "@/lib/i18n";
import { ModalShell } from "./ModalShell";
import { Check } from "./icons";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Status = "idle" | "sending" | "done" | "error";

export function LeadModal({
  t,
  store,
  healthScore,
  tipo,
  onClose,
}: {
  t: (k: UiKey) => string;
  store: string;
  healthScore: number;
  tipo: "reporte" | "plan";
  onClose: () => void;
}) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<Status>("idle");
  const [msg, setMsg] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    if (!EMAIL_RE.test(email)) {
      setMsg(t("lead_invalid_email"));
      return;
    }
    setMsg(null);
    setStatus("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          url: store,
          tipo,
          resumen: `health ${healthScore}/100`,
          consent,
          website,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("done");
    } catch {
      setStatus("error");
      setMsg(t("lead_error"));
    }
  }

  if (status === "done") {
    return (
      <ModalShell onClose={onClose} labelledBy="lead-done-title">
        <div className="m-ico">
          <Check />
        </div>
        <h3 id="lead-done-title">{t("modal_title")}</h3>
        <p>{t("modal_sub")}</p>
        <button className="btn" style={{ width: "100%" }} onClick={onClose}>
          {t("modal_btn")}
        </button>
      </ModalShell>
    );
  }

  return (
    <ModalShell onClose={onClose} maxWidth={440} labelledBy="lead-title">
      <h3 id="lead-title">{t("lead_title")}</h3>
      <p>{t("lead_sub")}</p>
      <form onSubmit={submit}>
        <label htmlFor="lead-email">{t("lead_email_label")}</label>
        <input
          id="lead-email"
          type="email"
          required
          placeholder={t("lead_placeholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        {/* honeypot anti-bots: oculto para humanos */}
        <div className="hp-field" aria-hidden="true">
          <label htmlFor="website">No llenar</label>
          <input
            id="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <label className="consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>{t("lead_consent")}</span>
        </label>

        {msg && (
          <div className="form-error" role="alert">
            {msg}
          </div>
        )}

        <button
          className="btn"
          type="submit"
          style={{ width: "100%", marginTop: 12 }}
          disabled={status === "sending"}
        >
          {status === "sending" ? t("lead_sending") : t("lead_send")}
        </button>
      </form>
    </ModalShell>
  );
}
