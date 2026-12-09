import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { seedTrialData } from "@/lib/chat";
import { loadPeople, loadViewer, viewerSummary, withNights } from "@/lib/clubbersData";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import { buildLineup } from "@/lib/deck.mjs";
import { todayISO } from "@/lib/eventDates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Every party in one city on one night, with who is going and who is interested.
// The city and date come from the party asked for, or the viewer's next night.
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
    const viewerId = String(user.id);
    const today = todayISO();
    const context = await loadViewer(viewerId);
    const { viewer, mine, eventsById, nights } = context;
    const requested = eventsById.get(Number(new URL(request.url).searchParams.get("eventId")));
    // Only a city and night I have a party on can be browsed.
    const mineThatNight = requested && nights.some((night) => night.dateISO === requested.dateISO && night.city === requested.city);
    const selected = mineThatNight ? requested : nights[0] || null;
    if (!selected) {
      return NextResponse.json({ viewer: viewerSummary(viewer), selectedEventId: null, parties: [], people: {}, total: 0 });
    }

    const eventIds = [...eventsById.values()].filter((event) => event.dateISO === selected.dateISO && event.city === selected.city).map((event) => event.id);
    // Matched people have moved to Vibes and Chats; blocked people are never shown.
    const excluded = [viewerId, ...context.hidden, ...context.matched];
    const people = await loadPeople({ context, eventIds, excluded });
    // Each person's plans are cut to the ones shared with the viewer, plus the
    // parties of this night they are listed under (withNights).
    const lineup = buildLineup({ viewer: mine, people, selected, eventsById, today });

    return NextResponse.json({
      viewer: viewerSummary(viewer),
      selectedEventId: selected.id,
      city: selected.city,
      dateLabel: selected.dateLabel,
      isTonight: selected.dateISO === today,
      parties: lineup.parties,
      total: lineup.total,
      people: Object.fromEntries(lineup.people.map(({ cardChange, ...person }) => [person.id, { ...withNights(person, { eventsById, today, viewerEvents: mine.events, keep: eventIds }), swiped: context.swipes.get(person.id) || null }])),
    });
  } catch (error) {
    logServerError("Clubbers lineup failed", error);
    return NextResponse.json({ error: "Tonight's parties could not be loaded." }, { status: 500 });
  }
}
