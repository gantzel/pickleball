import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Finds the share image (og:image / twitter:image) a website names for itself.
 * We only read the club's public page and keep the image's address; the image
 * is shown from their own site. Guards against requests to private networks.
 */
const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 6000;

function privateAddress(ip: string) {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    return v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80") || v === "::" || v.startsWith("::ffff:127.") || v.startsWith("::ffff:10.") || v.startsWith("::ffff:192.168.");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export async function publicUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && !["80", "443"].includes(u.port))) return null;
  try {
    const addrs = await lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some((a) => privateAddress(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

/** Social sites hide previews behind logins; don't bother. */
const SKIP = /(^|\.)(facebook|fb|instagram|halbooking|nemtilmeld|klub-modul)\.(com|dk)$/;

async function fetchHtml(url: URL, hops = 0): Promise<{ html: string; url: URL } | null> {
  if (hops > 3) return null;
  const res = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "user-agent": "CopenhagenPickleballCollective/1.0 (link preview)", accept: "text/html" },
  });
  if (res.status >= 300 && res.status < 400) {
    const next = res.headers.get("location");
    const target = next ? await publicUrl(new URL(next, url).toString()) : null;
    return target ? fetchHtml(target, hops + 1) : null;
  }
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("text/html") || !res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
  }
  await reader.cancel().catch(() => undefined);
  return { html: Buffer.concat(chunks).toString("utf8"), url };
}

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export function findShareImage(html: string, base: URL): string | null {
  const metas = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const want of ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]) {
    for (const tag of metas) {
      const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
      const content = /content\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
      if (key === want && content) {
        try {
          const u = new URL(decode(content.trim()), base);
          // Plain-http images would be blocked on our https page; most servers also answer on https.
          if (u.protocol === "http:") u.protocol = "https:";
          if (u.protocol === "https:") return u.toString();
        } catch {
          /* not a URL */
        }
      }
    }
  }
  return null;
}

/** The site's own logo: og:logo, a large apple-touch-icon or a sized icon (128px+). */
export function findLogo(html: string, base: URL): string | null {
  const abs = (href: string) => {
    try {
      const u = new URL(decode(href.trim()), base);
      if (u.protocol === "http:") u.protocol = "https:";
      return u.protocol === "https:" ? u.toString() : null;
    } catch {
      return null;
    }
  };
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = /(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content = /content\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if ((key === "og:logo" || key === "logo") && content) return abs(content);
  }
  let best: { href: string; size: number } | null = null;
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = /rel\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase() ?? "";
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (!href || !/icon/.test(rel) || /\.ico(\?|$)/i.test(href)) continue;
    const size = Number(/sizes\s*=\s*["'](\d+)x\d+/i.exec(tag)?.[1] ?? (rel.includes("apple-touch-icon") ? 180 : 0));
    if (size >= 128 && (!best || size > best.size)) best = { href, size };
  }
  return best ? abs(best.href) : null;
}

export type Preview = { url: string; kind: "photo" | "logo"; credit?: string } | null;

const absUrl = (href: string, base: URL) => {
  try {
    const u = new URL(decode(href.trim()), base);
    if (u.protocol === "http:") u.protocol = "https:";
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
};

/** Images named in JSON-LD (schema.org): { image, logo } for the organisation or page. */
export function findJsonLd(html: string, base: URL): { image: string | null; logo: string | null } {
  let image: string | null = null;
  let logo: string | null = null;
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (o: unknown): void => {
        if (!o || typeof o !== "object") return;
        if (Array.isArray(o)) return o.forEach(walk);
        const r = o as Record<string, unknown>;
        const pick = (v: unknown): string | null =>
          typeof v === "string" ? v : Array.isArray(v) ? pick(v[0]) : v && typeof v === "object" ? pick((v as Record<string, unknown>).url) : null;
        if (!logo && r.logo) logo = absUrl(pick(r.logo) ?? "", base);
        if (!image && r.image) image = absUrl(pick(r.image) ?? "", base);
        Object.values(r).forEach(walk);
      };
      walk(JSON.parse(m[1]));
    } catch {
      /* broken JSON-LD */
    }
  }
  return { image, logo };
}

const SKIP_IMG = /(sprite|icon|avatar|pixel|spacer|blank|loader|loading|flag|badge|cookie|facebook|instagram|twitter|linkedin|youtube|payment|mobilepay|dankort|visa|\.svg(\?|$)|\.gif(\?|$)|data:)/i;

/**
 * Looks through the page's <img> tags (and hero backgrounds) for the club's
 * logo and for a real photo: big images (width/height ≥ 400, or hero/banner/
 * slider/cover in their class), skipping icons, tracking pixels and payment logos.
 */
export function findPageImages(html: string, base: URL): { photo: string | null; logo: string | null } {
  let photo: { url: string; score: number } | null = null;
  let logo: string | null = null;
  for (const tag of html.match(/<img\b[^>]*>/gi) ?? []) {
    const attr = (n: string) => new RegExp(`\\b${n}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1] ?? "";
    const srcset = attr("srcset") || attr("data-srcset");
    const fromSet = srcset ? srcset.split(",").map((x) => x.trim().split(/\s+/)[0]).pop() ?? "" : "";
    const src = attr("data-src") || attr("data-lazy-src") || fromSet || attr("src");
    if (!src || src.startsWith("data:")) continue;
    const hay = `${src} ${attr("class")} ${attr("id")} ${attr("alt")}`.toLowerCase();
    const url = absUrl(src, base);
    if (!url) continue;
    if (!logo && /logo/.test(hay) && !/(sponsor|partner|dgi|dif|kommune|footer)/.test(hay)) {
      logo = url;
      continue;
    }
    if (SKIP_IMG.test(hay) || /logo|sponsor|partner/.test(hay)) continue;
    const w = Number(attr("width")) || 0;
    const h = Number(attr("height")) || 0;
    let score = 0;
    if (w >= 400 || h >= 300) score += 2 + Math.min(w, 2000) / 1000;
    if (/(hero|banner|slider|slide|cover|header|forside|top|gallery|galleri)/.test(hay)) score += 2;
    if (/pickleball|bane|hal|court|spil/.test(hay)) score += 1.5;
    if (/\.(jpe?g|webp)(\?|$)/i.test(src)) score += 0.5;
    if (w && w < 200) score -= 3;
    if (score > 1.5 && (!photo || score > photo.score)) photo = { url, score };
  }
  if (!photo) {
    const bg = /class\s*=\s*["'][^"']*(hero|banner|cover|header)[^"']*["'][^>]*style\s*=\s*["'][^"']*background(?:-image)?\s*:[^"']*url\(\s*['"]?([^'")]+)/i.exec(html);
    const url = bg ? absUrl(bg[2], base) : null;
    if (url && !SKIP_IMG.test(url)) photo = { url, score: 2 };
  }
  return { photo: photo?.url ?? null, logo };
}

/**
 * Freely licensed photos (Wikimedia Commons) taken within ~400 m whose name says
 * hall/sports centre/school — a picture of the building when the club has none.
 */
export async function commonsPhotoNear(lat: number, lng: number): Promise<Preview> {
  try {
    const api = "https://commons.wikimedia.org/w/api.php";
    const q = new URLSearchParams({ action: "query", format: "json", list: "geosearch", gscoord: `${lat}|${lng}`, gsradius: "400", gsnamespace: "6", gslimit: "25", origin: "*" });
    const res = await fetch(`${api}?${q}`, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "user-agent": "CopenhagenPickleballCollective/1.0 (places map)" } });
    if (!res.ok) return null;
    const hits = ((await res.json()) as { query?: { geosearch?: { title: string; dist: number }[] } }).query?.geosearch ?? [];
    const good = hits.filter((h) => /(hal|hallen|idræt|idraet|sport|center|centret|skole|tennis|arena|fritid|kultur)/i.test(h.title) && /\.(jpe?g)$/i.test(h.title));
    if (!good.length) return null;
    const info = new URLSearchParams({ action: "query", format: "json", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "1200", titles: good[0].title, origin: "*" });
    const r2 = await fetch(`${api}?${info}`, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "user-agent": "CopenhagenPickleballCollective/1.0 (places map)" } });
    const pages = ((await r2.json()) as { query?: { pages?: Record<string, { imageinfo?: { thumburl?: string; extmetadata?: Record<string, { value?: string }> }[] }> } }).query?.pages ?? {};
    const ii = Object.values(pages)[0]?.imageinfo?.[0];
    if (!ii?.thumburl) return null;
    const strip = (v?: string) => (v ?? "").replace(/<[^>]+>/g, "").trim();
    const author = strip(ii.extmetadata?.Artist?.value).slice(0, 60);
    const license = strip(ii.extmetadata?.LicenseShortName?.value);
    return { url: ii.thumburl, kind: "photo", credit: ["Wikimedia Commons", author, license].filter(Boolean).join(" · ") };
  } catch {
    return null;
  }
}

/**
 * Best picture for a place: the club's share image, a photo from their site,
 * their logo, or a freely licensed photo of the building nearby.
 */
export async function previewFor(website: string | null, where?: { lat: number; lng: number }): Promise<Preview> {
  const url = website ? await publicUrl(website) : null;
  let logo: string | null = null;
  if (url && !SKIP.test(url.hostname.replace(/^www\./, ""))) {
    const tries = [url];
    const home = new URL("/", url);
    if (home.toString() !== url.toString()) tries.push(home);
    let photo: string | null = null;
    for (const u of tries) {
      try {
        const page = await fetchHtml(u);
        if (!page) continue;
        const share = findShareImage(page.html, page.url);
        if (share) return { url: share, kind: "photo" };
        const ld = findJsonLd(page.html, page.url);
        const imgs = findPageImages(page.html, page.url);
        photo ??= ld.image ?? imgs.photo;
        logo ??= ld.logo ?? findLogo(page.html, page.url) ?? imgs.logo;
      } catch {
        /* try the next */
      }
    }
    if (photo) return { url: photo, kind: "photo" };
  }
  if (logo) return { url: logo, kind: "logo" };
  return where ? commonsPhotoNear(where.lat, where.lng) : null;
}

export async function shareImageFor(website: string): Promise<string | null> {
  const p = await previewFor(website);
  return p?.kind === "photo" ? p.url : null;
}
