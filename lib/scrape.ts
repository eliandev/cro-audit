/**
 * Scraping ligero y respetuoso del sitio objetivo.
 *
 * Reglas (PRD §14): máximo 2 fetches (home + 1 PDP), UA identificable pero
 * compatible con navegador para no ser bloqueado, timeout por request, y
 * degradación con gracia si algo no responde. Solo contenido público.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 CROAuditsBot/1.0 (+https://cro-audits.app/bot)";
const TIMEOUT_MS = 12_000;
const MAX_BYTES = 3_000_000; // cortamos HTML gigantes

export interface ScrapedPage {
  url: string;
  html: string;
}

export interface ScrapeResult {
  reachable: boolean;
  home: ScrapedPage | null;
  pdp: ScrapedPage | null;
}

/** Normaliza input del usuario a una URL http(s) válida, o null. */
export function normalizeUrl(input: string): string | null {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    // Necesita un host con punto (evita "localhost" y basura).
    if (!u.hostname.includes(".")) return null;
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** Host limpio para mostrar, p. ej. "tutienda.com". */
export function displayTarget(url: string): string {
  try {
    const u = new URL(url);
    return (u.host + u.pathname).replace(/\/$/, "");
  } catch {
    return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  }
}

async function fetchHtml(url: string): Promise<ScrapedPage | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "es,en;q=0.8",
      },
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("html")) return null;

    // Lectura acotada para no traer HTML gigantes.
    const reader = res.body?.getReader();
    if (!reader) {
      const html = await res.text();
      return { url: res.url || url, html: html.slice(0, MAX_BYTES) };
    }
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.length;
        if (total >= MAX_BYTES) {
          await reader.cancel();
          break;
        }
      }
    }
    const html = new TextDecoder("utf-8").decode(concat(chunks, total));
    return { url: res.url || url, html };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    if (offset + c.length > total) {
      out.set(c.subarray(0, total - offset), offset);
      break;
    }
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

/** Primer link a una PDP (`/products/…`) del mismo origen, absoluto. */
export function findFirstProductUrl(html: string, baseUrl: string): string | null {
  const re = /href\s*=\s*["']([^"']*\/products\/[^"'#?\s]+)/gi;
  const base = new URL(baseUrl);
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const href = match[1];
    if (!href) continue;
    try {
      const abs = new URL(href, base);
      if (abs.host !== base.host) continue; // solo mismo origen
      // Evitar assets que casualmente contengan /products/
      if (/\.(jpg|jpeg|png|webp|gif|svg|css|js|json)$/i.test(abs.pathname)) {
        continue;
      }
      abs.hash = "";
      return abs.toString();
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Trae home + (si existe) una PDP. Máximo 2 fetches.
 * `reachable=false` solo si el home no responde.
 */
export async function scrapeStore(startUrl: string): Promise<ScrapeResult> {
  const home = await fetchHtml(startUrl);
  if (!home) {
    return { reachable: false, home: null, pdp: null };
  }

  const productUrl = findFirstProductUrl(home.html, home.url);
  let pdp: ScrapedPage | null = null;
  if (productUrl && productUrl !== home.url) {
    pdp = await fetchHtml(productUrl);
  }

  return { reachable: true, home, pdp };
}
