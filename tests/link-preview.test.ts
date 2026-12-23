import { describe, expect, it } from "vitest";
import { findShareImage, shareImageFor } from "@/server/link-preview";

describe("link preview", () => {
  const base = new URL("https://klub.dk/pickleball/");
  it("reads og:image in either attribute order and resolves relative URLs", () => {
    expect(findShareImage('<meta property="og:image" content="https://klub.dk/a.jpg">', base)).toBe("https://klub.dk/a.jpg");
    expect(findShareImage("<meta content='/img/b.png' property='og:image' />", base)).toBe("https://klub.dk/img/b.png");
    expect(findShareImage('<meta name="twitter:image" content="https://cdn.klub.dk/c.jpg">', base)).toBe("https://cdn.klub.dk/c.jpg");
  });
  it("ignores pages without a share image and insecure images", () => {
    expect(findShareImage("<title>Klub</title>", base)).toBeNull();
    expect(findShareImage('<meta property="og:image" content="http://klub.dk/a.jpg">', base)).toBeNull();
  });
  it("refuses private addresses and other schemes", async () => {
    expect(await shareImageFor("http://127.0.0.1/admin")).toBeNull();
    expect(await shareImageFor("http://localhost:3000/")).toBeNull();
    expect(await shareImageFor("file:///etc/passwd")).toBeNull();
    expect(await shareImageFor("https://www.facebook.com/groups/123")).toBeNull();
  });
});
