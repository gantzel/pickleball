"use server";

import { revalidatePath } from "next/cache";
import { checkVenueLinks, markLinkOk, type LinkProblem } from "@/server/link-check";
import { toActionResult, type ActionResult } from "@/lib/errors";
import { getCurrentUser, requireAdminUser, toActor } from "@/server/current-user";
import { deleteVenue, fetchVenuePreviews, handleRemovalRequest, requestVenueRemoval, reviewVenue, setVenueImage, submitVenue } from "@/server/venues";

const FIELDS = ["name", "city", "address", "website", "description", "contactName", "contactPhone", "contactEmail", "lat", "lng", "company"] as const;

export async function submitVenueAction(_prev: ActionResult<{ status: string }> | null, form: FormData): Promise<ActionResult<{ status: string }>> {
  const me = await getCurrentUser();
  const actor = me ? toActor(me) : null;
  const input = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
  const file = form.get("image");
  const image = file instanceof File && file.size > 0 ? Buffer.from(await file.arrayBuffer()) : undefined;
  const res = await toActionResult(
    () => submitVenue(actor, input, image),
    actor?.role === "ADMIN" ? "Spillestedet er tilføjet til kortet." : "Tak! Spillestedet vises på kortet, når en administrator har godkendt det.",
  );
  if (res.ok) revalidatePath("/spillesteder");
  return res;
}

export async function reviewVenueAction(id: string, approve: boolean): Promise<ActionResult<void>> {
  const actor = toActor(await requireAdminUser());
  const res = await toActionResult(() => reviewVenue(actor, id, approve), approve ? "Godkendt og vist på kortet." : "Afvist.");
  revalidatePath("/spillesteder");
  return res;
}

export async function deleteVenueAction(id: string): Promise<ActionResult<void>> {
  const actor = toActor(await requireAdminUser());
  const res = await toActionResult(() => deleteVenue(actor, id), "Spillestedet er fjernet.");
  revalidatePath("/spillesteder");
  return res;
}

export async function setVenueImageAction(form: FormData): Promise<ActionResult<void>> {
  const actor = toActor(await requireAdminUser());
  const id = String(form.get("id") ?? "");
  const file = form.get("image");
  const image = form.get("remove") === "1" ? null : file instanceof File && file.size > 0 ? Buffer.from(await file.arrayBuffer()) : null;
  const res = await toActionResult(() => setVenueImage(actor, id, image), image ? "Billedet er gemt." : "Billedet er fjernet.");
  revalidatePath("/spillesteder");
  return res;
}

export async function fetchVenuePreviewsAction(): Promise<ActionResult<{ left: number }>> {
  const actor = toActor(await requireAdminUser());
  let found = 0;
  const res = await toActionResult(async () => {
    const r = await fetchVenuePreviews(actor);
    found = r.found;
    return { left: r.left };
  });
  revalidatePath("/spillesteder");
  if (res.ok && res.data) res.message = `${found} billeder fundet. ${res.data.left} hjemmesider mangler at blive tjekket.`;
  return res;
}

export async function requestVenueRemovalAction(_prev: ActionResult<void> | null, form: FormData): Promise<ActionResult<void>> {
  const input = Object.fromEntries(["venueId", "name", "email", "reason", "website"].map((f) => [f, String(form.get(f) ?? "")]));
  return toActionResult(() => requestVenueRemoval(input), "Tak. Vi har modtaget din anmodning og fjerner stedet, når vi har tjekket den.");
}

export async function handleRemovalRequestAction(id: string, remove: boolean): Promise<ActionResult<void>> {
  const actor = toActor(await requireAdminUser());
  const res = await toActionResult(() => handleRemovalRequest(actor, id, remove), remove ? "Spillestedet er fjernet, og personen har fået besked." : "Anmodningen er afvist.");
  revalidatePath("/spillesteder");
  return res;
}

export async function checkVenueLinksAction(): Promise<ActionResult<{ checked: number; problems: LinkProblem[] }>> {
  const actor = toActor(await requireAdminUser());
  return toActionResult(() => checkVenueLinks(actor));
}

export async function markLinkOkAction(id: string): Promise<ActionResult<void>> {
  const actor = toActor(await requireAdminUser());
  return toActionResult(() => markLinkOk(actor, id), "Linket er markeret som OK.");
}
