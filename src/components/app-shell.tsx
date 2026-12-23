import { LanguageSwitch } from "@/components/language-switch";
import { getT, at } from "@/lib/i18n-react";
import { and, count, eq, isNull } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/db";
import { notification } from "@/db/schema";
import { isDemo } from "@/lib/env";
import type { CurrentUser } from "@/server/current-user";
import { Avatar } from "./avatar";
import { Logo } from "./logo";
import { BottomNav, TopNav, type NavItem } from "./nav-links";
import { Toaster } from "./toaster";
import { UserMenu } from "./user-menu";

/** `flush`: no footer and no bottom padding, for pages that end in a full-width map. */
export async function AppShell({ user, children, flush = false }: { user: CurrentUser; children: React.ReactNode; flush?: boolean }) {
  const t = await getT();
  const [{ n }] = await db
    .select({ n: count() })
    .from(notification)
    .where(and(eq(notification.userId, user.id), isNull(notification.readAt)));
  const unread = Number(n);
  const items: NavItem[] = [
    { href: "/", label: at("Hjem"), icon: "home" },
    { href: "/traeninger", label: at("Træninger"), icon: "calendar" },
    { href: "/udvikling", label: at("Udvikling"), icon: "chart" },
    { href: "/spillesteder", label: at("Spillesteder"), icon: "pin" },
    { href: "/profil", label: at("Profil"), icon: "user" },
  ];
  if (user.role === "ADMIN") items.push({ href: "/admin", label: at("Admin"), icon: "shield" });

  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <a href="#indhold" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-ink focus:px-3 focus:py-2 focus:text-white">
        {t("Spring til indhold")}
      </a>
      {isDemo() && (
        <div role="note" className="bg-ball px-4 py-1.5 text-center text-sm font-semibold text-ink">
          {t("Demo: ratings kommer fra en test-udbyder og er ikke ægte DUPR-data.")}
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="rounded-md" aria-label={t("Copenhagen Pickleball Collective, forside")}>
            <Logo />
          </Link>
          <TopNav items={items} />
          <div className="flex items-center gap-2">
            <Link href="/notifikationer" className="relative inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-court-soft" aria-label={unread ? t(`Notifikationer, ${unread} ulæste`) : t("Notifikationer")}>
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
                <path d="M6 9a5 5 0 0 1 10 0c0 4.5 2 5.5 2 5.5H4S6 13.5 6 9M9 18a2 2 0 0 0 4 0" />
              </svg>
              {unread > 0 && (
                <span className="num absolute right-1 top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-court px-1 text-[0.7rem] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <UserMenu name={user.name} email={user.email}>
              <Avatar name={user.name} avatarKey={user.avatarKey} size={36} />
            </UserMenu>
          </div>
        </div>
      </header>
      <main id="indhold" className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-10 ${flush ? "pb-0" : "pb-6 sm:pb-10"}`}>
        {children}
      </main>
      {!flush && <footer className="mx-auto w-full max-w-6xl px-4 pb-28 text-sm text-muted sm:px-6 md:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label={t("Om sitet")} className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/kontakt" className="link">{t("Kontakt og support")}</Link>
            <Link href="/privatliv" className="link">{t("Privatliv og data")}</Link>
          </nav>
          <LanguageSwitch />
        </div>
      </footer>}
      <Toaster />
      <BottomNav items={items.slice(0, 5)} />
    </div>
  );
}

export function PageHeader({ title, intro, actions }: { title: string; intro?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] font-bold">{title}</h1>
        {intro && <div className="mt-1 max-w-[62ch] text-muted">{intro}</div>}
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[14px] border border-dashed border-line bg-surface/60 px-5 py-8 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}
