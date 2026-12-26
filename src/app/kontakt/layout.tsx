import { PublicLayout } from "@/components/public-layout";

export const dynamic = "force-dynamic";

export default function TextPageLayout({ children }: { children: React.ReactNode }) {
  return <PublicLayout narrow>{children}</PublicLayout>;
}
