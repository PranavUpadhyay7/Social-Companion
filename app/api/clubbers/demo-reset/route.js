import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit, rejectBodyOverLimit, rejectCrossOrigin } from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Match from "@/models/Match";
import Swipe from "@/models/Swipe";
import { clubbers } from "@/data/clubbers";

export const runtime = "nodejs";

// Testing only (ENABLE_DEMO_DATA): forgets my passes and vibes on demo people,
// so they all come back to the deck as new, and restores the demo people who vibe me back. Matches and chats are kept.
export async function DELETE(request) {
  if (process.env.ENABLE_DEMO_DATA !== "true") return NextResponse.json({ error: "Not found." }, { status: 404 });
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request, 1024);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 10);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    await connectMongo();
    const viewerId = String(user.id);
    const matches = await Match.find({ $or: [{ userProfileId: viewerId }, { vibedProfileId: viewerId }] }).select("userProfileId vibedProfileId").lean();
    const matched = matches.map((match) => (match.userProfileId === viewerId ? match.vibedProfileId : match.userProfileId));
    const { deletedCount } = await Swipe.deleteMany({ fromProfileId: viewerId, toProfileId: { $regex: /^demo-/, $nin: matched } });
    // Unvibing someone also removes their vibe back, so put those back: the
    // people marked willMatch like me again, and vibing them matches at once.
    await Swipe.bulkWrite(
      clubbers.filter((item) => item.willMatch).map((item) => ({
        updateOne: {
          filter: { fromProfileId: item.id, toProfileId: viewerId },
          update: { $setOnInsert: { fromProfileId: item.id, toProfileId: viewerId, decision: "like", eventName: "Saturday Tribe" } },
          upsert: true,
        },
      })),
    );
    return NextResponse.json({ ok: true, cleared: deletedCount });
  } catch (error) {
    logServerError("Demo reset failed", error);
    return NextResponse.json({ error: "Demo swipes could not be reset." }, { status: 500 });
  }
}
