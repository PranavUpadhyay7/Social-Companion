import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { seedTrialData } from "@/lib/chat";
import { loadPeople, loadViewer, viewerSummary, withNights } from "@/lib/clubbersData";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import { buildDeck, TABS } from "@/lib/deck.mjs";
import { arrangeDecks, DAILY_NEW } from "@/lib/passes.mjs";
import Swipe from "@/models/Swipe";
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
    // demo: the end of the deck offers to reset demo swipes, for testing.
    const base = { viewer: viewerSummary(viewer), events: nights, selectedEventId: selected?.id || null, demo: process.env.ENABLE_DEMO_DATA === "true" };
    if (!selected) {
      return NextResponse.json({ ...base, decks: { same: [], interests: [], city: [] }, limit: null });
    }

    // People connected to one of my nights or to an upcoming event in the same
    // city, plus everyone who lives there (City lists them all).
    const relevant = [
      ...new Set([
        ...nights.map((night) => night.id),
        ...[...eventsById.values()].filter((event) => event.dateISO >= today && event.city === selected.city).map((event) => event.id),
      ]),
    ];
    // Passed people stay in: lib/passes.mjs decides when they come back.
    const liked = [...context.swipes].filter(([, decision]) => decision === "like").map(([id]) => id);
    const excluded = [viewerId, ...context.hidden, ...context.matched, ...liked];
    const people = await loadPeople({ context, eventIds: relevant, excluded, city: selected.city });
    const changes = new Map(people.filter((person) => person.cardChange).map((person) => [person.id, person.cardChange]));

    // New people a day are limited, except on the night of the party itself.
    const partyNight = selected.dateISO === today;
    const startOfDay = new Date(`${today}T00:00:00+05:30`);
    const newToday = partyNight ? 0 : await Swipe.countDocuments({ fromProfileId: viewerId, createdAt: { $gte: startOfDay } });
    const newLeft = partyNight ? null : Math.max(0, DAILY_NEW - newToday);

    const built = buildDeck({ viewer: mine, people, selectedId: selected.id, eventsById, today });
    const { decks, held } = arrangeDecks({ decks: built, records: context.records, changes, selected, now: Date.now(), newLeft });
    // Only plans the viewer shares, plus the party the card is about (City
    // cards are about a party the viewer is not on).
    for (const tab of TABS) {
      decks[tab] = decks[tab].map(({ cardChange, ...person }) => withNights(person, { eventsById, today, viewerEvents: mine.events, keep: person.matchEventId == null ? [] : [person.matchEventId] }));
    }
    const counts = Object.fromEntries(TABS.map((tab) => [tab, decks[tab].length]));

    const limit = { perDay: DAILY_NEW, left: newLeft, held, partyNight };
    return NextResponse.json({ ...base, decks, counts, limit });
  } catch (error) {
    logServerError("Discover clubbers failed", error);
    return NextResponse.json(
      { error: "Clubber profiles could not be loaded." },
      { status: 500 },
    );
  }
}
