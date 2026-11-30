import { db } from "@/lib/db";
import { id } from "@/lib/validation";

/** Streams a progress photo from the private bucket. Photos are never publicly addressable in storage. */
export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const parsed = id.safeParse((await ctx.params).id);
  if (!parsed.success) return new Response("Not found", { status: 404 });
  const photo = await db().get("progress_photos", parsed.data);
  const file = photo && (await db().getFile(photo.path));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.bytes as BodyInit, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Robots-Tag": "noindex",
    },
  });
}
