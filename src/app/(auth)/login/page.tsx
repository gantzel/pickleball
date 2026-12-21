import { getT, useT } from "@/lib/i18n-react";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Log ind") };
}

export default function Page() {
  const t = useT();
  return (
    <>
      <h1 className="text-3xl font-bold">{t("Log ind")}</h1>
      <p className="mb-6 mt-2 text-muted">{t("Book træninger, der passer til din DUPR-rating.")}</p>
      <div className="mt-6">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </>
  );
}
