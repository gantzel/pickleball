import Link from "next/link";
import { redirect } from "next/navigation";
import { Ball, Logo } from "@/components/logo";
import { getCurrentUser } from "@/server/current-user";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,560px)]">
      <aside aria-hidden="true" className="relative hidden overflow-hidden bg-court lg:block">
        <p className="absolute left-16 right-16 top-16 max-w-md font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-white">
          Træn med spillere på dit niveau. Din DUPR-rating viser vejen.
        </p>
        {/* A court in perspective, seen from behind the near baseline. It scales as a
            whole (never stretches) and runs off the bottom of the panel. */}
        <div className="absolute left-1/2 top-[26%] aspect-square w-[160%] -translate-x-1/2">
          <svg viewBox="0 0 1000 1000" className="h-full w-full overflow-visible" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round">
            <g strokeOpacity="0.35">
              <line x1="343.8" y1="60" x2="-1375" y2="1607" />
              <line x1="656.2" y1="60" x2="2375" y2="1607" />
              <line x1="343.8" y1="60" x2="656.2" y2="60" />
              <line x1="272.7" y1="123.9" x2="727.3" y2="123.9" strokeOpacity="0.7" />
              <line x1="105.3" y1="274.6" x2="894.7" y2="274.6" strokeOpacity="0.7" />
              <line x1="500" y1="60" x2="500" y2="123.9" />
              <line x1="500" y1="274.6" x2="500" y2="1607" />
            </g>
            <line x1="211.5" y1="179" x2="788.5" y2="179" strokeOpacity="0.75" strokeWidth="6" />
          </svg>
          <Ball className="absolute left-[63%] top-[21.3%] h-auto w-[4%] -translate-x-1/2 -translate-y-1/2" />
        </div>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Link href="/login" className="self-start rounded-md"><Logo /></Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">{children}</div>
        <Link href="/privatliv" className="link self-start text-sm">Privatliv og data</Link>
      </main>
    </div>
  );
}
