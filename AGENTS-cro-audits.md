# AGENTS.md — CRO Audits

Manual operativo para construir este proyecto con Claude Code. Leé también `PRD.md` (qué y por qué);
este archivo es el **cómo**. Si preferís que se cargue solo, copialo como `CLAUDE.md`.

## Contexto en 3 líneas
Herramienta que diagnostica la conversión de una tienda Shopify con **datos reales** (PageSpeed +
scraping del HTML) y una IA que **solo redacta y prioriza** lo detectado. Público: merchants Shopify
(foco LatAm). Diferenciador: real, instantáneo, gratis, en español. Es la puerta de entrada de un
embudo que termina en captura de lead (y opcionalmente el Lead Engine de n8n).

## Principios (no negociables)
1. **Datos reales, no mock.** Nada de findings inventados. Cada hallazgo nace de una señal medida y
   lleva su `evidence`. La IA nunca produce métricas ni números.
2. **Números en código, narrativa en IA.** `healthScore` y sub-scores se calculan de forma determinista.
   La IA solo escribe el texto bilingüe de cada finding.
3. **Fallar con gracia.** Si PSI o un fetch falla, degradar y avisar; nunca romper el diagnóstico.
4. **Secrets solo en env.** Ninguna key en el código ni en el repo. Server-side para todo lo sensible.
5. **TypeScript strict.** Tipos explícitos en los contratos (zod para inputs/outputs de API e IA).
6. **Bilingüe siempre.** Todo texto de cara al usuario existe en `es` y `en`, incluidos los findings.

## Stack
Next.js 14 (App Router) · TypeScript strict · Tailwind CSS · cheerio · zod · @anthropic-ai/sdk ·
firebase-admin · (opcional) @upstash/redis. Deploy: Vercel.

## Estructura de carpetas
```
app/
  page.tsx                 # UI principal (SPA de pantallas: input→scan→report→detail→plan)
  report/page.tsx          # link compartible (?store=) -> renderiza reporte real
  api/
    diagnose/route.ts      # POST: orquesta PSI + scrape + score + IA
    lead/route.ts          # POST: guarda lead + webhook opcional
lib/
  pagespeed.ts             # PageSpeed Insights API
  scrape.ts                # fetch + cheerio (home + PDP)
  detectors.ts             # señales -> issues (con evidence)
  score.ts                 # sub-scores + healthScore
  ai.ts                    # Anthropic: redacta findings (JSON estricto) + fallback
  firebase-admin.ts        # Admin SDK (singleton)
  cache.ts                 # caché por URL (memoria; Upstash si hay env)
  i18n.ts                  # diccionario ES/EN de la UI
  types.ts                 # tipos compartidos (Diagnosis, Finding, Signals…)
components/                # UI: Gauge, CategoryBars, FixList, FixDetail, Plan, ShareModal…
firestore.rules
.env.example
```

## Comandos
- Dev: `npm run dev`
- Build/verificar: `npm run build`
- Lint/format: `npm run lint`
- (Si agregás tests) `npm test`
Antes de dar por hecha una tarea, corré `npm run build` y arreglá errores de tipos.

## Setup de entorno
Crear `.env.local` desde `.env.example`:
- `PAGESPEED_API_KEY` — Google Cloud → habilitar "PageSpeed Insights API" → crear API key.
- `ANTHROPIC_API_KEY` + `ANTHROPIC_MODEL` (default `claude-haiku-4-5-20251001`).
- `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY` — service account (la key en
  una línea con `\n` escapados).
- `N8N_WEBHOOK_URL` (opcional) — para disparar el Lead Engine.
- `NEXT_PUBLIC_APP_URL` — base para armar el link compartible.
Nunca pegues estos valores en el chat ni los commitees.

## Orden de construcción (hacelo incremental, probando cada paso)

**Paso 1 — Scaffold.** Next 14 + TS strict + Tailwind. Crear estructura, `types.ts`, `.env.example`,
`i18n.ts` con las claves de UI. `npm run build` limpio.

**Paso 2 — `lib/pagespeed.ts`.** Función `getPageSpeed(url): Promise<PsiResult>` que llama la API
(strategy=mobile, category=performance,seo), con `AbortController` (timeout 25s). Devolver
`{ performance, seo, lcp, cls, tbt, speedIndex, audits: {...} }`. Manejar error → devolver `null` y que
el orquestador degrade.

**Paso 3 — `lib/scrape.ts` + `lib/detectors.ts`.**
- `fetchHtml(url)` con UA de navegador y timeout; devolver HTML o error tipado.
- Extraer primer link `/products/` del home → fetch de esa PDP.
- `detectSignals(homeHtml, pdpHtml, psi)` → objeto `Signals` (isShopify, reviews, payments[], hasLocalPay,
  acceleratedCheckout, images{count,webp,lazy,unsized}, hasStickyCta, seo{title,metaDesc,canonical,hreflang,h1},
  trust{https,contact,socials}). Ver tabla de detección en el PRD §8.2.
- `deriveIssues(signals, psi)` → `Issue[]`, cada uno `{ id, category, severity, impact, effort, uplift, evidence }`.
  La `evidence` es un string con el dato real (ej. `LCP 4.6s (PageSpeed)`, `0 apps de reseñas detectadas`).

**Paso 4 — `lib/score.ts`.** `computeScores(signals, psi, issues)` → `{ healthScore, verdict, categories[] }`
según §9. Determinista y estable.

**Paso 5 — `lib/ai.ts`.** `writeFindings(issues, signals): Promise<Finding[]>`. Prompt: system deja claro
que **solo redacta** en base a la evidencia provista, no inventa, salida JSON estricto (ver PRD §10).
Parsear con zod; si falla o no hay key, **fallback** a textos base por `id` (que ya existan en el repo)
para no romper. Merge: la IA aporta el texto; `severity/impact/effort/uplift/evidence` vienen del Issue.

**Paso 6 — `app/api/diagnose/route.ts`.** `runtime=nodejs`, `maxDuration=60`. Validar URL (zod).
Chequear caché. Orquestar: PSI (paralelo con scrape) → detectSignals → deriveIssues → computeScores →
writeFindings. Componer `Diagnosis` y cachear. Devolver JSON (ver PRD §11). Rate-limit + errores tipados.

**Paso 7 — UI.** Portar el prototipo visual de referencia (dashboard clínico, ES/EN) y cablearlo a
`/api/diagnose`. Pantallas: input → scan (progreso real mientras corre la request) → report (gauge,
barras por área, lista de findings) → detail (por finding, con evidencia) → plan (checklist con uplift).
Estados: loading, error (URL inválida, no-shopify, unreachable), vacío.

**Paso 8 — Captura de lead.** `lib/firebase-admin.ts` (singleton), `POST /api/lead` (validación,
rate-limit, honeypot, dedupe por hash de email, escribir en `leads`, disparar `N8N_WEBHOOK_URL` si
existe con `await`). Modal "recibí/compartí tu reporte" que manda email + resumen. `firestore.rules`
bloqueando el cliente.

**Paso 9 — Link compartible.** `app/report/page.tsx` lee `?store=`, corre/lee caché del diagnóstico y
renderiza el reporte con un banner "alguien compartió esto con vos". Botón Compartir arma la URL.

**Paso 10 — Pulido y deploy.** Errores, responsive, a11y (`prefers-reduced-motion`, roles ARIA, foco),
`npm run build` limpio, y deploy en Vercel con las env vars.

## Manejo de errores y edge cases
- URL sin esquema → normalizar a `https://`. URL inválida → 400.
- Sitio no responde/timeout → 502 con mensaje; si solo falla PSI, seguir con scraping y marcar velocidad
  como "no disponible".
- No es Shopify → analizar igual lo posible y devolver `warning` (no bloquear).
- PDP no encontrada → analizar solo home y anotar que faltó la PDP.
- IA sin key o JSON inválido → fallback a textos base; nunca romper.

## Guardrails
- No inventar métricas ni findings sin señal. Si no se midió, no se afirma.
- No exponer secrets al cliente; `firebase-admin`, PSI y Anthropic solo en el servidor.
- Respetar `robots.txt` del sitio objetivo y máximo 2 fetches; UA identificable.
- IP siempre hasheada; consentimiento de marketing en el lead.
- No agregar dependencias pesadas innecesarias; mantener el bundle liviano.

## Definición de "hecho" (Definition of Done)
Una tarea está lista cuando: compila (`npm run build`), tiene tipos correctos, maneja sus errores,
funciona con una tienda real de prueba, respeta los principios de arriba y no filtra secrets.
Probá con al menos 2 tiendas reales (ej. una Shopify con buen desempeño y otra con problemas).

## Referencias
- Prototipo visual (dashboard clínico, ES/EN, gauge, findings, plan): `cro-audits.html` — usarlo
  como fuente del diseño y textos base de los findings.
- Contratos de datos y detección: `PRD.md` §8–§12.
