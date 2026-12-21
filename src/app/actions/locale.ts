"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { user } from "@/db/schema";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/server/current-user";

/** Switches the site language; remembered in a cookie and, when logged in, for emails. */
export async function setLocaleAction(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const u = await getCurrentUser();
  if (u) await db.update(user).set({ locale }).where(eq(user.id, u.id));
}
