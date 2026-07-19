# PRD — CRO Audits

**Producto:** herramienta web que diagnostica la conversión de una tienda Shopify con datos reales.
**Autor:** Elian (LourDevs) · **Versión:** 1.0 · **Estado:** para construir
**Stack:** Next.js 14 (App Router) + TypeScript · Vercel · PageSpeed API + scraping + IA (Anthropic) · Firebase (leads)

---

## 1. Visión

Pegás la URL de tu tienda Shopify y en segundos recibís un **diagnóstico de conversión real**:
un health score, las fugas que te cuestan ventas (ordenadas por impacto) y un plan de acción.
No es una promesa ni una auditoría genérica: **cada hallazgo se sostiene en una señal medida**
(LCP real, ausencia de reseñas, métodos de pago detectados, etc.).

## 2. Problema y oportunidad

La mayoría de los merchants no sabe *por qué* su tienda no vende, y las auditorías profesionales
cuestan cientos o miles de dólares y tardan días. No existe un **primer diagnóstico instantáneo,
gratis y en español** que dé señales reales y accionables en el momento.

## 3. Diferenciación (posición ganadora)

Competidores como cro.media venden un **servicio humano premium** (~US$1899, 5 días) y atacan a las
herramientas con "No AI fluff, no generic findings". Nuestra respuesta:

- **Datos reales, no adivinados.** Medimos con PageSpeed (Lighthouse) y detectamos señales del HTML
  real. La IA solo **explica y prioriza** lo detectado; no inventa. Cada hallazgo lleva su evidencia.
- **Instantáneo, gratis y self-serve.** Segundos vs. días; sin pagar a ciegas.
- **Español y contexto LatAm.** Detectamos y recomendamos contra entrega, transferencias y billeteras
  locales, prueba de confianza local — findings que un servicio genérico global no da.
- **Ecosistema, no solo informe.** CRO Audits → captura de lead → (opcional) Lead Engine que
  automatiza el seguimiento. Diagnostica, capta y da el próximo paso.

Posición en una frase: *el primer diagnóstico instantáneo, gratis y en español que cualquier merchant
corre en 10 segundos — y que después lo lleva a resolverlo.*

## 4. Usuario objetivo

Merchant de Shopify (dueño/marketer de PyME, foco LatAm) que quiere vender más y sospecha que "algo"
frena su tienda. Secundario: agencias/freelancers de CRO (como LourDevs) que usan el diagnóstico como
gancho comercial.

## 5. Alcance

**MVP (este desarrollo):**
- Input de URL + análisis real de **home + una PDP detectada** (primer link `/products/`).
- Medición: PageSpeed Insights (mobile) + scraping/parseo del HTML.
- Motor de detección de señales (reglas deterministas) → hallazgos.
- IA que redacta cada hallazgo (bilingüe) a partir de la señal + su evidencia.
- Health score y sub-scores por área calculados **en código** (defendibles).
- UI de dashboard clínico (reusar el prototipo como referencia visual), bilingüe ES/EN.
- Captura de lead (email) para "recibir/compartir el reporte" → Firestore (+ webhook opcional).
- Link compartible `/report?store=...` que renderiza el diagnóstico (usa caché).

**Fuera de alcance (MVP):**
- Recorrer el checkout real (requiere headless browser) — se detecta por señales, no se transita.
- Crawl multi-página completo (solo home + 1 PDP).
- Cuentas de usuario / histórico / paneles. (Futuro.)
- Cobros. (Futuro: tier Pro / auditoría paga.)

## 6. Flujos de usuario

1. **Diagnóstico:** URL → "Diagnosticar" → pantalla de escaneo (estados reales de progreso) →
   reporte con score, áreas y hallazgos → detalle de un hallazgo → plan de acción (checklist).
2. **Captura de valor:** "Recibir/compartir el reporte" o "Descargar plan" → deja email → se guarda
   el lead con el diagnóstico → confirmación. (Intercambio justo, estilo reto 3.)
3. **Compartir:** botón Compartir → link `/report?store=...` → el receptor abre y ve el reporte real
   con un banner "alguien compartió esto con vos".

## 7. Arquitectura

```
Cliente (Next.js UI, ES/EN)
   │  POST /api/diagnose { url }
   ▼
API /api/diagnose  (runtime nodejs, maxDuration 60)
   ├── lib/pagespeed.ts  → PageSpeed Insights API (mobile): LCP, CLS, TBT, perf, seo
   ├── lib/scrape.ts     → fetch(home) + fetch(PDP) con UA de navegador (cheerio)
   ├── lib/detectors.ts  → señales: shopify?, reviews?, pagos, checkout, imágenes, CTA, canonical…
   ├── lib/score.ts      → sub-scores por área + healthScore (determinista)
   └── lib/ai.ts         → Anthropic: redacta findings bilingües a partir de señales + evidencia
   ▼
Diagnóstico JSON  → UI renderiza dashboard
   
POST /api/lead { email, url, resumen } → Firestore (leads) → (opcional) N8N_WEBHOOK_URL
```

Caché de diagnóstico por URL (TTL ~30 min) para que el link compartible sea rápido y no re-corra PSI.
MVP: caché en memoria (por lambda) con opción de Upstash/Vercel KV si está configurado.

## 8. Motor de medición (señales reales)

### 8.1 PageSpeed Insights (Google)
`GET https://www.googleapis.com/pagespeedonline/v5/runService?url={URL}&key={KEY}&strategy=mobile&category=performance&category=seo`
Extraer: `performance` score, `seo` score, y métricas Lighthouse: **LCP**, **CLS**, **TBT**,
**Speed Index**, y audits útiles (`uses-webp-images`/`modern-image-formats`, `unsized-images`,
`viewport`, `tap-targets`).

### 8.2 Scraping/parseo del HTML (home + 1 PDP)
`fetch(url, { headers: { 'user-agent': '<UA de navegador>' }})`, parsear con **cheerio**. Detectar:

| Señal | Cómo se detecta |
|---|---|
| Es Shopify | `cdn.shopify.com`, `myshopify.com`, `window.Shopify`, "powered by Shopify" |
| Reseñas en PDP | apps/domains: judge.me, loox, yotpo, stamped, okendo, reviews.io; o schema `AggregateRating`; o estrellas/"reseñas/reviews" |
| Métodos de pago | Shop Pay, PayPal, Apple/Google Pay, íconos de pago en footer; texto "contra entrega", "transferencia", billeteras locales |
| Checkout acelerado | presencia de Shop Pay / dynamic checkout button |
| Calidad de imágenes | nº de `<img>`, uso de `srcset`, `loading="lazy"`, formatos (webp/avif), imágenes sin `width/height` |
| CTA de compra | botón "add to cart"/"agregar al carrito"; heurística de sticky (clases sticky/fixed cerca del CTA) |
| SEO on-page | `<title>`, meta description, **canonical**, `hreflang`, nº de `<h1>`, structured data |
| Confianza | HTTPS, página/enlace de contacto, políticas, redes |

> Nota: el checkout completo no se transita (fuera de alcance); se infiere por señales y se marca como
> "señal indirecta" en la evidencia. Nunca afirmar lo que no se midió.

## 9. Modelo de scoring (en código, defendible)

Sub-score por área (0–100), calculado de señales + PSI:
- **speed** = PSI performance (penaliza si LCP>2.5s / >4s).
- **seo** = PSI seo, ajustado por canonical y meta description presentes.
- **mobile** = PSI performance mobile + `viewport` + `tap-targets`.
- **trust** = reseñas (±), HTTPS, contacto/políticas, redes.
- **checkout** = nº de métodos de pago, pago local presente, checkout acelerado.
- **pdp** = reseñas + calidad de imágenes + CTA visible.

`healthScore` = promedio ponderado (sugerido: speed .25, checkout .2, pdp .2, trust .15, mobile .1, seo .1).
`verdict`: <60 critical, 60–74 recovering, ≥75 healthy. **La IA no altera estos números.**

## 10. Contrato de IA (rol acotado)

Entrada: JSON con las señales detectadas + métricas + la lista de "issues" que las reglas dispararon
(cada uno con su `evidence`). Salida: **solo** la redacción bilingüe de cada finding. Modelo por
defecto Haiku (`ANTHROPIC_MODEL`).

Salida esperada (JSON estricto):
```json
{
  "findings": [{
    "id": "multi-step-checkout",
    "title": {"es":"...","en":"..."},
    "summary": {"es":"...","en":"..."},
    "problem": {"es":"...","en":"..."},
    "why": {"es":"...","en":"..."},
    "fix": {"es":"...","en":"..."},
    "before": {"es":"...","en":"..."},
    "after": {"es":"...","en":"..."}
  }]
}
```
Reglas del prompt: redactar claro y accionable; **no inventar** datos ni métricas; basarse solo en la
evidencia provista; tono profesional. `severity/impact/effort/uplift/evidence` los fija el código, no la IA.

## 11. Contratos de API

**`POST /api/diagnose`** → `{ url: string }`
- 200: `{ target, healthScore, verdict, categories[], findings[], measuredAt, evidence[] }`
- 400: `{ error: "invalid_url" }`
- 422: `{ error: "not_shopify", warning }` (analiza igual, pero avisa)
- 502: `{ error: "unreachable" }` (sitio no responde)
- 429 / 500 según corresponda.
`export const runtime = "nodejs"; export const maxDuration = 60;`

**`POST /api/lead`** → `{ email, url, tipo?: "reporte"|"plan", resumen? }`
- Valida email, rate-limit, honeypot; guarda en Firestore `leads`; dispara `N8N_WEBHOOK_URL` si existe.
- 200 `{ ok, duplicate }`.

## 12. Modelo de datos (Firestore `leads`)

Doc ID = SHA-256(email). Campos: `email`, `url` (tienda diagnosticada), `healthScore`, `tipo`,
`fuente`, `user_agent`, `ip_hash`, `submissions`, `createdAt`, `updatedAt`.
Escritura server-side con Admin SDK; reglas bloquean acceso del cliente.

## 13. Integración con el ecosistema (opcional)

Si `N8N_WEBHOOK_URL` está seteada, `/api/lead` dispara el **Lead Engine** (reto 4): el lead que
diagnosticó su tienda entra a la misma máquina (IA clasifica, correo, ClickUp, Telegram). CRO Audits
se vuelve una boca de entrada más del embudo.

## 14. Requisitos no funcionales

- **Performance/tiempo:** un diagnóstico completo < 60 s (límite de la función). PSI mobile only en MVP.
- **Caché:** por URL, TTL ~30 min. Link compartible sirve de caché.
- **Errores:** URL inválida, sitio caído, no-Shopify, timeout de PSI → mensajes claros y estado de UI.
- **Rate-limit:** por IP en `/api/diagnose` y `/api/lead` (evitar abuso en tráfico público).
- **Privacidad:** solo se analiza contenido público; IP hasheada; consentimiento de marketing en el lead.
- **i18n:** ES/EN con toggle; todos los textos (incluidos findings) bilingües.
- **a11y:** foco visible, roles ARIA, `prefers-reduced-motion`.
- **ToS/robots:** UA identificable; respetar `robots.txt` del sitio objetivo; máximo 2 fetches.

## 15. Stack y dependencias

Next.js 14 (App Router, TS strict) · Tailwind CSS · `cheerio` (parseo) · `zod` (validación) ·
`@anthropic-ai/sdk` · `firebase-admin` · (opcional) `@upstash/redis`. Deploy en Vercel.

## 16. Variables de entorno
`PAGESPEED_API_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `FIREBASE_PROJECT_ID`,
`FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `N8N_WEBHOOK_URL` (opcional),
`NEXT_PUBLIC_APP_URL`, y (opcional) `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.

## 17. Hitos (orden de construcción)

1. Scaffold Next.js + TS + Tailwind + estructura de carpetas + `.env.example`.
2. `lib/pagespeed.ts` (PSI real) con tipos y manejo de errores.
3. `lib/scrape.ts` + `lib/detectors.ts` (home + PDP, señales).
4. `lib/score.ts` (sub-scores + healthScore).
5. `lib/ai.ts` (redacción de findings, JSON estricto, fallback sin IA).
6. `POST /api/diagnose` (orquesta todo + caché).
7. UI: input → escaneo → reporte → detalle → plan (portar el prototipo, cablear datos reales, ES/EN).
8. Captura de lead: `lib/firebase-admin.ts` + `POST /api/lead` + modal + webhook opcional.
9. Link compartible `/report?store=` + banner de compartido.
10. Pulido: estados de error, loading, responsive, a11y. Deploy.

## 18. Criterios de aceptación

- [ ] Con una URL Shopify real, el diagnóstico usa **LCP real de PSI** y señales reales del HTML.
- [ ] Cada finding muestra su **evidencia medida** (no texto genérico).
- [ ] Health score y áreas se calculan en código y son estables para la misma tienda.
- [ ] Si el sitio no es Shopify o no responde, hay mensaje claro (no crashea).
- [ ] La IA solo redacta; nunca inventa métricas (verificable en el prompt/salida).
- [ ] El lead se guarda en Firestore y (si hay webhook) dispara el Lead Engine.
- [ ] Link compartible abre el reporte real con banner. ES/EN funciona en todo.
- [ ] Deploy en Vercel funcionando end-to-end.

## 19. Riesgos y mitigaciones

- **Timeout de PSI (>60s):** mobile only, timeout propio de 25s, y si PSI falla, degradar a scraping +
  aviso ("velocidad no disponible"), nunca romper el diagnóstico.
- **Sitios que bloquean el fetch:** UA de navegador, timeout, y fallback graceful por señal faltante.
- **"AI fluff":** el diseño lo previene — números en código, IA solo redacta con evidencia obligatoria.
- **Costo de API:** Haiku + caché por URL; PSI tiene cuota amplia con key.
