import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { eventMediaObjectId, eventMediaStore } from "@/lib/eventMedia";
import { thumbFile } from "@/lib/mediaThumbs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request, { params }) {
  const limited = await enforceRateLimit(request, 600);
  if (limited) return limited;

  const { mediaId } = await params;
  const objectId = eventMediaObjectId(mediaId);
  if (!objectId) return new NextResponse(null, { status: 404, headers: { "cache-control": "no-store" } });

  const store = await eventMediaStore();
  const files = await store.bucket.find({ _id: objectId, "metadata.kind": "event-cover" }).limit(1).toArray();
  let file = files[0];
  if (!file) return new NextResponse(null, { status: 404, headers: { "cache-control": "no-store" } });
  // ?size=thumb: the small copy, for flyers in lists.
  if (new URL(request.url).searchParams.get("size") === "thumb") file = (await thumbFile(store, file)) || file;

  const stream = store.bucket.openDownloadStream(file._id);
  return new Response(Readable.toWeb(stream), {
    headers: {
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
      "content-type": file.contentType || "application/octet-stream",
      "content-length": String(file.length),
      "x-content-type-options": "nosniff",
    },
  });
}
