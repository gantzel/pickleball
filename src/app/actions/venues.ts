"use server";

import { revalidatePath } from "next/cache";
import { toActionResult, type ActionResult } from "@/lib/errors";
import { requireAdminUser, requireUser, toActor } from "@/server/current-user";
import { deleteVenue, reviewVenue, submitVenue } from "@/server/venues";

const FIELDS = ["name", "city", "address", "website", "description", "contactName", "contactPhone", "contactEmail", "lat", "lng"] as const;

export async function submitVenueAction(_prev: ActionResult<{ status: string }> | null, form: FormData): Promise<ActionResult<{ status: string }>> {
  const actor = toActor(await requireUser());
  const input = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
  const res = await toActionResult(
    () => submitVenue(actor, input),
    actor.role === "ADMIN" ? "Spillestedet er tilføjet til kortet." : "Tak! Spillestedet vises på kortet, når en administrator har godkendt det.",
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
