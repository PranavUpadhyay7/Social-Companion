import { NextResponse } from "next/server";
import { events } from "@/data/events";
import { connectMongo } from "@/lib/mongodb";
import {
  enforceRateLimit,
  rejectBodyOverLimit,
  rejectCrossOrigin,
} from "@/lib/apiSecurity";
import { getAuthenticatedProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import Event from "@/models/Event";
import GuestEntry from "@/models/GuestEntry";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serializeActivity(profile) {
  return Object.fromEntries(
    (profile.events || []).map((entry) => [String(entry.eventId), entry.status]),
  );
}

export async function GET(request) {
  const limited = await enforceRateLimit(request, 80);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    await connectMongo();
    const profile = await getAuthenticatedProfile(user);
    return NextResponse.json({ activity: serializeActivity(profile) });
  } catch (error) {
    logServerError("Event activity load failed", error);
    return NextResponse.json({ error: "Event choices could not be loaded." }, { status: 500 });
  }
}

export async function PATCH(request) {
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
    const body = await request.json();
    const eventId = Number(body.eventId);
    const status = body.status;
    if (!Number.isSafeInteger(eventId) || eventId <= 0) {
      return NextResponse.json({ error: "Choose a valid event." }, { status: 400 });
    }
    if (!new Set(["interested", "going", "none"]).has(status)) {
      return NextResponse.json({ error: "Choose interested, going or none." }, { status: 400 });
    }

    await connectMongo();
    const isBundledEvent = events.some((event) => event.id === eventId);
    const isUploadedEvent = isBundledEvent
      ? false
      : Boolean(await Event.exists({ eventId, status: { $in: ["Published", "published"] } }));
    if (!isBundledEvent && !isUploadedEvent) {
      return NextResponse.json({ error: "Choose a valid event." }, { status: 400 });
    }

    // "Going" is a trusted attendance state. A browser click must never be
    // able to impersonate a completed booking or an approved guest pass.
    if (status === "going") {
      const confirmedEntry = await GuestEntry.exists({
        eventId,
        userProfileId: String(user.id),
        $or: [
          { paymentStatus: "Paid" },
          { status: { $in: ["Confirmed", "Checked In"] } },
        ],
      });
      if (!confirmedEntry) {
        return NextResponse.json(
          { error: "Going unlocks after your ticket or guest-list place is confirmed." },
          { status: 409 },
        );
      }
    }

    const profile = await getAuthenticatedProfile(user);
    const current = (profile.events || []).find((entry) => entry.eventId === eventId)?.status;
    // "Going" comes from a confirmed booking, so a click can't undo or downgrade it.
    if (current === "going" && status !== "going") {
      return NextResponse.json(
        { error: "You're confirmed as going. Manage this from your ticket or guest-list entry." },
        { status: 409 },
      );
    }
    profile.events = (profile.events || []).filter((entry) => entry.eventId !== eventId);
    // "none" removes the choice (for example, taking back "Interested").
    if (status !== "none") profile.events.push({ eventId, status });
    await profile.save();

    return NextResponse.json({ activity: serializeActivity(profile) });
  } catch (error) {
    logServerError("Event activity update failed", error);
    return NextResponse.json({ error: "Event choice could not be saved." }, { status: 500 });
  }
}
