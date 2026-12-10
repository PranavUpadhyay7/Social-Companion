import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import {
  enforceRateLimit,
  rejectBodyOverLimit,
  rejectCrossOrigin,
} from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import Conversation from "@/models/Conversation";
import Message from "@/models/Message";
import { logServerError } from "@/lib/securityLog";
import { serializeMessage } from "@/lib/chat";
import { parseMessage } from "@/lib/chatAttachments.mjs";
import { myNights } from "@/lib/clubbersData";

export const runtime = "nodejs";

async function getConversation(conversationId, currentUserId) {
  if (!mongoose.isValidObjectId(conversationId)) return null;
  return Conversation.findOne({
    _id: conversationId,
    participantIds: currentUserId,
  });
}

export async function GET(request, { params }) {
  const limited = await enforceRateLimit(request, 100);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  await connectMongo();
  const { conversationId } = await params;
  const conversation = await getConversation(conversationId, user.id);
  if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

  const before = new URL(request.url).searchParams.get("before");
  const filter = { conversationId: conversation._id };
  if (before && mongoose.isValidObjectId(before)) filter._id = { $lt: before };
  const messages = await Message.find(filter)
    .sort({ _id: -1 })
    .limit(50)
    .lean();
  return NextResponse.json({
    messages: messages.reverse().map((message) => serializeMessage(message, user.id)),
  });
}

export async function POST(request, { params }) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request, 8 * 1024);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 30);
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const { conversationId } = await params;
    const body = await request.json();
    await connectMongo();
    // A party or meeting point can only use a party on my plans.
    const nights = body?.kind === "party" || body?.kind === "meet" ? await myNights(user.id) : new Map();
    const parsed = parseMessage(body, nights);
    if (parsed.error) return NextResponse.json({ error: parsed.error }, { status: 400 });

    const conversation = await getConversation(conversationId, user.id);
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });

    const message = await Message.create({
      conversationId: conversation._id,
      senderProfileId: user.id,
      body: parsed.text,
      kind: parsed.kind,
      data: parsed.data,
      readAt: new Date(),
    });
    conversation.lastMessageText = parsed.text;
    conversation.lastMessageAt = message.createdAt;
    await conversation.save();

    return NextResponse.json(
      {
        message: serializeMessage(message.toObject(), user.id),
      },
      { status: 201 },
    );
  } catch (error) {
    logServerError("Send message failed", error);
    return NextResponse.json({ error: "Message could not be sent." }, { status: 500 });
  }
}
