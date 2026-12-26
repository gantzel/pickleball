import { getT } from "@/lib/i18n-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ResendVerification } from "@/components/auth-forms";
import { SiteHeader } from "@/components/public-layout";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  const t = await getT();
  return { title: t("Bekræft e-mail") };
}

/** Landing page for the email-verification link. On success the member is signed in and sent on. */
export default async function Confirmed({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const { error } = await searchParams;
  if (!error && (await getCurrentUser())) redirect("/profil?velkommen=1#dupr");
  return (
    <div className="flex min-h-dvh flex-col">
    <SiteHeader buttons={false} />
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 py-8">
      <div className="flex flex-1 flex-col justify-center py-10">
        <h1 className="text-3xl font-bold">{error ? t("Linket virker ikke") : t("Bekræft din e-mail")}</h1>
        <p className="mb-6 mt-2 text-muted">
          {error
            ? t("Linket er udløbet eller allerede brugt. Skriv din e-mail, så sender vi et nyt.")
            : t("Åbn linket i den mail, vi har sendt dig. Har du allerede bekræftet, kan du logge ind.")}
        </p>
        <ResendVerification />
        <p className="mt-4 text-center text-sm"><Link href="/login" className="link">{t("Gå til log ind")}</Link></p>
      </div>
    </main>
    </div>
  );
}
