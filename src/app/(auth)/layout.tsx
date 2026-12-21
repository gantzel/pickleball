import Link from "next/link";
import { redirect } from "next/navigation";
import { CourtArt } from "@/components/court-art";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside aria-hidden="true" className="relative hidden overflow-hidden bg-court lg:block">
        <p className="absolute left-16 right-16 top-16 z-10 max-w-md font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-white">
          Træn med spillere på dit niveau. Din DUPR-rating viser vejen.
        </p>
        <CourtArt className="absolute left-1/2 top-[22%] aspect-square w-[max(70dvh,min(100%,95dvh))] -translate-x-1/2" />
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/login" className="self-start rounded-md"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
        <Link href="/privatliv" className="link self-start text-sm">Privatliv og data</Link>
      </main>
    </div>
  );
}
