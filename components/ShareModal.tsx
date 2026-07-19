"use client";

import { useState } from "react";
import type { UiKey } from "@/lib/i18n";
import { ModalShell } from "./ModalShell";
import { ShareIcon } from "./icons";

export function ShareModal({
  t,
  shareUrl,
  onClose,
}: {
  t: (k: UiKey) => string;
  shareUrl: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // fallback silencioso: el input permite copiar a mano
    }
    setCopied(true);
  }

  return (
    <ModalShell onClose={onClose} maxWidth={460} labelledBy="share-title">
      <div
        className="m-ico"
        style={{
          background: "var(--primary-soft)",
          color: "var(--primary-dark)",
          margin: "0 0 14px",
        }}
      >
        <ShareIcon />
      </div>
      <h3 id="share-title" style={{ textAlign: "left" }}>
        {t("share_title")}
      </h3>
      <p style={{ textAlign: "left" }}>{t("share_sub")}</p>
      <div className="urlbox" style={{ boxShadow: "none", margin: "4px 0 0" }}>
        <input type="text" readOnly value={shareUrl} aria-label={t("share_title")} />
        <button className="btn" onClick={copy}>
          {copied ? t("share_copied") : t("share_copy")}
        </button>
      </div>
      <button
        className="btn ghost"
        style={{ width: "100%", marginTop: 10 }}
        onClick={onClose}
      >
        {t("modal_btn")}
      </button>
    </ModalShell>
  );
}
