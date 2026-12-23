import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app-shell";
import { getT } from "@/lib/i18n-react";
import { requireUser, toActor } from "@/server/current-user";
import { listVenues } from "@/server/venues";
import { VenueExplorer } from "./venue-explorer";

/** Until the page is ready for members it is only shown to administrators. */
const VENUES_PUBLIC = false;

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Spillesteder") };
}

export default async function VenuesPage() {
  const me = await requireUser();
  if (!VENUES_PUBLIC && me.role !== "ADMIN") notFound();
  const t = await getT();
  const rows = await listVenues(toActor(me));
  const venues = rows.map((v) => ({
    id: v.id,
    name: v.name,
    city: v.city,
    address: v.address,
    website: v.website,
    description: v.description,
    contactName: v.contactName,
    contactPhone: v.contactPhone,
    contactEmail: v.contactEmail,
    lat: v.lat,
    lng: v.lng,
    pending: v.status === "PENDING",
    mine: v.createdById === me.id,
  }));
  return (
    <>
      <PageHeader
        title={t("Spil pickleball i Danmark")}
        intro={t("Klubber og haller, hvor der spilles pickleball. Mangler din klub? Tilføj den selv.")}
      />
      {!VENUES_PUBLIC && <p className="mb-6 rounded-[12px] bg-ball-soft p-4 text-sm font-medium">{t("Kun administratorer kan se siden, indtil den bliver gjort offentlig.")}</p>}
      <VenueExplorer venues={venues} isAdmin={me.role === "ADMIN"} />
      <p className="mt-6 text-sm text-muted">{t("Listen bygger på DGI's kort over pickleball i Danmark og bliver suppleret af medlemmerne.")}</p>
    </>
  );
}
