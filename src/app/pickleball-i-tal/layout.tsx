import { PublicLayout } from "@/components/public-layout";

export const dynamic = "force-dynamic";

/** Public, unlisted page: members see it inside the app, visitors with the visitor header. */
export default function StatsLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout next="/pickleball-i-tal">{children}</PublicLayout>;
}
