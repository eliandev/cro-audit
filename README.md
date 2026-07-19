# CRO Audits

**Diagnóstico instantáneo de conversión para tiendas Shopify, con datos reales.**

Pegás la URL de tu tienda y en segundos obtenés un _health score_, las fugas de
conversión ordenadas por impacto y un plan de acción. Cada hallazgo se sostiene
en una **señal medida** (LCP real de PageSpeed, ausencia de reseñas, métodos de
pago detectados, etc.). La IA **solo redacta y prioriza** lo detectado: nunca
inventa métricas.

> Producto de LourDevs · Next.js 14 · Deploy en Vercel. Ver [`PRD-cro-audits.md`](PRD-cro-audits.md)
> (qué y por qué) y [`AGENTS-cro-audits.md`](AGENTS-cro-audits.md) (el cómo).

---

## Cómo funciona

```
Cliente (Next.js UI, ES/EN)
   │  POST /api/diagnose { url }
   ▼
/api/diagnose  (nodejs, maxDuration 60)
   ├── lib/pagespeed.ts  → PageSpeed Insights (mobile): LCP, CLS, TBT, perf, seo
   ├── lib/scrape.ts     → fetch(home) + fetch(PDP) con UA identificable (máx. 2 fetches)
   ├── lib/detectors.ts  → señales (shopify, reseñas, pagos, checkout, imágenes, CTA, SEO…)
   ├── lib/score.ts      → sub-scores por área + healthScore (determinista, en código)
   └── lib/ai.ts         → Anthropic: redacta findings bilingües desde la evidencia
   ▼
Diagnosis JSON → la UI renderiza el dashboard

POST /api/lead { email, url, … } → Firestore (leads) → (opcional) N8N_WEBHOOK_URL
```

**Principio central:** los números salen del código (defendibles y estables); la
IA solo escribe el texto. Si no hay medición, no se afirma.

## Requisitos

- Node.js ≥ 18.18
- npm

## Setup

```bash
npm install
cp .env.example .env.local   # y completá lo que tengas (todo es opcional para probar)
npm run dev                  # http://localhost:3000
```

La app **funciona sin ninguna clave**: degrada con gracia. Sin `PAGESPEED_API_KEY`
mide igual (con cuota limitada) o marca la velocidad como "no disponible"; sin
`ANTHROPIC_API_KEY` usa los textos base bilingües (`lib/findings-base.ts`); sin
Firebase, el lead se recibe pero no se persiste (queda avisado en el log).

## Variables de entorno

| Variable | Requerida | Para qué |
|---|---|---|
| `PAGESPEED_API_KEY` | recomendada | Medición real de velocidad (Lighthouse mobile). Google Cloud → PageSpeed Insights API. |
| `ANTHROPIC_API_KEY` | recomendada | Redacción de findings. Sin ella se usan textos base. |
| `ANTHROPIC_MODEL` | no | Modelo (default `claude-haiku-4-5-20251001`). |
| `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` | para leads | Service account (Admin SDK). La private key en una línea con `\n` escapados. |
| `N8N_WEBHOOK_URL` | no | Dispara el Lead Engine al captar un lead. |
| `NEXT_PUBLIC_APP_URL` | sí (prod) | Base para armar el link compartible y metadatos. |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | no | Caché compartida entre invocaciones. Sin ellas, caché en memoria. |

**Nunca** commitees `.env.local` ni pegues secrets en el chat.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build de producción (valida tipos)
- `npm run start` — servir el build
- `npm run lint` — ESLint (next)
- `npm run typecheck` — `tsc --noEmit`

## Estructura

```
app/
  page.tsx              # UI principal (SPA: input→scan→report→detail→plan)
  report/page.tsx       # link compartible (?store=) — SSR del reporte real
  api/diagnose/route.ts # orquesta PSI + scrape + score + IA (+ caché, rate-limit)
  api/lead/route.ts     # guarda lead + webhook opcional (honeypot, dedupe, rate-limit)
  layout.tsx, globals.css
lib/
  pagespeed · scrape · detectors · score · ai · findings-base
  diagnose (orquestación) · cache · ratelimit · firebase-admin · i18n · types
components/             # Topbar, Gauge, ReportView, FindingDetail, PlanView, modales…
firestore.rules        # la colección leads es solo de servidor (Admin SDK)
```

## Deploy en Vercel

1. Importá el repo en Vercel.
2. Cargá las variables de entorno del proyecto (las de arriba).
3. Deploy. Las funciones de API usan runtime `nodejs` con `maxDuration = 60`.

**Flujo recomendado (buenas prácticas):** trabajá en una rama, abrí un Pull
Request, revisá el **preview deployment** de Vercel, hacé QA y recién ahí mergeás
a producción.

## Notas de comportamiento

- **Privacidad:** solo se analiza contenido público; la IP se guarda hasheada;
  el lead pide consentimiento de marketing.
- **Respeto al sitio objetivo:** UA identificable, máximo 2 fetches (home + 1 PDP),
  timeouts por request.
- **Caché:** por URL, TTL ~30 min — el link compartible sirve de caché.
- **i18n:** ES/EN con toggle; todos los textos (incluidos los findings) bilingües.
- **a11y:** foco visible, roles ARIA en progreso/diálogos, respeta
  `prefers-reduced-motion`.

## Fuera de alcance (MVP)

Recorrer el checkout real (se infiere por señales), crawl multi-página completo,
cuentas de usuario/histórico y cobros. Ver PRD §5.
