import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/current-user";
import { AVATAR_KEY_RE, readAvatar } from "@/server/uploads";
import { isPublicVenueImage } from "@/server/venues";

/** Photos of places to play: public once the place is approved, otherwise only for members. */
export async function GET(_req: Request, ctx: { params: Promise<{ key: string }> }) {
  const { key } = await ctx.params;
  if (!AVATAR_KEY_RE.test(key)) return new NextResponse(null, { status: 404 });
  const isPublic = await isPublicVenueImage(key);
  if (!isPublic && !(await getCurrentUser())) return new NextResponse(null, { status: 401 });
  const buf = await readAvatar(key);
  if (!buf) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "content-type": "image/webp",
      "cache-control": `${isPublic ? "public" : "private"}, max-age=86400, immutable`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'",
    },
  });
}
