import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { seedTrialData } from "@/lib/chat";
import { loadPeople, loadViewer, viewerSummary, withNights } from "@/lib/clubbersData";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import { buildDeck, TABS } from "@/lib/deck.mjs";
import { todayISO } from "@/lib/eventDates";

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
    const viewerId = String(user.id);
    const today = todayISO();
    const context = await loadViewer(viewerId);
    const { viewer, mine, eventsById, nights } = context;
    const requested = Number(new URL(request.url).searchParams.get("eventId"));
    const selected = nights.find((night) => night.id === requested) || nights[0] || null;
    const base = { viewer: viewerSummary(viewer), events: nights, selectedEventId: selected?.id || null };
    if (!selected) {
      return NextResponse.json({ ...base, decks: { same: [], interests: [], city: [] } });
    }

    // People connected to one of my nights or to an upcoming event in the same
    // city, plus everyone who lives there (City lists them all).
    const relevant = [
      ...new Set([
        ...nights.map((night) => night.id),
        ...[...eventsById.values()].filter((event) => event.dateISO >= today && event.city === selected.city).map((event) => event.id),
      ]),
    ];
    const excluded = [viewerId, ...context.hidden, ...context.matched, ...context.swipes.keys()];
    const people = await loadPeople({ context, eventIds: relevant, excluded, city: selected.city });

    const decks = buildDeck({ viewer: mine, people, selectedId: selected.id, eventsById, today });
    for (const tab of TABS) decks[tab] = decks[tab].map((person) => withNights(person, eventsById, today));
    const counts = Object.fromEntries(TABS.map((tab) => [tab, decks[tab].length]));

    return NextResponse.json({ ...base, decks, counts });
  } catch (error) {
    logServerError("Discover clubbers failed", error);
    return NextResponse.json(
      { error: "Clubber profiles could not be loaded." },
      { status: 500 },
    );
  }
}
