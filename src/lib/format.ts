/** Copenhagen-local formatting helpers in the visitor's language (safe for server and client). */

import { ambientLocale } from "./ambient-locale";
import { intlLocale, translate, type Locale } from "./i18n";

export const CLUB_TZ = "Europe/Copenhagen";

const cache = new Map<string, Intl.DateTimeFormat>();
function dtf(opts: Intl.DateTimeFormatOptions, locale: Locale = ambientLocale()) {
  const key = locale + JSON.stringify(opts);
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat(intlLocale(locale), { timeZone: CLUB_TZ, ...opts })));
  return f;
}
/** A date formatter in the visitor's language (for components with their own formats). */
export const dateFormatter = dtf;
const tr = (da: string) => translate(ambientLocale(), da);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const formatDate = (d: Date) => cap(dtf({ weekday: "long", day: "numeric", month: "long" }).format(d));
export const formatShortDate = (d: Date) => cap(dtf({ weekday: "short", day: "numeric", month: "short" }).format(d));
export const formatTime = (d: Date) => dtf({ hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
export const formatDateTime = (d: Date) =>
  dtf({ day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
export const formatMonthDay = (d: Date) => dtf({ day: "numeric", month: "short" }).format(d);
export const formatTimeRange = (a: Date, b: Date) => `${formatTime(a)}–${formatTime(b)}`;

/** Any number in the visitor's convention (decimal comma in Danish, point in English). */
export const formatNumber = (n: number, opts?: Intl.NumberFormatOptions) => n.toLocaleString(intlLocale(ambientLocale()), opts);

/** DUPR ratings are shown with three decimals. */
export function formatRating(r: number | null | undefined): string {
  if (r === null || r === undefined || Number.isNaN(r)) return "–";
  return formatNumber(r, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

export function formatRatingRange(min: number | null, max: number | null): string {
  if (min !== null && max !== null) return `${formatRating(min)}–${formatRating(max)}`;
  if (min !== null) return `${formatRating(min)}+`;
  if (max !== null) return `${tr("op til")} ${formatRating(max)}`;
  return tr("Alle niveauer");
}

/** Label for a rating band; `maxExclusive` bands (levels) read "3,000 – under 3,500". */
export function formatBand(min: number | null, max: number | null, maxExclusive: boolean): string {
  if (!maxExclusive) return formatRatingRange(min, max);
  if (min !== null && max !== null) return `${formatRating(min)} – ${tr("under")} ${formatRating(max)}`;
  if (min !== null) return `${formatRating(min)}+`;
  if (max !== null) return `${tr("under")} ${formatRating(max)}`;
  return tr("Alle niveauer");
}

type RuleLike =
  | { kind: "OPEN" | "ROSTER" | "DUPR_LINKED" }
  | { kind: "RATING"; min: number | null; max: number | null; maxExclusive: boolean };

/** Short description of who may book. */
export function ruleRangeLabel(rule: RuleLike): string {
  const base = baseRuleLabel(rule);
  if (!(rule as { premium?: boolean }).premium) return base;
  return rule.kind === "OPEN" || rule.kind === "DUPR_LINKED" ? tr("Kræver DUPR+") : `${base} · DUPR+`;
}

function baseRuleLabel(rule: RuleLike): string {
  switch (rule.kind) {
    case "OPEN":
      return tr("Åben for alle");
    case "ROSTER":
      return tr("Holdets deltagere");
    case "DUPR_LINKED":
      return tr("Kræver DUPR-profil");
    case "RATING":
      return formatBand(rule.min, rule.max, rule.maxExclusive);
  }
}

export function formatRelative(d: Date, now = new Date()): string {
  const rtf = new Intl.RelativeTimeFormat(intlLocale(ambientLocale()), { numeric: "auto" });
  const diffSec = Math.round((d.getTime() - now.getTime()) / 1000);
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, "second");
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), "hour");
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), "day");
  return formatDateTime(d);
}

export function pluralPlaces(n: number) {
  return n === 1 ? tr("1 plads") : tr(`${n} pladser`);
}
