import type { FormEvent } from "react";
import type { UiKey } from "@/lib/i18n";
import { Check } from "./icons";

const EXAMPLES = ["vans.sv", "art-es.shop", "mitienda.myshopify.com"];

export function InputScreen({
  t,
  urlValue,
  onUrlChange,
  onSubmit,
  loading,
  error,
}: {
  t: (k: UiKey) => string;
  urlValue: string;
  onUrlChange: (v: string) => void;
  onSubmit: () => void;
  loading: boolean;
  error: string | null;
}) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!loading) onSubmit();
  }

  return (
    <section className="screen">
      <div className="wrap">
        <div className="hero">
          <span className="kicker">{t("hero_kicker")}</span>
          <h1>{t("hero_title")}</h1>
          <p>{t("hero_sub")}</p>

          <form className="urlbox" onSubmit={handleSubmit}>
            <input
              type="text"
              inputMode="url"
              autoComplete="url"
              placeholder="https://tutienda.com"
              value={urlValue}
              onChange={(e) => onUrlChange(e.target.value)}
              aria-label="URL"
              aria-invalid={error ? true : undefined}
            />
            <button className="btn" type="submit" disabled={loading}>
              {loading ? t("hero_btn_loading") : t("hero_btn")}
            </button>
          </form>

          <div className="form-error" role="alert" aria-live="polite">
            {error ?? ""}
          </div>

          <div className="chips">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                className="chip"
                onClick={() => onUrlChange(ex)}
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="trust">
            <span>
              <Check />
              <span>{t("trust1")}</span>
            </span>
            <span>
              <Check />
              <span>{t("trust2")}</span>
            </span>
            <span>
              <Check />
              <span>{t("trust3")}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
