import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { serializeMessage } from "@/lib/chat";
import { sinceCursor } from "@/lib/chatCursor";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Conversation from "@/models/Conversation";
import Message from "@/models/Message";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_NEW_MESSAGES = 200;

// The cheap check behind an open chat: which conversations exist, plus any
// messages since the last check. When nothing changed it costs one query.
export async function GET(request) {
  const limited = await enforceRateLimit(request, 80);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const since = sinceCursor(new URL(request.url).searchParams.get("after"));
  if (!since) return NextResponse.json({ error: "A valid cursor is required." }, { status: 400 });

  try {
    await connectMongo();
    const cursor = new Date().toISOString();
    const conversations = await Conversation.find({ participantIds: user.id })
      .select({ lastMessageAt: 1 })
      .sort({ lastMessageAt: -1, createdAt: -1 })
      .limit(50)
      .lean();
    const changed = conversations.filter((conversation) => conversation.lastMessageAt > since);
    const messages = changed.length
      ? await Message.find({ conversationId: { $in: changed.map((conversation) => conversation._id) }, createdAt: { $gt: since } })
          .sort({ createdAt: -1 })
          .limit(MAX_NEW_MESSAGES + 1)
          .lean()
      : [];

    return NextResponse.json({
      cursor,
      // Too much to patch in: the client reloads everything instead.
      reload: messages.length > MAX_NEW_MESSAGES,
      conversationIds: conversations.map((conversation) => conversation._id.toString()),
      messages: messages.reverse().map((message) => ({
        conversationId: message.conversationId.toString(),
        ...serializeMessage(message, user.id),
      })),
    });
  } catch (error) {
    logServerError("Chat updates failed", error);
    return NextResponse.json({ error: "Chat is temporarily unavailable." }, { status: 503 });
  }
}
