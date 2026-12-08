import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit, rejectBodyOverLimit, rejectCrossOrigin } from "@/lib/apiSecurity";
import { getSessionUser } from "@/lib/session";
import { evaluateEventRisk } from "@/lib/riskRules";
import Event from "@/models/Event";
import PromoterProfile from "@/models/PromoterProfile";

import { getAccessContext, hasRole } from "@/lib/access";
import { todayISO } from "@/lib/eventDates";

// The only states an owner may set by hand. Everything else comes from the
// venue and the platform review, so an owner cannot skip verification.
const OWNER_STATES = new Set(["Draft", "Cancelled", "Completed"]);
// The venue and platform steps can be clicked through by the owner only in a
// demo build; in production they belong to the venue and to a platform admin.
const demoMode = () => process.env.ENABLE_DEMO_DATA === "true";

export async function PATCH(request, { params }) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;
  const sizeError = rejectBodyOverLimit(request, 32 * 1024);
  if (sizeError) return sizeError;
  const limited = await enforceRateLimit(request, 30);
  if (limited) return limited;
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const eventId = Number((await params).eventId);
  if (!Number.isSafeInteger(eventId)) return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send a JSON body." }, { status: 400 });
  }
  await connectMongo();
  // venueContact is private (select: false) but needed to request confirmation.
  const event = await Event.findOne({ eventId, ownerProfileId: String(user.id) }).select("+venueContact");
  if (!event) return NextResponse.json({ error: "Event not found or not owned by you." }, { status: 404 });
  const access = await getAccessContext();
  const admin = hasRole(access, "platform_admin");

  if ((body.action === "demo_venue_response" && !demoMode()) || (body.action === "demo_platform_review" && !demoMode() && !admin)) {
    return NextResponse.json({ error: "The venue and the platform team confirm events." }, { status: 403 });
  }

  if (body.action === "request_venue_confirmation") {
    if (!event.exactVenueAddress || !event.venueContact) {
      return NextResponse.json({ error: "Exact venue and venue contact are required." }, { status: 400 });
    }
    event.venueConfirmation = { state: "requested", requestedAt: new Date(), respondedAt: null, responseMode: "internal_demo", responseNote: "" };
    event.status = "Venue Confirmation Pending";
  } else if (body.action === "demo_venue_response") {
    if (event.venueConfirmation?.state !== "requested") {
      return NextResponse.json({ error: "Venue confirmation has not been requested." }, { status: 409 });
    }
    const approved = body.decision === "approve";
    event.venueConfirmation = {
      ...event.venueConfirmation,
      state: approved ? "approved" : "disputed",
      respondedAt: new Date(),
      responseMode: "internal_demo",
      responseNote: String(body.note || "").trim().slice(0, 1000),
    };
    event.status = approved ? "Verification Pending" : "Changes Required";
    event.guestListSettings.enabled = false;
  } else if (body.action === "demo_platform_review") {
    if (event.venueConfirmation?.state !== "approved") {
      return NextResponse.json({ error: "An approved venue response is required before platform review." }, { status: 409 });
    }
    event.status = "Venue Confirmed";
    event.guestListSettings.enabled = true;
  } else if (body.action === "publish") {
    // Publishing needs both the venue's approval and the platform review.
    if (event.venueConfirmation?.state !== "approved" || event.status !== "Venue Confirmed") {
      return NextResponse.json({ error: "The event can be published after the venue confirms it and the platform review is done." }, { status: 409 });
    }
    event.status = "Published";
    event.guestListSettings.enabled = true;
  } else if (body.action === "update_guest_list") {
    if (event.venueConfirmation?.state !== "approved") {
      return NextResponse.json({ error: "Guest-list actions unlock after venue approval." }, { status: 409 });
    }
    const closesAt = body.closesAt ? new Date(body.closesAt) : null;
    if (closesAt && Number.isNaN(closesAt.getTime())) {
      return NextResponse.json({ error: "Choose a valid closing time." }, { status: 400 });
    }
    event.guestListSettings = {
      enabled: true,
      capacity: Math.max(1, Math.min(Number(body.capacity) || event.capacity, event.capacity)),
      closesAt,
      entryType: new Set(["Free", "Payment Required", "Invite Only"]).has(body.entryType) ? body.entryType : "Free",
      plusOneAllowance: Math.max(0, Math.min(Number(body.plusOneAllowance) || 0, 5)),
      entryInstructions: String(body.entryInstructions || "").trim().slice(0, 1000),
      referralCode: event.guestListSettings.referralCode || `${event.eventId}-${String(user.id).slice(-6)}`,
    };
  } else if (OWNER_STATES.has(body.status)) {
    // Completed counts towards the public "events hosted" record, so only a
    // published event whose night has passed can be marked completed.
    if (body.status === "Completed" && (event.status !== "Published" || event.dateISO >= todayISO())) {
      return NextResponse.json({ error: "Only a published event whose date has passed can be marked completed." }, { status: 409 });
    }
    // A published or completed event can be cancelled, but not quietly turned back into a draft.
    if (body.status === "Draft" && !["Draft", "Changes Required", "Verification Pending"].includes(event.status)) {
      return NextResponse.json({ error: "This event can no longer go back to a draft." }, { status: 409 });
    }
    if (event.status === "Completed") {
      return NextResponse.json({ error: "A completed event cannot be changed." }, { status: 409 });
    }
    event.status = body.status;
    if (body.status !== "Completed") event.guestListSettings.enabled = false;
  } else {
    return NextResponse.json({ error: "Unsupported event action." }, { status: 400 });
  }
  await event.save();
  const promoter = await PromoterProfile.findOne({ ownerProfileId: String(user.id) }).lean();
  const flags = await evaluateEventRisk(event, promoter);
  return NextResponse.json({
    event: {
      eventId: event.eventId,
      status: event.status,
      venueConfirmation: event.venueConfirmation,
      guestListSettings: event.guestListSettings,
    },
    riskReview: flags.length ? { flagged: true, rules: flags.map((flag) => flag.rule), label: "Deterministic review rules" } : { flagged: false },
  });
}
