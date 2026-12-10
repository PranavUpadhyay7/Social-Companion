// What the Clubbers routes read from the database, in one place so the same
// access, block and "Going" rules apply to every view.
import { events as sampleEvents } from "@/data/events";
import { clubbers as demoClubbers, demoNightsOut } from "@/data/clubbers";
import { nightDate, shortVenue, startTime, viewerNights, visibleNights } from "@/lib/deck.mjs";
import { nightsOutBand, RECENT_DAYS } from "@/lib/nightsOut.mjs";
import { distanceBetween } from "@/lib/areas.mjs";
import { extrasOf } from "@/lib/profileFields.mjs";
import { todayISO } from "@/lib/eventDates";
import Block from "@/models/Block";
import Event from "@/models/Event";
import GuestEntry from "@/models/GuestEntry";
import Match from "@/models/Match";
import Profile from "@/models/Profile";
import Swipe from "@/models/Swipe";

export const PROFILE_FIELDS = "profileId name age gender pronouns city area image media featuredMediaId bio music partyGenres favoriteSong nightlifeStyle vibe interests events work hometown languages drinks smokes prompts showNightsOut cardChangedAt cardChange";
// The same rule the rest of the app uses for "Going": a paid or confirmed entry.
const CONFIRMED = [{ paymentStatus: "Paid" }, { status: { $in: ["Confirmed", "Checked In"] } }];

export async function loadEvents() {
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
export function verifiedEvents(profile, confirmed, isDemo) {
  const result = new Map();
  for (const entry of profile.events || []) {
    if (entry.status === "interested" || isDemo) result.set(entry.eventId, entry.status);
  }
  for (const eventId of confirmed.get(profile.profileId) || []) result.set(eventId, "going");
  return [...result].map(([eventId, status]) => ({ eventId, status }));
}

export async function confirmedByProfile(filter) {
  const entries = await GuestEntry.find({ ...filter, $or: CONFIRMED }).select("userProfileId eventId").lean();
  const map = new Map();
  for (const entry of entries) {
    if (!entry.userProfileId) continue;
    if (!map.has(entry.userProfileId)) map.set(entry.userProfileId, []);
    map.get(entry.userProfileId).push(entry.eventId);
  }
  return map;
}

export function uploadsOf(profile) {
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

export const otherSide = (match, id) => (match.userProfileId === id ? match.vibedProfileId : match.userProfileId);

// Everything about the signed-in member that decides who they may see.
export async function loadViewer(viewerId) {
  const [viewer, eventsById, myConfirmed, myMatches, swipes, blocks] = await Promise.all([
    Profile.findOne({ profileId: viewerId }).select(PROFILE_FIELDS).lean(),
    loadEvents(),
    confirmedByProfile({ userProfileId: viewerId }),
    Match.find({ $or: [{ userProfileId: viewerId }, { vibedProfileId: viewerId }] }).select("userProfileId vibedProfileId").lean(),
    Swipe.find({ fromProfileId: viewerId }).select("toProfileId decision passes createdAt updatedAt").lean(),
    Block.find({ $or: [{ blockerProfileId: viewerId }, { blockedProfileId: viewerId }] }).select("blockerProfileId blockedProfileId").lean(),
  ]);
  const mine = { ...viewer, events: verifiedEvents(viewer, myConfirmed, false) };
  return {
    viewer,
    mine,
    eventsById,
    nights: viewerNights(mine.events, eventsById, todayISO()),
    hidden: new Set(blocks.map((block) => (block.blockerProfileId === viewerId ? block.blockedProfileId : block.blockerProfileId))),
    matched: new Set(myMatches.map((match) => otherSide(match, viewerId))),
    swipes: new Map(swipes.map((swipe) => [swipe.toProfileId, swipe.decision])),
    // The whole record, for the pass rules in lib/passes.mjs.
    records: new Map(swipes.map((swipe) => [swipe.toProfileId, swipe])),
  };
}

// The upcoming parties on my plans, by id: the only ones I can share in a chat.
export async function myNights(viewerId) {
  const [viewer, eventsById, confirmed] = await Promise.all([
    Profile.findOne({ profileId: viewerId }).select("profileId events").lean(),
    loadEvents(),
    confirmedByProfile({ userProfileId: viewerId }),
  ]);
  if (!viewer) return new Map();
  const nights = viewerNights(verifiedEvents(viewer, confirmed, false), eventsById, todayISO());
  return new Map(nights.map((night) => [night.id, night]));
}

export const viewerSummary = (viewer) => ({ name: viewer.name, image: uploadsOf(viewer).find((item) => item.type === "photo")?.url || "" });

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The people going to, or interested in, any of these events, plus everyone
// whose profile is in `city` when one is given, ready to show. Anyone in
// "excluded" is left out, as are profiles hidden from Clubbers and profiles
// without an age, a photo and a bio.
export async function loadPeople({ context, eventIds, excluded, city = "" }) {
  const { viewer, hidden, matched } = context;
  const confirmed = await confirmedByProfile({ eventId: { $in: eventIds }, userProfileId: { $nin: ["", ...excluded] } });
  const linked = [{ "events.eventId": { $in: eventIds } }, { profileId: { $in: [...confirmed.keys()] } }];
  const home = String(city).trim();
  if (home) linked.push({ city: { $regex: `^\\s*${escapeRegex(home)}\\s*$`, $options: "i" } });
  const profiles = await Profile.find({
    profileId: { $nin: excluded },
    showInClubbers: { $ne: false },
    // Only members who have entered their own age (18+) are shown.
    age: { $gte: 18 },
    $or: linked,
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

  const demoIds = new Set(process.env.ENABLE_DEMO_DATA === "true" ? demoClubbers.map((item) => item.id) : []);
  // Members who turned "Show that I go out" off are never counted.
  const counts = await checkInCounts(profiles.filter((profile) => profile.showNightsOut !== false).map((profile) => profile.profileId));
  const nightsOutOf = (profile) => {
    if (profile.showNightsOut === false) return null;
    // Demo people have no real check-ins, so sample ones are used.
    return nightsOutBand(demoIds.has(profile.profileId) ? demoNightsOut[profile.profileId] : counts.get(profile.profileId));
  };
  return profiles
    .map((profile) => {
      const uploads = uploadsOf(profile);
      return {
        id: profile.profileId,
        name: profile.name,
        age: profile.age || null,
        gender: profile.gender || "",
        pronouns: profile.pronouns || "",
        city: profile.city || "",
        area: profile.area || "",
        distanceKm: distanceBetween(viewer.area, profile.area),
        sameArea: Boolean(viewer.area) && viewer.area === profile.area,
        image: uploads.find((item) => item.type === "photo")?.url || "",
        uploads,
        bio: profile.bio || "",
        music: profile.music || [],
        partyGenres: profile.partyGenres || "",
        favoriteSong: profile.favoriteSong || "",
        vibe: profile.nightlifeStyle || profile.vibe || "",
        interests: profile.interests || [],
        ...extrasOf(profile),
        events: verifiedEvents(profile, confirmed, demoIds.has(profile.profileId)),
        mutualCount: mutual.get(profile.profileId)?.size || 0,
        // A band such as "Out most weekends", or null. Never the count itself.
        nightsOut: nightsOutOf(profile),
        // Server only: when a photo or prompt was last added.
        cardChange: profile.cardChangedAt ? { at: profile.cardChangedAt, kind: profile.cardChange || "photo" } : null,
      };
    })
    .filter((person) => person.image && person.bio);
}

// A person's event ids turned into the upcoming nights the viewer may see:
// shared ones, plus `keep` (see visibleNights).
export const withNights = (person, { eventsById, today, viewerEvents, keep = [] }) => ({
  ...person,
  events: visibleNights(person.events, { eventsById, today, mine: new Map(viewerEvents.map((entry) => [entry.eventId, entry.status])), keep }),
});

// Parties checked in at with a SceneMates pass, per member: ever, and lately.
async function checkInCounts(ids) {
  if (!ids.length) return new Map();
  const since = new Date(Date.now() - RECENT_DAYS * 86400000);
  const rows = await GuestEntry.aggregate([
    { $match: { userProfileId: { $in: ids }, checkInStatus: "Checked In" } },
    // One party counts once, however many entries it has.
    { $group: { _id: { person: "$userProfileId", event: "$eventId" }, at: { $max: "$checkedInAt" } } },
    { $group: { _id: "$_id.person", total: { $sum: 1 }, recent: { $sum: { $cond: [{ $gte: ["$at", since] }, 1, 0] } } } },
  ]);
  return new Map(rows.map((row) => [row._id, { total: row.total, recent: row.recent }]));
}
