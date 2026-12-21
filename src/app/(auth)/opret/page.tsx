import { getT, useT } from "@/lib/i18n-react";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth-forms";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Opret konto") };
}

export default function Page() {
  const t = useT();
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
