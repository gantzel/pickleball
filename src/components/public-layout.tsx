import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n-react";
import { getCurrentUser } from "@/server/current-user";

/**
 * Top bar for pages outside the app. Same height, width and logo position as the app's
 * header, so the logo never moves between pages.
 */
export async function SiteHeader({ next, buttons = true }: { next?: string; buttons?: boolean }) {
  const t = await getT();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md" aria-label={t("Copenhagen Pickleball Collective, forside")}>
          <Logo />
        </Link>
        {buttons && (
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="link whitespace-nowrap">{t("Log ind")}</Link>
            <Link href="/opret" className="btn btn-primary">{t("Opret konto")}</Link>
          </nav>
        )}
      </div>
    </header>
  );
}

/** Public page: inside the app for logged-in members, with the visitor header for everyone else. */
export async function PublicLayout({ children, next, flush = false, narrow = false }: {
  children: React.ReactNode;
  next?: string;
  flush?: boolean;
  /** Text pages (contact, privacy): a narrower column for easier reading. */
  narrow?: boolean;
}) {
  const user = await getCurrentUser();
  const body = narrow ? <div className="mx-auto max-w-2xl">{children}</div> : children;
  if (user) return <AppShell user={user} flush={flush}>{body}</AppShell>;
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader next={next} />
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-10 ${flush ? "pb-0" : "pb-6 sm:pb-10"}`}>{body}</main>
    </div>
  );
}
