import { NextResponse } from "next/server";
import { events as sampleEvents } from "@/data/events";
import { clubbers as demoClubbers } from "@/data/clubbers";
import { connectMongo } from "@/lib/mongodb";
import { enforceRateLimit } from "@/lib/apiSecurity";
import { seedTrialData } from "@/lib/chat";
import { getSessionUser } from "@/lib/session";
import { logServerError } from "@/lib/securityLog";
import { buildDeck, nightDate, shortVenue, startTime, viewerNights, TABS } from "@/lib/deck.mjs";
import { distanceBetween } from "@/lib/areas.mjs";
import { todayISO } from "@/lib/eventDates";
import Block from "@/models/Block";
import Event from "@/models/Event";
import GuestEntry from "@/models/GuestEntry";
import Match from "@/models/Match";
import Profile from "@/models/Profile";
import Swipe from "@/models/Swipe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROFILE_FIELDS = "profileId name age gender pronouns city area image media featuredMediaId bio music partyGenres favoriteSong nightlifeStyle vibe interests events";
// The same rule the rest of the app uses for "Going": a paid or confirmed entry.
const CONFIRMED = [{ paymentStatus: "Paid" }, { status: { $in: ["Confirmed", "Checked In"] } }];

async function loadEvents() {
  const uploaded = await Event.find({ status: { $in: ["Published", "published"] }, dateISO: { $gte: todayISO() } })
    .select("eventId title shortTitle city venue dateISO time image")
    .limit(500)
    .lean();
  const all = [...sampleEvents, ...uploaded.map((event) => ({ ...event, id: event.eventId }))];
  return new Map(
    all.map((event) => [
      event.id,
      {
        id: event.id,
        name: event.shortTitle || event.title,
        city: event.city,
        venue: event.venue,
        venueShort: shortVenue(event.venue),
        dateISO: event.dateISO,
        dateLabel: nightDate(event.dateISO),
        time: startTime(event.time),
        image: event.image,
      },
    ]),
  );
}

// Interested comes from the profile. Going comes only from a confirmed entry
// (demo people have no entries, so their listed nights are used as they are).
function verifiedEvents(profile, confirmed, isDemo) {
  const result = new Map();
  for (const entry of profile.events || []) {
    if (entry.status === "interested" || isDemo) result.set(entry.eventId, entry.status);
  }
  for (const eventId of confirmed.get(profile.profileId) || []) result.set(eventId, "going");
  return [...result].map(([eventId, status]) => ({ eventId, status }));
}

async function confirmedByProfile(filter) {
  const entries = await GuestEntry.find({ ...filter, $or: CONFIRMED }).select("userProfileId eventId").lean();
  const map = new Map();
  for (const entry of entries) {
    if (!entry.userProfileId) continue;
    if (!map.has(entry.userProfileId)) map.set(entry.userProfileId, []);
    map.get(entry.userProfileId).push(entry.eventId);
  }
  return map;
}

function uploadsOf(profile) {
  const media = (profile.media || []).slice(0, 5).map((item) => ({
    id: item.mediaId,
    type: item.type === "video" ? "video" : "photo",
    url: item.src,
    duration: item.duration || null,
    alt: item.alt || `${profile.name}'s upload`,
  }));
  const featured = media.find((item) => item.id === profile.featuredMediaId && item.type === "photo") || media.find((item) => item.type === "photo");
  if (featured) return [featured, ...media.filter((item) => item !== featured)];
  return profile.image ? [{ id: "photo", type: "photo", url: profile.image, duration: null, alt: `${profile.name}'s photo` }, ...media] : media;
}

const otherSide = (match, id) => (match.userProfileId === id ? match.vibedProfileId : match.userProfileId);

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
    const demoIds = new Set(process.env.ENABLE_DEMO_DATA === "true" ? demoClubbers.map((item) => item.id) : []);

    const [viewer, eventsById, myConfirmed, myMatches, priorSwipes, blocks] = await Promise.all([
      Profile.findOne({ profileId: viewerId }).select(PROFILE_FIELDS).lean(),
      loadEvents(),
      confirmedByProfile({ userProfileId: viewerId }),
      Match.find({ $or: [{ userProfileId: viewerId }, { vibedProfileId: viewerId }] }).select("userProfileId vibedProfileId").lean(),
      Swipe.find({ fromProfileId: viewerId }).select("toProfileId").lean(),
      Block.find({ $or: [{ blockerProfileId: viewerId }, { blockedProfileId: viewerId }] }).select("blockerProfileId blockedProfileId").lean(),
    ]);

    const mine = { ...viewer, events: verifiedEvents(viewer, myConfirmed, false) };
    const nights = viewerNights(mine.events, eventsById, today);
    const requested = Number(new URL(request.url).searchParams.get("eventId"));
    const selected = nights.find((night) => night.id === requested) || nights[0] || null;
    const base = {
      viewer: { name: viewer.name, image: uploadsOf(viewer).find((item) => item.type === "photo")?.url || "" },
      events: nights,
      selectedEventId: selected?.id || null,
    };
    if (!selected) {
      return NextResponse.json({ ...base, decks: { same: [], interests: [], city: [] } });
    }

    const hidden = new Set(blocks.map((block) => (block.blockerProfileId === viewerId ? block.blockedProfileId : block.blockerProfileId)));
    const matched = new Set(myMatches.map((match) => otherSide(match, viewerId)));
    const excluded = [viewerId, ...hidden, ...matched, ...priorSwipes.map((swipe) => swipe.toProfileId)];

    // Only people connected to one of my nights, or to a party in the same city that night.
    const relevant = [
      ...new Set([
        ...nights.map((night) => night.id),
        ...[...eventsById.values()].filter((event) => event.dateISO === selected.dateISO && event.city === selected.city).map((event) => event.id),
      ]),
    ];
    const confirmed = await confirmedByProfile({ eventId: { $in: relevant }, userProfileId: { $nin: ["", ...excluded] } });
    const profiles = await Profile.find({
      profileId: { $nin: excluded },
      $or: [{ "events.eventId": { $in: relevant } }, { profileId: { $in: [...confirmed.keys()] } }],
    })
      .select(PROFILE_FIELDS)
      .limit(500)
      .lean();

    // Mutual vibes: people that both of us have matched with. Only a count is shared.
    const ids = profiles.map((profile) => profile.profileId);
    const circle = [...matched].filter((id) => !hidden.has(id));
    const links = circle.length
      ? await Match.find({
          $or: [
            { userProfileId: { $in: ids }, vibedProfileId: { $in: circle } },
            { vibedProfileId: { $in: ids }, userProfileId: { $in: circle } },
          ],
        }).select("userProfileId vibedProfileId").lean()
      : [];
    const mutual = new Map();
    for (const link of links) {
      for (const id of [link.userProfileId, link.vibedProfileId]) {
        if (!circle.includes(id)) mutual.set(id, (mutual.get(id) || new Set()).add(otherSide(link, id)));
      }
    }

    const people = profiles
      .map((profile) => {
        const uploads = uploadsOf(profile);
        const theirEvents = verifiedEvents(profile, confirmed, demoIds.has(profile.profileId));
        return {
          id: profile.profileId,
          name: profile.name,
          age: profile.age || null,
          gender: profile.gender || "",
          pronouns: profile.pronouns || "",
          city: profile.city || "",
          area: profile.area || "",
          distanceKm: distanceBetween(viewer.area, profile.area),
          image: uploads.find((item) => item.type === "photo")?.url || "",
          uploads,
          bio: profile.bio || "",
          music: profile.music || [],
          partyGenres: profile.partyGenres || "",
          favoriteSong: profile.favoriteSong || "",
          vibe: profile.nightlifeStyle || profile.vibe || "",
          interests: profile.interests || [],
          events: theirEvents,
          mutualCount: mutual.get(profile.profileId)?.size || 0,
        };
      })
      .filter((person) => person.image && person.bio);

    const decks = buildDeck({ viewer: mine, people, selectedId: selected.id, eventsById, today });
    for (const tab of TABS) {
      decks[tab] = decks[tab].map((person) => ({
        ...person,
        events: person.events
          .map((entry) => ({ ...eventsById.get(entry.eventId), status: entry.status }))
          .filter((night) => night.id && night.dateISO >= today),
      }));
    }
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
