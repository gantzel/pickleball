import { eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { venue } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { requireAdmin, type Actor } from "./actor";
import { publicUrl } from "./link-preview";

export type LinkProblem = { id: string; name: string; website: string; problem: string; certain: boolean };

const SOCIAL = /(^|\.)(facebook|fb|instagram)\.com$/;
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";

/** Follows up to 5 redirects; returns null when the link works, otherwise what is wrong. */
export async function checkLink(raw: string): Promise<{ problem: string; certain: boolean } | null> {
  const first = await publicUrl(raw);
  if (!first) return { problem: "Ugyldig adresse", certain: true };
  let url: URL = first;
  if (SOCIAL.test(url.hostname)) return null; // needs login; can't be checked automatically
  const start = url;
  for (let hop = 0; hop <= 5; hop++) {
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(9000),
        headers: { "user-agent": BROWSER_UA, accept: "text/html,*/*" },
      });
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      if (/timeout|aborted/i.test(msg)) return { problem: "Svarer ikke (timeout)", certain: false };
      if (/ENOTFOUND|getaddrinfo/i.test(msg)) return { problem: "Domænet findes ikke", certain: true };
      if (/certificate|SSL|TLS/i.test(msg)) return { problem: "Fejl i sikkerhedscertifikat", certain: false };
      return { problem: "Kan ikke nås", certain: false };
    }
    void res.body?.cancel().catch(() => undefined);
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get("location");
      const target: URL | null = next ? await publicUrl(new URL(next, url).toString()) : null;
      if (!target) return { problem: "Videresender til en ugyldig adresse", certain: true };
      url = target;
      continue;
    }
    if (res.status === 404 || res.status === 410) return { problem: "Siden findes ikke (404)", certain: true };
    if (res.status === 401 || res.status === 403 || res.status === 429) return { problem: `Afviser automatiske tjek (${res.status}), virker måske i en browser`, certain: false };
    if (res.status >= 500) return { problem: `Fejl på deres server (${res.status})`, certain: false };
    if (res.status >= 400) return { problem: `Fejl ${res.status}`, certain: true };
    // A deep link that ends on the front page usually means the page was removed.
    if (start.pathname.length > 1 && url.pathname.replace(/\/$/, "") === "" && url.hostname.replace(/^www\./, "") === start.hostname.replace(/^www\./, "")) {
      return { problem: "Undersiden er væk, sender videre til forsiden", certain: false };
    }
    if (url.hostname.replace(/^www\./, "") !== start.hostname.replace(/^www\./, "")) {
      return { problem: `Sender videre til ${url.hostname}`, certain: false };
    }
    return null;
  }
  return { problem: "For mange videresendelser", certain: true };
}

/** Checks every place's website (16 at a time) and lists the ones that look broken. */
export async function checkVenueLinks(actor: Actor): Promise<{ checked: number; problems: LinkProblem[] }> {
  requireAdmin(actor);
  const all = await db.select({ id: venue.id, name: venue.name, website: venue.website, okUrl: venue.linkOkUrl }).from(venue).where(isNotNull(venue.website));
  // Links an admin has marked as fine are skipped until the address changes.
  const rows = all.filter((r) => r.okUrl !== r.website);
  const problems: LinkProblem[] = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: 16 }, async () => {
      while (i < rows.length) {
        const r = rows[i++];
        const p = await checkLink(r.website!);
        if (p) problems.push({ id: r.id, name: r.name, website: r.website!, ...p });
      }
    }),
  );
  problems.sort((a, b) => Number(b.certain) - Number(a.certain) || a.name.localeCompare(b.name, "da"));
  return { checked: all.length, problems };
}

/** Admin marks a flagged link as fine (e.g. a redirect to the club's new domain). */
export async function markLinkOk(actor: Actor, id: string) {
  requireAdmin(actor);
  const [row] = await db.select({ website: venue.website }).from(venue).where(eq(venue.id, id));
  if (!row?.website) throw new DomainError("NOT_FOUND", "Spillestedet findes ikke.");
  await db.update(venue).set({ linkOkUrl: row.website }).where(eq(venue.id, id));
}
