import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n";

/** The locale comes from the visitor's language choice (a cookie); Danish by default. */
export default getRequestConfig(async () => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return { locale: isLocale(value) ? value : "da", messages: {} };
});
