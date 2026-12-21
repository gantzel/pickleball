import { en } from "./i18n-en";

export type Locale = "da" | "en";
export const LOCALES: Locale[] = ["da", "en"];
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const isLocale = (v: unknown): v is Locale => v === "da" || v === "en";

type Vars = Record<string, string | number>;
export type T = ((da: string, vars?: Vars) => string) & { locale: Locale };

/**
 * The site is written in Danish; the Danish text itself is the key. English comes
 * from the dictionary. Keys with {placeholders} also match finished strings, so a
 * message built elsewhere ("3 pladser tilbage") still finds "{n} pladser tilbage".
 */
const templates: { re: RegExp; names: string[]; value: string }[] = [];
for (const [key, value] of Object.entries(en)) {
  if (!key.includes("{")) continue;
  const names: string[] = [];
  const pattern = key
    .split(/(\{\w+\})/)
    .map((part) => {
      const m = /^\{(\w+)\}$/.exec(part);
      if (m) {
        names.push(m[1]);
        return "([\\s\\S]*?)";
      }
      return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  templates.push({ re: new RegExp(`^${pattern}$`), names, value });
}

function fill(s: string, vars?: Vars) {
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s;
}

export function translate(locale: Locale, da: string, vars?: Vars): string {
  if (locale === "da") return fill(da, vars);
  // Keep surrounding whitespace (sentence fragments around values) but match the core.
  const lead = /^\s*/.exec(da)![0];
  const trail = /\s*$/.exec(da)![0];
  if ((lead || trail) && da.trim()) return lead + translate(locale, da.trim(), vars) + trail;
  const exact = en[da];
  if (exact !== undefined) return fill(exact, vars);
  const filled = fill(da, vars);
  if (filled !== da && en[filled] !== undefined) return en[filled];
  for (const t of templates) {
    const m = t.re.exec(filled);
    if (m) {
      const got: Vars = {};
      t.names.forEach((n, i) => {
        const v = m[i + 1];
        // Numbers formatted the Danish way ("3,512") get an English decimal point.
        got[n] = /^[-+−]?\d+,\d+$/.test(v) ? v.replace(",", ".") : dates(translate(locale, v));
      });
      return fill(t.value, got);
    }
  }
  return filled;
}

const WORDS: Record<string, string> = {
  mandag: "Monday", tirsdag: "Tuesday", onsdag: "Wednesday", torsdag: "Thursday", fredag: "Friday", lørdag: "Saturday", søndag: "Sunday",
  januar: "January", februar: "February", marts: "March", april: "April", maj: "May", juni: "June", juli: "July",
  august: "August", september: "September", oktober: "October", november: "November", december: "December",
};
/** Danish day and month names inside a value that was formatted before the visitor chose English. */
function dates(v: string) {
  return v.replace(/\b(\d{1,2})\. ([a-zæøå]+)\b/gi, (m, d, mo) => (WORDS[mo.toLowerCase()] ? `${d} ${WORDS[mo.toLowerCase()]}` : m))
    .replace(/\b[A-Za-zæøåÆØÅ]+dag\b/g, (w) => WORDS[w.toLowerCase()] ?? w);
}

export function makeT(locale: Locale): T {
  const t = ((da: string, vars?: Vars) => translate(locale, da, vars)) as T;
  t.locale = locale;
  return t;
}

/** BCP 47 tag for Intl formatting. */
export const intlLocale = (l: Locale) => (l === "en" ? "en-GB" : "da-DK");
