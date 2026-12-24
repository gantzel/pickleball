import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n-react";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";

/** Public, unlisted page: members see it inside the app, visitors with a light header. */
export default async function StatsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) return <AppShell user={user}>{children}</AppShell>;
  const t = await getT();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="rounded-md"><Logo /></Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href="/login?next=/pickleball-i-tal" className="link whitespace-nowrap">{t("Log ind")}</Link>
            <Link href="/opret" className="btn btn-primary">{t("Opret konto")}</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
