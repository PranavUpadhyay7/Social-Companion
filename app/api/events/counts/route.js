import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import GuestEntry from "@/models/GuestEntry";
import Profile from "@/models/Profile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public headline numbers for the event cards. Counts only, no names, so it is
// safe without login. The people lists stay behind /api/events/[eventId]/attendees.
export async function GET(request) {
  const limited = await enforceRateLimit(request, 60);
  if (limited) return limited;

  try {
    await connectMongo();
    const [interestedRows, goingRows] = await Promise.all([
      Profile.aggregate([
        { $unwind: "$events" },
        { $match: { "events.status": "interested" } },
        { $group: { _id: "$events.eventId", count: { $sum: 1 } } },
      ]),
      GuestEntry.aggregate([
        {
          $match: {
            userProfileId: { $ne: "" },
            $or: [{ paymentStatus: "Paid" }, { status: { $in: ["Confirmed", "Checked In"] } }],
          },
        },
        { $group: { _id: { eventId: "$eventId", user: "$userProfileId" } } },
        { $group: { _id: "$_id.eventId", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {};
    for (const row of interestedRows) counts[row._id] = { ...(counts[row._id] || {}), interested: row.count };
    for (const row of goingRows) counts[row._id] = { ...(counts[row._id] || {}), going: row.count };
    return NextResponse.json({ counts });
  } catch {
    return NextResponse.json({ counts: {} });
  }
}
