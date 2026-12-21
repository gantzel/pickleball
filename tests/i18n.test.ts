import { describe, expect, it } from "vitest";
import { en } from "@/lib/i18n-en";
import { translate } from "@/lib/i18n";

describe("translate", () => {
  it("keeps Danish as written", () => {
    expect(translate("da", "Træninger")).toBe("Træninger");
  });
  it("looks up exact English text", () => {
    expect(translate("en", "Træninger")).toBe("Trainings");
  });
  it("matches finished strings against templates and fixes decimal commas", () => {
    expect(translate("en", "Træningen kræver mindst 3,500. Din rating er 3,200, så du mangler 0,300.")).toBe(
      "The training requires at least 3.500. Your rating is 3.200, so you're 0.300 short.",
    );
  });
  it("keeps surrounding whitespace and translates Danish dates inside values", () => {
    expect(translate("en", " Årsag: Sygdom")).toBe(" Reason: Sygdom");
    expect(translate("en", "Påmindelse: Novice tirsdag 22. december kl. 19.00")).toContain("22 December");
  });
  it("leaves unknown text alone", () => {
    expect(translate("en", "Ukendt tekst")).toBe("Ukendt tekst");
  });
  it("has the same placeholders on both sides", () => {
    for (const [k, v] of Object.entries(en)) {
      const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      expect(ph(v), k).toBe(ph(k));
    }
  });
});
