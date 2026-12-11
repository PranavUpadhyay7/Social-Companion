import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit, rejectBodyOverLimit, rejectCrossOrigin } from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Conversation from "@/models/Conversation";
import Message from "@/models/Message";

export const runtime = "nodejs";

// Opening a chat marks what the other person sent as read.
export async function POST(request, { params }) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request, 1024);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 120);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  try {
    await connectMongo();
    const { conversationId } = await params;
    if (!mongoose.isValidObjectId(conversationId)) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const conversation = await Conversation.findOne({ _id: conversationId, participantIds: String(user.id) }).select("_id").lean();
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    await Message.updateMany(
      { conversationId: conversation._id, senderProfileId: { $ne: String(user.id) }, readAt: null },
      { $set: { readAt: new Date() } },
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    logServerError("Marking a chat as read failed", error);
    return NextResponse.json({ error: "Could not mark this chat as read." }, { status: 500 });
  }
}
