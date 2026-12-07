import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { loadViewer, uploadsOf } from "@/lib/clubbersData";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Profile from "@/models/Profile";
import Swipe from "@/models/Swipe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Everyone I have passed on, most recent first, so I can change my mind.
// Blocked, matched and hidden profiles are left out.
export async function GET(request) {
  const limited = await enforceRateLimit(request, 60);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    await connectMongo();
    const viewerId = String(user.id);
    const { hidden, matched } = await loadViewer(viewerId);
    const swipes = await Swipe.find({ fromProfileId: viewerId, decision: "pass" })
      .select("toProfileId eventName passes updatedAt")
      .sort({ updatedAt: -1 })
      .limit(200)
      .lean();
    const ids = swipes.map((swipe) => swipe.toProfileId).filter((id) => !hidden.has(id) && !matched.has(id));
    const profiles = await Profile.find({ profileId: { $in: ids }, showInClubbers: { $ne: false } })
      .select("profileId name age area image media featuredMediaId")
      .lean();
    const byId = new Map(profiles.map((profile) => [profile.profileId, profile]));

    const people = swipes.flatMap((swipe) => {
      const profile = byId.get(swipe.toProfileId);
      const image = profile && uploadsOf(profile).find((item) => item.type === "photo")?.url;
      if (!image) return [];
      const last = swipe.passes?.at(-1);
      return [{
        id: profile.profileId,
        name: profile.name,
        age: profile.age || null,
        area: profile.area || "",
        image,
        eventName: last?.eventName || swipe.eventName || "",
        passedAt: last?.at || swipe.updatedAt,
      }];
    });
    return NextResponse.json({ people });
  } catch (error) {
    logServerError("Passed list failed", error);
    return NextResponse.json({ error: "The people you passed could not be loaded." }, { status: 500 });
  }
}
