import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit, rejectBodyOverLimit, rejectCrossOrigin } from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Match from "@/models/Match";
import Swipe from "@/models/Swipe";

export const runtime = "nodejs";

// Takes back a pass, or a vibe that has not matched, so the person returns to
// the deck. A match is never undone here, so a chat cannot be lost by accident.
export async function DELETE(request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request, 8 * 1024);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 30);
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    const body = await request.json();
    const profileId = String(body.profileId || "");
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(profileId)) {
      return NextResponse.json({ error: "Choose a valid profile." }, { status: 400 });
    }

    await connectMongo();
    const userId = String(user.id);
    const matched = await Match.exists({
      $or: [
        { userProfileId: userId, vibedProfileId: profileId },
        { userProfileId: profileId, vibedProfileId: userId },
      ],
    });
    if (matched) {
      return NextResponse.json({ error: "You've already matched. Use Unvibe in Vibes instead." }, { status: 409 });
    }
    const removed = await Swipe.deleteOne({ fromProfileId: userId, toProfileId: profileId });
    if (!removed.deletedCount) return NextResponse.json({ error: "There is nothing to undo." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    logServerError("Undo swipe failed", error);
    return NextResponse.json({ error: "Could not undo that swipe." }, { status: 500 });
  }
}
