import { getT } from "@/lib/i18n-react";
import { getCurrentUser, toActor } from "@/server/current-user";
import { listRemovalRequests, listVenues } from "@/server/venues";
import { VenueExplorer } from "./venue-explorer";

/** Fetching share images from club websites can take a while. */
export const maxDuration = 60;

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
    hasContact: "hasContact" in v ? !!v.hasContact : !!(v.contactName || v.contactPhone || v.contactEmail),
    image: v.imageKey ? `/api/spillesteder/billede/${v.imageKey}` : null,
    preview: v.imageKey ? null : v.previewImageUrl,
    previewIsLogo: v.previewKind === "logo",
    previewCredit: v.previewCredit,
    lat: v.lat,
    lng: v.lng,
    pending: v.status === "PENDING",
    mine: !!me && v.createdById === me.id,
  }));
  const removals = me?.role === "ADMIN" ? (await listRemovalRequests(toActor(me))).map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) : [];
  return (
    <VenueExplorer
      removals={removals}
      venues={venues}
      isAdmin={me?.role === "ADMIN"}
      loggedIn={!!me}
      uncheckedSites={me?.role === "ADMIN" ? rows.filter((v) => !v.imageKey && !v.previewCheckedAt).length : 0}
      title={t("Spil pickleball i Danmark")}
      intro={t("{a} klubber og haller i Danmark, hvor der spilles pickleball. Mangler din klub? Tilføj den selv.", {
        a: String(rows.filter((v) => v.status === "APPROVED").length),
      })}
    />
  );
}
