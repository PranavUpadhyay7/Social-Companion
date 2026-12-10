import { keepsTheirVibe } from "@/lib/demoPeople.mjs";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { seedTrialData, serializeConversations } from "@/lib/chat";
import {
  enforceRateLimit,
  rejectBodyOverLimit,
  rejectCrossOrigin,
} from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import Block from "@/models/Block";
import Conversation from "@/models/Conversation";
import Match from "@/models/Match";
import Message from "@/models/Message";
import Profile from "@/models/Profile";
import Swipe from "@/models/Swipe";
import { logServerError } from "@/lib/securityLog";
import { passEntry, PASSES_KEPT } from "@/lib/passes.mjs";
import { TABS } from "@/lib/deck.mjs";

export const runtime = "nodejs";

export async function POST(request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 120);
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const profileId = String(body.profileId || "");
    const eventName = String(body.eventName || "").trim().slice(0, 140);
    const decision = body.decision === "pass" ? "pass" : "like";
    // The party and tab the swipe was made on; a pass counts only there.
    const eventId = Number.isSafeInteger(body.eventId) ? body.eventId : null;
    const tab = TABS.includes(body.tab) ? body.tab : "";
    const city = String(body.city || "").trim().slice(0, 80);
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(profileId) || !eventName) {
      return NextResponse.json({ error: "A valid profile and event are required." }, { status: 400 });
    }

    await connectMongo();
    await seedTrialData(user);
    if (profileId === String(user.id) || !(await Profile.exists({ profileId }))) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const blocked = await Block.exists({
      $or: [
        { blockerProfileId: String(user.id), blockedProfileId: profileId },
        { blockerProfileId: profileId, blockedProfileId: String(user.id) },
      ],
    });
    if (blocked) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const update = { $set: { decision, eventName } };
    if (decision === "pass") {
      update.$push = { passes: { $each: [passEntry({ event: { id: eventId, name: eventName, city }, tab })], $slice: -PASSES_KEPT } };
    }
    await Swipe.findOneAndUpdate({ fromProfileId: user.id, toProfileId: profileId }, update, { upsert: true, returnDocument: "after" });
    if (decision === "pass") {
      return NextResponse.json({ matched: false }, { status: 202 });
    }
    const reciprocal = await Swipe.exists({
      fromProfileId: profileId,
      toProfileId: user.id,
      decision: "like",
    });
    if (!reciprocal) {
      return NextResponse.json({ matched: false }, { status: 202 });
    }

    const match = await Match.findOneAndUpdate(
      { userProfileId: user.id, vibedProfileId: profileId },
      { $setOnInsert: { userProfileId: user.id, vibedProfileId: profileId, eventName } },
      { upsert: true, returnDocument: "after" },
    );
    await Conversation.findOneAndUpdate(
      { matchId: match._id },
      {
        $setOnInsert: {
          matchId: match._id,
          participantIds: [user.id, profileId],
          eventName,
        },
      },
      { upsert: true, returnDocument: "after" },
    );

    const conversations = await serializeConversations(user.id);
    return NextResponse.json(
      { matched: true, conversation: conversations.find((item) => item.profileId === profileId) },
      { status: 201 },
    );
  } catch (error) {
    logServerError("Create match failed", error);
    return NextResponse.json({ error: "Could not save this vibe." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 20);
  if (limited) return limited;

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const profileId = String(body.profileId || "");
    if (!/^[a-zA-Z0-9_-]{1,120}$/.test(profileId)) {
      return NextResponse.json({ error: "Choose a valid profile." }, { status: 400 });
    }

    await connectMongo();
    // This also marks the one-time sample conversation as seeded so removing
    // it does not cause the demo bootstrap to recreate the connection.
    await seedTrialData(user);
    const pair = {
      $or: [
        { userProfileId: user.id, vibedProfileId: profileId },
        { userProfileId: profileId, vibedProfileId: user.id },
      ],
    };
    const matches = await Match.find(pair).select({ _id: 1 }).lean();
    // A pair can have more than one match or chat record (an older sample, or a
    // removal that stopped half way). Unvibing clears all of them, so the person
    // does not come back when someone else is removed.
    const conversations = await Conversation.find({
      $or: [{ matchId: { $in: matches.map((item) => item._id) } }, { participantIds: { $all: [String(user.id), profileId] } }],
    })
      .select({ _id: 1 })
      .lean();
    const conversationIds = conversations.map((conversation) => conversation._id);
    if (conversationIds.length) {
      await Message.deleteMany({ conversationId: { $in: conversationIds } });
      await Conversation.deleteMany({ _id: { $in: conversationIds } });
    }
    await Match.deleteMany(pair);
    // Their vibe goes (demo people keep theirs). Mine becomes a pass that counts everywhere, so they come
    // back as a second look after the cooldown, not straight away.
    if (!keepsTheirVibe(profileId, process.env.ENABLE_DEMO_DATA === "true")) {
      await Swipe.deleteOne({ fromProfileId: profileId, toProfileId: user.id });
    }
    await Swipe.findOneAndUpdate(
      { fromProfileId: user.id, toProfileId: profileId },
      { $set: { decision: "pass" }, $push: { passes: { $each: [passEntry({ event: null, tab: "" })], $slice: -PASSES_KEPT } } },
      { upsert: true },
    );

    return NextResponse.json({
      ok: true,
      conversations: await serializeConversations(user.id),
    });
  } catch (error) {
    logServerError("Remove vibe failed", error);
    return NextResponse.json({ error: "Could not remove this vibe." }, { status: 500 });
  }
}
