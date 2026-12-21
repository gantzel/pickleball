"use client";

import { setAmbientLocale } from "@/lib/ambient-locale";
import type { Locale } from "@/lib/i18n";

/** Makes the locale available to date/number helpers in the browser. Renders nothing. */
export function AmbientLocale({ locale }: { locale: Locale }) {
  setAmbientLocale(locale);
  return null;
}
