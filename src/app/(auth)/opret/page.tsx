import Link from "next/link";
import { Suspense } from "react";
import { getT } from "@/lib/i18n-react";
import { SignUpForm } from "@/components/auth-forms";
import { signupsOpen } from "@/server/settings";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getT();
  return { title: (await signupsOpen()) ? t("Opret konto") : t("Kommer snart") };
}

export default async function Page() {
  const t = await getT();
  if (!(await signupsOpen())) {
    return (
      <>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-court">{t("Kommer snart")}</p>
        <h1 className="mt-2 text-3xl font-bold">{t("Vi åbner snart for nye medlemmer")}</h1>
        <p className="mt-3 text-muted">
          {t("Copenhagen Pickleball Collective er ved at blive bygget. Det er ikke muligt at oprette en profil endnu, men vi åbner snart.")}
        </p>
        <div className="mt-6 rounded-[14px] bg-court-soft p-4 text-sm">
          <p className="font-semibold">{t("Indtil da kan du")}</p>
          <ul className="mt-2 space-y-1.5">
            <li>→ <Link href="/spillesteder" className="link">{t("finde et sted at spille i Danmark")}</Link></li>
            <li>→ <Link href="/pickleball-i-tal" className="link">{t("se hvor hurtigt pickleball vokser")}</Link></li>
          </ul>
        </div>
        <p className="mt-6 text-sm text-muted">
          {t("Er du allerede medlem?")} <Link href="/login" className="link">{t("Log ind")}</Link>
        </p>
      </>
    );
  }
  return (
    <>
      <h1 className="text-3xl font-bold">{t("Opret konto")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("Bagefter kobler du din DUPR-profil til, så vi kan se, hvilke træninger du kan booke.")}</p>
      <div className="mt-6">
        <Suspense>
          <SignUpForm />
        </Suspense>
      </div>
    </>
  );
}
