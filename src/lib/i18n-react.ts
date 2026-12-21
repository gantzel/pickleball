import { useLocale } from "next-intl";
import { getLocale } from "next-intl/server";
import { isLocale, makeT, type T } from "./i18n";

/** Translator for components rendered synchronously (server or client). */
export function useT(): T {
  const l = useLocale();
  return makeT(isLocale(l) ? l : "da");
}

/** Translator for async server components, actions and server code. Danish outside a request. */
export async function getT(): Promise<T> {
  try {
    const l = await getLocale();
    return makeT(isLocale(l) ? l : "da");
  } catch {
    return makeT("da");
  }
}

/**
 * Translate in the visitor's language without a hook — for helper functions and
 * constant labels rendered by components. Not for server actions (use getT there).
 */
export { at } from "./ambient-translate";
