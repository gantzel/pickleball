import { PageHeader } from "@/components/app-shell";
import { getT } from "@/lib/i18n-react";
import { getCurrentUser, toActor } from "@/server/current-user";
import { listVenues } from "@/server/venues";
import { VenueExplorer } from "./venue-explorer";


export async function generateMetadata() {
  const t = await getT();
  return { title: t("Spillesteder") };
}

export default async function VenuesPage() {
  const me = await getCurrentUser();
  const t = await getT();
  const rows = await listVenues(me ? toActor(me) : null);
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
    mine: !!me && v.createdById === me.id,
  }));
  return (
    <>
      <PageHeader
        title={t("Spil pickleball i Danmark")}
        intro={t("Klubber og haller, hvor der spilles pickleball. Mangler din klub? Tilføj den selv.")}
      />
      <VenueExplorer venues={venues} isAdmin={me?.role === "ADMIN"} loggedIn={!!me} />
      <p className="mt-6 text-sm text-muted">{t("Listen bygger på DGI's kort over pickleball i Danmark og bliver suppleret af medlemmerne.")}</p>
    </>
  );
}
