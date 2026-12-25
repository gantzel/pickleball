import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notification, venue, venueRemovalRequest } from "@/db/schema";
import { handleRemovalRequest, listRemovalRequests, listVenues, requestVenueRemoval, reviewVenue, submitVenue } from "@/server/venues";
import { makeUser, resetDb } from "./helpers";

describe("venues", () => {
  beforeEach(resetDb);

  it("member suggestions wait for an admin; admins add directly", async () => {
    const m = await makeUser("MEMBER");
    const a = await makeUser("ADMIN");
    const before = (await listVenues(a)).length;
    const s = await submitVenue(m, { name: "Testklubben", city: "Odense", address: "", website: "https://test.dk", description: "", lat: "55.4", lng: "10.4" });
    expect(s.status).toBe("PENDING");
    const other = await makeUser("MEMBER");
    expect((await listVenues(other)).some((v) => v.id === s.id)).toBe(false);
    expect((await listVenues(m)).some((v) => v.id === s.id)).toBe(true);
    await reviewVenue(a, s.id, true);
    expect((await listVenues(other)).some((v) => v.id === s.id)).toBe(true);
    const d = await submitVenue(a, { name: "Adminhal", city: "", address: "", website: "", description: "", lat: "56", lng: "10" });
    expect(d.status).toBe("APPROVED");
    expect((await listVenues(a)).length).toBe(before + 2);
  });

  it("rejects places outside Denmark and bad links", async () => {
    const m = await makeUser("MEMBER");
    await expect(submitVenue(m, { name: "Berlin", lat: "52.5", lng: "13.4" })).rejects.toThrow(/Danmark/);
    await expect(submitVenue(m, { name: "Klub", website: "javascript:alert(1)", lat: "55.4", lng: "10.4" })).rejects.toThrow(/https/);
  });

  it("members cannot review", async () => {
    const m = await makeUser("MEMBER");
    const [row] = await db.insert(venue).values({ name: "Hal", lat: 55.5, lng: 10.5, status: "APPROVED" }).returning();
    await expect(reviewVenue(m, row.id, false)).rejects.toThrow();
    const [after] = await db.select().from(venue).where(eq(venue.id, row.id));
    expect(after.status).toBe("APPROVED");
  });

  it("visitors see approved places without contact persons", async () => {
    await db.insert(venue).values([
      { name: "Åben hal", lat: 55.5, lng: 10.5, status: "APPROVED", contactName: "Kim", contactPhone: "12345678" },
      { name: "Forslag", lat: 55.6, lng: 10.6, status: "PENDING" },
    ]);
    const rows = await listVenues(null);
    expect(rows.map((r) => r.name)).toEqual(["Åben hal"]);
    expect(rows[0].contactName).toBeNull();
    expect(rows[0].contactPhone).toBeNull();
  });

  it("removal requests go to the admins and remove nothing by themselves", async () => {
    const a = await makeUser("ADMIN");
    const [row] = await db.insert(venue).values({ name: "Fjernhallen", lat: 55.5, lng: 10.5, status: "APPROVED" }).returning();
    await requestVenueRemoval({ venueId: row.id, name: "Ole Hansen", email: "Ole@Klub.dk", reason: "Vi er stoppet" });
    expect((await db.select().from(venue).where(eq(venue.id, row.id))).length).toBe(1);
    const reqs = await listRemovalRequests(a);
    expect(reqs).toHaveLength(1);
    expect(reqs[0]).toMatchObject({ venueName: "Fjernhallen", email: "ole@klub.dk" });
    const notes = await db.select().from(notification).where(eq(notification.userId, a.id));
    expect(notes.some((n) => n.type === "ADMIN_VENUE_REMOVAL")).toBe(true);

    // Honeypot filled in: silently ignored.
    await requestVenueRemoval({ venueId: row.id, name: "Bot", email: "bot@x.dk", website: "spam" });
    expect(await listRemovalRequests(a)).toHaveLength(1);

    const m = await makeUser("MEMBER");
    await expect(handleRemovalRequest(m, reqs[0].id, true)).rejects.toThrow();
    await handleRemovalRequest(a, reqs[0].id, true);
    expect(await db.select().from(venue).where(eq(venue.id, row.id))).toHaveLength(0);
    expect(await db.select().from(venueRemovalRequest)).toHaveLength(0);
  });

  it("a rejected removal request keeps the place", async () => {
    const a = await makeUser("ADMIN");
    const [row] = await db.insert(venue).values({ name: "Bliverhallen", lat: 55.5, lng: 10.5, status: "APPROVED" }).returning();
    await requestVenueRemoval({ venueId: row.id, name: "Konkurrent", email: "k@k.dk" });
    const [r] = await listRemovalRequests(a);
    await handleRemovalRequest(a, r.id, false);
    expect(await listRemovalRequests(a)).toHaveLength(0);
    expect(await db.select().from(venue).where(eq(venue.id, row.id))).toHaveLength(1);
    await expect(requestVenueRemoval({ venueId: row.id, name: "Xavier", email: "ikke-en-mail" })).rejects.toThrow(/e-mail/);
  });

  it("visitors who aren't logged in can suggest a place; it waits for an admin", async () => {
    const a = await makeUser("ADMIN");
    const s = await submitVenue(null, { name: "Besøgshallen", city: "Vejle", lat: "55.7", lng: "9.5" });
    expect(s.status).toBe("PENDING");
    expect((await listVenues(null)).some((v) => v.id === s.id)).toBe(false);
    expect((await listVenues(a)).some((v) => v.id === s.id)).toBe(true);
    const bot = await submitVenue(null, { name: "Spam", lat: "55.7", lng: "9.5", company: "x" });
    expect(bot.id).toBe("");
  });
});

