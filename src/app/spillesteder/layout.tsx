import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { LanguageSwitch } from "@/components/language-switch";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n-react";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";

/** The map is public: members see it inside the app, visitors with a light header. */
export default async function VenuesLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) return <AppShell user={user}>{children}</AppShell>;
  const t = await getT();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="rounded-md"><Logo /></Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/login?next=/spillesteder" className="link">{t("Log ind")}</Link>
            <Link href="/opret" className="btn btn-primary">{t("Opret konto")}</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm sm:px-6">
        <nav aria-label={t("Om sitet")} className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/kontakt" className="link">{t("Kontakt og support")}</Link>
          <Link href="/privatliv" className="link">{t("Privatliv og data")}</Link>
        </nav>
        <LanguageSwitch />
      </footer>
    </div>
  );
}
