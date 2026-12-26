import { PublicLayout } from "@/components/public-layout";

export const dynamic = "force-dynamic";

/** The map is public: members see it inside the app, visitors with the visitor header. */
export default function VenuesLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout next="/spillesteder" flush>{children}</PublicLayout>;
}
