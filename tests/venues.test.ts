import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { venue } from "@/db/schema";
import { listVenues, reviewVenue, submitVenue } from "@/server/venues";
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
});
