import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { seedTrialData, serializeConversations } from "@/lib/chat";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { partySnapshot } from "@/lib/chatAttachments.mjs";
import { myNights } from "@/lib/clubbersData";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const limited = await enforceRateLimit(request, 80);
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    await connectMongo();
    await seedTrialData(user);
    const cursor = new Date().toISOString();
    return NextResponse.json({
      cursor,
      conversations: await serializeConversations(user.id),
      // My parties, for sharing one or setting a meeting point in a chat.
      nights: [...(await myNights(user.id)).values()].map(partySnapshot),
    });
  } catch (error) {
    logServerError("Chat bootstrap failed", error);
    return NextResponse.json(
      { error: "Chat is temporarily unavailable." },
      { status: 503 },
    );
  }
}
