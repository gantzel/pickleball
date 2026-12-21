import { getT, useT } from "@/lib/i18n-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { env } from "@/lib/env";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Kontakt og support") };
}
export const dynamic = "force-dynamic";

/** Members' way to reach the club's own support team (also a DUPR partner requirement). */
export default function ContactPage() {
  const t = useT();
  const email = env().SUPPORT_EMAIL ?? env().MAIL_REPLY_TO;
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link href="/" className="rounded-md"><Logo /></Link>
      <h1 className="mt-8 text-3xl font-bold">{t("Kontakt og support")}</h1>
      <div className="mt-6 space-y-4 text-[1.02rem] leading-relaxed">
        <p>{t("Skriv til klubbens support, hvis du har spørgsmål om:")}</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>{t("din konto, dit medlemskab eller kontingent")}</li>
          <li>{t("bookinger, ventelister og afbud")}</li>
          <li>{t("forbindelsen til DUPR, din rating eller hvilke hold du har adgang til")}</li>
          <li>{t("uenighed om en kamp eller et resultat")}</li>
        </ul>
        {email ? (
          <p className="panel p-5">
            <span className="block text-sm text-muted">{t("E-mail")}</span>
            <a href={`mailto:${email}`} className="link text-lg font-semibold">{email}</a>
          </p>
        ) : (
          <p className="panel p-5 text-muted">{t("Klubbens support-e-mail er ikke sat op endnu. Kontakt en fra bestyrelsen.")}</p>
        )}
        <p className="text-sm text-muted">
          {t("Vi svarer normalt inden for et par dage. Spørgsmål om selve DUPR-kontoen (log ind, adgangskode, sletning af konto) håndteres af DUPR&apos;s egen support.")}
        </p>
      </div>
    </main>
  );
}
