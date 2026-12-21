import { cache } from "react";
import type { Locale } from "./i18n";

/**
 * The visitor's locale for plain helpers (dates, numbers) that have no translator
 * at hand. On the server it is set per request by the root layout (React's cache
 * is request-scoped there); in the browser by <AmbientLocale>.
 */
const requestStore = cache(() => ({ locale: "da" as Locale, set: false }));
let fallback: Locale = "da";

export function setAmbientLocale(l: Locale) {
  fallback = l;
  const s = requestStore();
  s.locale = l;
  s.set = true;
}

export function ambientLocale(): Locale {
  const s = requestStore();
  return s.set ? s.locale : fallback;
}
