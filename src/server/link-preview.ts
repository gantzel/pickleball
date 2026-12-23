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

async function publicUrl(raw: string): Promise<URL | null> {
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
    // The <head> is enough.
    if (Buffer.concat(chunks).toString("utf8").includes("</head>")) break;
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
          if (u.protocol === "https:" || u.protocol === "http:") return u.protocol === "http:" ? null : u.toString();
        } catch {
          /* not a URL */
        }
      }
    }
  }
  return null;
}

export async function shareImageFor(website: string): Promise<string | null> {
  const url = await publicUrl(website);
  if (!url || SKIP.test(url.hostname.replace(/^www\./, ""))) return null;
  try {
    const page = await fetchHtml(url);
    return page ? findShareImage(page.html, page.url) : null;
  } catch {
    return null;
  }
}
