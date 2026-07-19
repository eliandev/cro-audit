import type { Metadata } from "next";
import { CroApp } from "@/components/CroApp";
import { runDiagnosis } from "@/lib/diagnose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type SearchParams = {
  store?: string | string[];
  shared?: string | string[];
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const store = first(searchParams.store);
  return {
    title: store
      ? `Diagnóstico de ${store} — CRO Audits`
      : "CRO Audits — Diagnóstico de conversión",
    // Los reportes compartidos no deberían indexarse.
    robots: { index: false, follow: false },
  };
}

/**
 * Link compartible. Lee `?store=`, corre/lee de caché el diagnóstico y renderiza
 * el reporte real reutilizando <CroApp>. Con `?shared=1` muestra el banner
 * "alguien compartió esto con vos". Si no hay store o falla, muestra el input.
 */
export default async function ReportPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const store = first(searchParams.store);
  const shared = first(searchParams.shared) === "1";

  if (store) {
    const result = await runDiagnosis(store);
    if (result.ok) {
      return (
        <CroApp
          initialDiagnosis={result.diagnosis}
          initialScreen="results"
          shared={shared}
        />
      );
    }
  }

  return <CroApp />;
}
