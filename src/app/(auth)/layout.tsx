import { LanguageSwitch } from "@/components/language-switch";
import { getT } from "@/lib/i18n-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CourtArt } from "@/components/court-art";
import { SiteHeader } from "@/components/public-layout";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="flex min-h-dvh flex-col">
    <SiteHeader buttons={false} />
    <div className="grid flex-1 lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside aria-hidden="true" className="relative hidden overflow-hidden bg-court lg:block">
        <p className="pointer-events-none absolute left-14 top-14 z-10 font-['Anton'] text-[clamp(3rem,5.6vw,5.5rem)] uppercase leading-[0.95] tracking-[0.01em] text-[#f3f1e6]">
          Play your level.<br /><span className="text-[#d4ef3f]">Find your crew.</span>
        </p>
        <CourtArt className="absolute left-1/2 top-[22%] aspect-square w-[max(70dvh,min(100%,95dvh))] -translate-x-1/2" />
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/privatliv" className="link text-sm">{t("Privatliv og data")}</Link>
          <LanguageSwitch />
        </div>
      </main>
    </div>
    </div>
  );
}
