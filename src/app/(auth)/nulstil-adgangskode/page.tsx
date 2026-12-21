import { getT, useT } from "@/lib/i18n-react";
import { Suspense } from "react";
import { ResetForm } from "@/components/auth-forms";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Vælg ny adgangskode") };
}

export default function Page() {
  const t = useT();
  return (
    <>
      <h1 className="text-3xl font-bold">{t("Vælg ny adgangskode")}</h1>
      
      <div className="mt-6">
        <Suspense>
          <ResetForm />
        </Suspense>
      </div>
    </>
  );
}
