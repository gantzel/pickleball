import { describe, expect, it } from "vitest";
import { findLogo, findShareImage, shareImageFor } from "@/server/link-preview";

describe("link preview", () => {
  const base = new URL("https://klub.dk/pickleball/");
  it("reads og:image in either attribute order and resolves relative URLs", () => {
    expect(findShareImage('<meta property="og:image" content="https://klub.dk/a.jpg">', base)).toBe("https://klub.dk/a.jpg");
    expect(findShareImage("<meta content='/img/b.png' property='og:image' />", base)).toBe("https://klub.dk/img/b.png");
    expect(findShareImage('<meta name="twitter:image" content="https://cdn.klub.dk/c.jpg">', base)).toBe("https://cdn.klub.dk/c.jpg");
  });
  it("ignores pages without a share image and asks for http images over https", () => {
    expect(findShareImage("<title>Klub</title>", base)).toBeNull();
    expect(findShareImage('<meta property="og:image" content="http://klub.dk/a.jpg">', base)).toBe("https://klub.dk/a.jpg");
  });
  it("finds a large icon or og:logo as the site's logo", () => {
    expect(findLogo('<link rel="apple-touch-icon" href="/apple.png"><link rel="icon" href="/f.ico">', base)).toBe("https://klub.dk/apple.png");
    expect(findLogo('<link rel="icon" sizes="32x32" href="/s.png"><link rel="icon" sizes="192x192" href="/l.png">', base)).toBe("https://klub.dk/l.png");
    expect(findLogo('<link rel="icon" sizes="32x32" href="/s.png">', base)).toBeNull();
  });
  it("refuses private addresses and other schemes", async () => {
    expect(await shareImageFor("http://127.0.0.1/admin")).toBeNull();
    expect(await shareImageFor("http://localhost:3000/")).toBeNull();
    expect(await shareImageFor("file:///etc/passwd")).toBeNull();
    expect(await shareImageFor("https://www.facebook.com/groups/123")).toBeNull();
  });
});
