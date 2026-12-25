import { and, asc, desc, eq, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { venue, venueRemovalRequest } from "@/db/schema";
import { DomainError } from "@/lib/errors";
import { requireAdmin, type Actor } from "./actor";
import { audit } from "./audit";
import { Effects } from "./effects";
import { sendMail } from "./mailer";
import { notifyAdmins } from "./notify";
import { previewFor } from "./link-preview";
import { deleteAvatarFile, processCover } from "./uploads";

export type VenueRow = typeof venue.$inferSelect;

/** Approved places for everyone; admins also see suggestions waiting for review, members their own. */
export async function listVenues(actor: Actor | null) {
  if (!actor) {
    // Visitors who aren't logged in: approved places only, without contact persons.
    const rows = await db.select().from(venue).where(eq(venue.status, "APPROVED")).orderBy(asc(venue.name));
    return rows.map((r) => ({ ...r, hasContact: !!(r.contactName || r.contactPhone || r.contactEmail), contactName: null, contactPhone: null, contactEmail: null }));
  }
  const visible =
    actor.role === "ADMIN"
      ? or(eq(venue.status, "APPROVED"), eq(venue.status, "PENDING"))
      : or(eq(venue.status, "APPROVED"), and(eq(venue.status, "PENDING"), eq(venue.createdById, actor.id)));
  return db.select().from(venue).where(visible).orderBy(asc(venue.name));
}

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

const venueInput = z.object({
  name: z.string().trim().min(2, "Navn skal være mindst 2 tegn").max(100, "Navnet er for langt"),
  city: optional(80),
  address: optional(160),
  website: optional(300).refine((v) => !v || /^https?:\/\/\S+\.\S+/.test(v), "Hjemmeside skal starte med https://"),
  description: optional(600),
  contactName: optional(80),
  contactPhone: optional(30).refine((v) => !v || /^[+\d][\d\s-]{5,}$/.test(v), "Telefonnummeret ser forkert ud"),
  contactEmail: optional(120).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Skriv en gyldig e-mailadresse."),
  lat: z.coerce.number().min(54.4, "Vælg et sted i Danmark på kortet").max(57.9, "Vælg et sted i Danmark på kortet"),
  lng: z.coerce.number().min(7.9, "Vælg et sted i Danmark på kortet").max(15.3, "Vælg et sted i Danmark på kortet"),
});

/** A member suggests a place (waits for an admin); an admin adds it directly. */
/**
 * Anyone can suggest a place, also visitors who aren't logged in (actor null). Suggestions wait
 * for an admin; admins' own places go straight on the map.
 */
export async function submitVenue(actor: Actor | null, raw: unknown, image?: Buffer) {
  const honeypot = (raw as { company?: unknown } | null)?.company;
  if (typeof honeypot === "string" && honeypot.trim()) return { id: "", status: "PENDING" as const }; // bot
  const parsed = venueInput.safeParse(raw);
  if (!parsed.success) throw new DomainError("VALIDATION", parsed.error.issues[0]?.message ?? "Ugyldige oplysninger");
  const v = parsed.data;
  const status = actor?.role === "ADMIN" ? "APPROVED" : "PENDING";
  if (!actor) {
    // Keep a flood of anonymous suggestions out.
    const [{ n }] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(venue)
      .where(and(eq(venue.status, "PENDING"), isNull(venue.createdById), sql`${venue.createdAt} > now() - interval '1 day'`));
    if (n >= 30) throw new DomainError("RATE_LIMITED", "Der er kommet mange forslag i dag. Prøv igen i morgen.");
  }
  const imageKey = image?.length ? await processCover(image) : null;
  const preview = await previewFor(v.website, { lat: v.lat, lng: v.lng });
  const [row] = await db
    .insert(venue)
    .values({ ...v, imageKey, previewImageUrl: preview?.url ?? null, previewKind: preview?.kind ?? null, previewCredit: preview?.credit ?? null, previewCheckedAt: new Date(), status, createdById: actor?.id ?? null })
    .returning({ id: venue.id });
  await audit(db, { actorId: actor?.id ?? null, action: "venue.submit", targetType: "venue", targetId: row.id, metadata: { name: v.name, status } });
  if (status === "PENDING") {
    const effects = new Effects();
    await db.transaction((tx) =>
      notifyAdmins(tx, effects, {
        type: "ADMIN_VENUE_PENDING",
        title: "Nyt spillested foreslået",
        body: actor
          ? `${v.name} er foreslået til kortet over spillesteder. Godkend eller afvis det på kortet.`
          : `${v.name} er foreslået til kortet over spillesteder af en besøgende, der ikke er logget ind. Godkend eller afvis det på kortet.`,
        link: "/spillesteder",
      }),
    );
    await effects.flush();
  }
  return { id: row.id, status };
}

export async function reviewVenue(actor: Actor, id: string, approve: boolean) {
  requireAdmin(actor);
  const [row] = await db.update(venue).set({ status: approve ? "APPROVED" : "REJECTED", updatedAt: new Date() }).where(eq(venue.id, id)).returning({ id: venue.id, name: venue.name });
  if (!row) throw new DomainError("NOT_FOUND", "Spillestedet findes ikke.");
  await audit(db, { actorId: actor.id, action: approve ? "venue.approve" : "venue.reject", targetType: "venue", targetId: id, metadata: { name: row.name } });
}

/** Admins set or remove a place's photo (null removes it). */
export async function setVenueImage(actor: Actor, id: string, image: Buffer | null) {
  requireAdmin(actor);
  const [old] = await db.select({ imageKey: venue.imageKey }).from(venue).where(eq(venue.id, id));
  if (!old) throw new DomainError("NOT_FOUND", "Spillestedet findes ikke.");
  const key = image ? await processCover(image) : null;
  await db.update(venue).set({ imageKey: key, updatedAt: new Date() }).where(eq(venue.id, id));
  if (old.imageKey) await deleteAvatarFile(old.imageKey);
  await audit(db, { actorId: actor.id, action: "venue.image", targetType: "venue", targetId: id });
}

/** Whether a stored photo may be shown to visitors who aren't logged in. */
export async function isPublicVenueImage(key: string) {
  const [row] = await db.select({ id: venue.id }).from(venue).where(and(eq(venue.imageKey, key), eq(venue.status, "APPROVED")));
  return !!row;
}

export async function deleteVenue(actor: Actor, id: string) {
  requireAdmin(actor);
  const [row] = await db.delete(venue).where(eq(venue.id, id)).returning({ name: venue.name, imageKey: venue.imageKey });
  if (!row) throw new DomainError("NOT_FOUND", "Spillestedet findes ikke.");
  if (row.imageKey) await deleteAvatarFile(row.imageKey);
  await audit(db, { actorId: actor.id, action: "venue.delete", targetType: "venue", targetId: id, metadata: { name: row.name } });
}

/**
 * Looks up the share image on the websites of places not checked yet, a batch at
 * a time (the function has a time limit). Returns how many are left to check.
 */
export async function fetchVenuePreviews(actor: Actor | null, batch = 12) {
  if (actor) requireAdmin(actor);
  const todo = await db
    .select({ id: venue.id, website: venue.website, lat: venue.lat, lng: venue.lng })
    .from(venue)
    .where(and(isNull(venue.imageKey), isNull(venue.previewCheckedAt)))
    .limit(batch);
  let found = 0;
  await Promise.all(
    todo.map(async (v) => {
      const p = await previewFor(v.website, { lat: v.lat, lng: v.lng });
      if (p) found++;
      await db.update(venue).set({ previewImageUrl: p?.url ?? null, previewKind: p?.kind ?? null, previewCredit: p?.credit ?? null, previewCheckedAt: new Date() }).where(eq(venue.id, v.id));
    }),
  );
  const [{ left }] = await db.select({ left: sql<number>`count(*)::int` }).from(venue).where(and(isNull(venue.imageKey), isNull(venue.previewCheckedAt)));
  return { checked: todo.length, found, left };
}

// ─── Removal requests ────────────────────────────────────────────────────────

const removalInput = z.object({
  venueId: z.string().min(1),
  name: z.string().trim().min(2, "Skriv dit navn").max(80),
  email: z.string().trim().email("Skriv en gyldig e-mailadresse").max(120),
  reason: z.string().trim().max(600).optional().transform((v) => v || null),
  /** Honeypot: hidden field people don't see; bots fill it in. */
  website: z.string().optional(),
});

/**
 * Anyone (also visitors who aren't logged in) can ask to have a place removed.
 * Nothing is removed automatically: the admins are notified and check the request.
 */
export async function requestVenueRemoval(raw: unknown) {
  const parsed = removalInput.safeParse(raw);
  if (!parsed.success) throw new DomainError("VALIDATION", parsed.error.issues[0]?.message ?? "Ugyldige oplysninger");
  const r = parsed.data;
  if (r.website) return; // bot
  const [v] = await db.select({ id: venue.id, name: venue.name }).from(venue).where(and(eq(venue.id, r.venueId), eq(venue.status, "APPROVED")));
  if (!v) throw new DomainError("NOT_FOUND", "Spillestedet findes ikke.");
  const [{ open }] = await db
    .select({ open: sql<number>`count(*)::int` })
    .from(venueRemovalRequest)
    .where(and(eq(venueRemovalRequest.venueId, v.id), isNull(venueRemovalRequest.handledAt)));
  if (open >= 5) return; // enough already waiting for this place
  const [row] = await db.insert(venueRemovalRequest).values({ venueId: v.id, name: r.name, email: r.email.toLowerCase(), reason: r.reason }).returning({ id: venueRemovalRequest.id });
  await audit(db, { actorId: null, action: "venue.removal_request", targetType: "venue", targetId: v.id, metadata: { requestId: row.id } });
  const effects = new Effects();
  await db.transaction((tx) =>
    notifyAdmins(tx, effects, {
      type: "ADMIN_VENUE_REMOVAL",
      title: "Anmodning om at fjerne et spillested",
      body: `${r.name} (${r.email}) beder om at få ${v.name} fjernet fra kortet.${r.reason ? ` Begrundelse: ${r.reason}` : ""} Tjek at det er en rigtig person, og fjern eller afvis det på kortet.`,
      link: "/spillesteder",
    }),
  );
  await effects.flush();
}

export async function listRemovalRequests(actor: Actor) {
  requireAdmin(actor);
  return db
    .select({
      id: venueRemovalRequest.id,
      venueId: venueRemovalRequest.venueId,
      venueName: venue.name,
      name: venueRemovalRequest.name,
      email: venueRemovalRequest.email,
      reason: venueRemovalRequest.reason,
      createdAt: venueRemovalRequest.createdAt,
    })
    .from(venueRemovalRequest)
    .innerJoin(venue, eq(venue.id, venueRemovalRequest.venueId))
    .where(isNull(venueRemovalRequest.handledAt))
    .orderBy(desc(venueRemovalRequest.createdAt));
}

/** Admin decision: remove the place (and tell the person who asked) or reject the request. */
export async function handleRemovalRequest(actor: Actor, id: string, remove: boolean) {
  requireAdmin(actor);
  const [req] = await db
    .select({ venueId: venueRemovalRequest.venueId, email: venueRemovalRequest.email, name: venueRemovalRequest.name, venueName: venue.name })
    .from(venueRemovalRequest)
    .innerJoin(venue, eq(venue.id, venueRemovalRequest.venueId))
    .where(and(eq(venueRemovalRequest.id, id), isNull(venueRemovalRequest.handledAt)));
  if (!req) throw new DomainError("NOT_FOUND", "Anmodningen findes ikke længere.");
  if (remove) {
    await deleteVenue(actor, req.venueId); // cascades the requests
    await sendMail({
      to: req.email,
      subject: `${req.venueName} er fjernet fra kortet`,
      text: `Hej ${req.name}\n\n${req.venueName} er nu fjernet fra kortet over spillesteder på Copenhagen Pickleball Collective, som du bad om.\n\nVenlig hilsen\nCopenhagen Pickleball Collective`,
    });
  } else {
    await db.update(venueRemovalRequest).set({ handledAt: new Date() }).where(eq(venueRemovalRequest.id, id));
    await audit(db, { actorId: actor.id, action: "venue.removal_reject", targetType: "venue", targetId: req.venueId });
  }
}
