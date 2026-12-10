import { clubbers, connections } from "@/data/clubbers";
import { currentUserProfile } from "@/data/currentUserProfile";
import { withPhotos } from "@/lib/demoPhotos";
import { confirmedByProfile, loadEvents, verifiedEvents } from "@/lib/clubbersData";
import { todayISO } from "@/lib/eventDates";
import Match from "@/models/Match";
import Conversation from "@/models/Conversation";
import GuestEntry from "@/models/GuestEntry";
import Message from "@/models/Message";
import Profile from "@/models/Profile";
import Swipe from "@/models/Swipe";

const profileFields = {
  profileId: 1,
  name: 1,
  image: 1,
  city: 1,
  age: 1,
  compatibility: 1,
  events: 1,
};

function profileMedia(media = []) {
  return media.slice(0, 5).map((item) => ({
    mediaId: item.mediaId || item.id,
    type: item.type,
    src: item.src,
    alt: item.alt || item.name,
    duration: item.duration,
  }));
}

// A page load calls this from several requests at once; they share one run so
// nothing is seeded twice.
const seeding = new Map();

export async function seedTrialData(currentUser) {
  if (!currentUser?.id) throw new Error("An authenticated user is required.");
  const key = String(currentUser.id);
  if (!seeding.has(key)) seeding.set(key, seed(currentUser).finally(() => seeding.delete(key)));
  return seeding.get(key);
}

async function seed(currentUser) {

  const currentUserId = String(currentUser.id);
  const demo = process.env.ENABLE_DEMO_DATA === "true";
  // A real account starts with only what Google gave us: no age, bio or stock
  // photo is made up for it, so it stays out of Clubbers until the member fills
  // in their own profile (see loadPeople).
  const googlePhoto = currentUser.image
    ? [{ mediaId: "google-profile", type: "image", src: currentUser.image, alt: `${currentUser.name || "Member"}'s profile photo` }]
    : [];
  const starter = demo
    ? null
    : {
        profileId: currentUserId,
        isCurrentUser: true,
        name: currentUser.name || "SceneMates member",
        image: currentUser.image || "",
        media: googlePhoto,
        featuredMediaId: currentUser.image ? "google-profile" : "",
      };
  const own = await Profile.updateOne(
    { profileId: currentUserId },
    {
      $setOnInsert: starter || {
        profileId: currentUserId,
        isCurrentUser: true,
        ...currentUserProfile,
        name: currentUser.name || currentUserProfile.name,
        image: currentUser.image || currentUserProfile.media?.[0]?.src || "",
        media: currentUser.image
          ? [
              {
                mediaId: "google-profile",
                type: "image",
                src: currentUser.image,
                alt: `${currentUser.name || "Member"}'s profile photo`,
              },
            ]
          : profileMedia(currentUserProfile.media),
        featuredMediaId: currentUser.image
          ? "google-profile"
          : currentUserProfile.featuredMediaId || currentUserProfile.media?.[0]?.id || "",
        music: currentUserProfile.partyGenres
          ? currentUserProfile.partyGenres.split(",").map((item) => item.trim())
          : [],
      },
    },
    { upsert: true },
  );

  // Seed demo people only when a developer opts into demo data.
  // Production and normal local accounts must never acquire fake matches.
  if (!demo) return;

  await Profile.bulkWrite(
    clubbers.map(withPhotos).map((clubber) => ({
      updateOne: {
        filter: { profileId: clubber.id },
        update: {
          $set: {
            profileId: clubber.id,
            name: clubber.name,
            age: clubber.age,
            gender: clubber.gender,
            pronouns: clubber.pronouns,
            city: clubber.city,
            area: clubber.area,
            image: clubber.image,
            media: profileMedia(clubber.media),
            featuredMediaId: clubber.media[0].id,
            bio: clubber.bio,
            music: clubber.music,
            events: clubber.events,
            showInClubbers: clubber.showInClubbers,
            work: clubber.work,
            hometown: clubber.hometown,
            languages: clubber.languages,
            drinks: clubber.drinks,
            smokes: clubber.smokes,
            prompts: clubber.prompts,
          },
        },
        upsert: true,
      },
    })),
  );

  await seedDemoViewer(currentUser, Boolean(own.upsertedCount));
}

// Gives a demo account its nights once: going to Saturday Tribe, interested in
// two others, and two demo people who have already vibed with it.
async function seedDemoViewer(currentUser, isNew) {
  const currentUserId = String(currentUser.id);
  const profile = await Profile.findOne({ profileId: currentUserId }).lean();
  if (!profile) return;
  if (profile.demoSeeded) {
    // Accounts seeded before the bigger cast get the extra people once.
    const level = profile.demoLevel || 0;
    if (level < 2) await seedConnections(currentUserId);
    if (level < 3) await seedLikesBack(currentUserId);
    return;
  }

  await GuestEntry.updateOne(
    { eventId: 10, userProfileId: currentUserId },
    {
      $setOnInsert: {
        eventId: 10,
        userProfileId: currentUserId,
        promoterProfileId: "demo-promoter",
        source: "platform_user",
        guestName: profile.name,
        status: "Confirmed",
      },
    },
    { upsert: true },
  );

  for (const [eventId, status] of [[10, "going"], [11, "interested"], [14, "interested"]]) {
    await Profile.updateOne({ profileId: currentUserId, "events.eventId": { $ne: eventId } }, { $push: { events: { eventId, status } } });
  }
  const changes = { demoSeeded: true };
  // A brand-new account without a Google photo gets the design's "you" portrait.
  if (isNew && !currentUser.image) {
    const you = "/images/placeholders/people/you-1.webp";
    Object.assign(changes, { image: you, featuredMediaId: "demo-you", media: [{ mediaId: "demo-you", type: "image", src: you, alt: "Your placeholder picture" }] });
  }
  if (!profile.area) changes.area = "Hathibarkala";
  if (isNew) {
    changes.partyGenres = "Techno, Melodic house, Afro house, Deep house";
    changes.music = changes.partyGenres.split(", ");
  }
  await Profile.updateOne({ profileId: currentUserId }, { $set: changes });

  for (const clubber of clubbers.filter((item) => item.willMatch)) {
    await Swipe.updateOne(
      { fromProfileId: clubber.id, toProfileId: currentUserId },
      { $setOnInsert: { fromProfileId: clubber.id, toProfileId: currentUserId, decision: "like", eventName: "Saturday Tribe" } },
      { upsert: true },
    );
  }
  await seedConnections(currentUserId);
  await seedLikesBack(currentUserId);
}

// People who already vibed with the viewer: some are waiting in Vibes with no
// message, some have a conversation going. Runs once per account, so removing
// one does not bring it back.
async function seedConnections(currentUserId) {
  // Written straight to the collection: a running dev server can still hold an
  // older Profile schema, which would silently drop the flag and re-seed on
  // every request, bringing unvibed people back.
  const claimed = await Profile.collection.updateOne({ profileId: currentUserId, demoLevel: { $ne: 2 } }, { $set: { demoLevel: 2 } });
  if (!claimed.modifiedCount) return;

  for (const clubber of clubbers.filter((item) => item.willMatch)) {
    await Swipe.updateOne(
      { fromProfileId: clubber.id, toProfileId: currentUserId },
      { $setOnInsert: { fromProfileId: clubber.id, toProfileId: currentUserId, decision: "like", eventName: "Saturday Tribe" } },
      { upsert: true },
    );
  }

  const now = Date.now();
  for (const [key, link] of Object.entries(connections)) {
    const them = `demo-${key}`;
    for (const [from, to] of [[currentUserId, them], [them, currentUserId]]) {
      await Swipe.updateOne({ fromProfileId: from, toProfileId: to }, { $setOnInsert: { fromProfileId: from, toProfileId: to, decision: "like", eventName: link.event } }, { upsert: true });
    }
    const match = await Match.findOneAndUpdate(
      { userProfileId: currentUserId, vibedProfileId: them },
      { $setOnInsert: { userProfileId: currentUserId, vibedProfileId: them, eventName: link.event } },
      { upsert: true, returnDocument: "after" },
    );
    const conversation = await Conversation.findOneAndUpdate(
      { matchId: match._id },
      { $setOnInsert: { matchId: match._id, participantIds: [currentUserId, them], eventName: link.event } },
      { upsert: true, returnDocument: "after" },
    );
    if (link.type !== "chat" || (await Message.exists({ conversationId: conversation._id }))) continue;

    // Only their newest run of messages is unread.
    let firstUnread = link.messages.length;
    if (link.unread) while (firstUnread > 0 && link.messages[firstUnread - 1][0] === "them") firstUnread -= 1;
    const docs = link.messages.map(([from, body, minutesAgo], index) => {
      const createdAt = new Date(now - minutesAgo * 60000);
      return { conversationId: conversation._id, senderProfileId: from === "me" ? currentUserId : them, body, createdAt, updatedAt: createdAt, readAt: index >= firstUnread ? null : createdAt };
    });
    await Message.collection.insertMany(docs);
    const last = docs[docs.length - 1];
    await Conversation.updateOne({ _id: conversation._id }, { $set: { lastMessageText: last.body, lastMessageAt: last.createdAt } });
  }
}

// Everyone marked willMatch vibes back, once per account (demoLevel 3). Anyone the
// account has already vibed becomes a match straight away, with no messages, so
// they wait in Vibes. Someone the account has not vibed yet just matches when it
// does. Anyone it unvibed earlier stays unmatched.
async function seedLikesBack(currentUserId) {
  const claimed = await Profile.collection.updateOne({ profileId: currentUserId, demoLevel: { $lt: 3 } }, { $set: { demoLevel: 3 } });
  if (!claimed.modifiedCount) return;

  const mine = new Set((await Swipe.find({ fromProfileId: currentUserId, decision: "like" }).select("toProfileId").lean()).map((swipe) => swipe.toProfileId));
  for (const clubber of clubbers.filter((item) => item.willMatch)) {
    await Swipe.updateOne(
      { fromProfileId: clubber.id, toProfileId: currentUserId },
      { $setOnInsert: { fromProfileId: clubber.id, toProfileId: currentUserId, decision: "like", eventName: "Saturday Tribe" } },
      { upsert: true },
    );
    if (!mine.has(clubber.id)) continue;
    const match = await Match.findOneAndUpdate(
      { userProfileId: currentUserId, vibedProfileId: clubber.id },
      { $setOnInsert: { userProfileId: currentUserId, vibedProfileId: clubber.id, eventName: "Saturday Tribe" } },
      { upsert: true, returnDocument: "after" },
    );
    await Conversation.findOneAndUpdate(
      { matchId: match._id },
      { $setOnInsert: { matchId: match._id, participantIds: [currentUserId, clubber.id], eventName: "Saturday Tribe" } },
      { upsert: true },
    );
  }
}

export function serializeMessage(message, currentUserId) {
  return {
    id: message._id.toString(),
    from: message.senderProfileId === currentUserId ? "me" : "them",
    text: message.body,
    kind: message.kind || "text",
    data: message.data || null,
    createdAt: message.createdAt.toISOString(),
    readAt: message.readAt?.toISOString() || null,
  };
}

export async function serializeConversations(currentUserId) {
  const conversations = await Conversation.find({
    participantIds: currentUserId,
  })
    .sort({ lastMessageAt: -1, createdAt: -1 })
    .limit(50)
    .lean();

  const otherIds = conversations.map((conversation) =>
    conversation.participantIds.find((id) => id !== currentUserId),
  );
  const profiles = await Profile.find(
    { profileId: { $in: otherIds } },
    profileFields,
  ).lean();
  const profileById = new Map(profiles.map((profile) => [profile.profileId, profile]));

  const conversationIds = conversations.map((conversation) => conversation._id);
  const messageGroups = conversationIds.length
    ? await Message.aggregate([
        { $match: { conversationId: { $in: conversationIds } } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: "$conversationId", messages: { $push: "$$ROOT" } } },
        { $project: { messages: { $slice: ["$messages", 50] } } },
      ])
    : [];
  const messagesByConversation = new Map(
    messageGroups.map((group) => [
      group._id.toString(),
      group.messages.reverse(),
    ]),
  );

  // The party each chat is about, with who is going. Matched by name, since a
  // match stores the party's name.
  const [eventsById, confirmed, me] = await Promise.all([
    loadEvents(),
    confirmedByProfile({ userProfileId: { $in: [currentUserId, ...otherIds.filter(Boolean)] } }),
    Profile.findOne({ profileId: currentUserId }).select("profileId events").lean(),
  ]);
  const byName = new Map([...eventsById.values()].map((event) => [String(event.name).toLowerCase(), event]));
  const today = todayISO();
  const statusIn = (profile, eventId) =>
    profile ? verifiedEvents(profile, confirmed, String(profile.profileId).startsWith("demo-")).find((entry) => entry.eventId === eventId)?.status || null : null;
  const nightOf = (name, other) => {
    const event = byName.get(String(name || "").toLowerCase());
    if (!event) return null;
    return {
      name: event.name,
      venue: event.venueShort || event.venue || "",
      dateLabel: event.dateLabel,
      time: event.time,
      past: event.dateISO < today,
      mine: statusIn(me, event.id),
      theirs: statusIn(other, event.id),
    };
  };

  return conversations.map((conversation) => {
      const otherId = conversation.participantIds.find(
        (id) => id !== currentUserId,
      );
      const profile = profileById.get(otherId);
      const messages = messagesByConversation.get(conversation._id.toString()) || [];

      return {
        id: conversation._id.toString(),
        profileId: otherId,
        name: profile?.name || "Clubber",
        image: profile?.image || "",
        city: profile?.city || "Mumbai",
        age: profile?.age || null,
        compatibility: profile?.compatibility || null,
        event: conversation.eventName,
        lastMessageAt: conversation.lastMessageAt?.toISOString() || null,
        matchedAt: conversation.createdAt?.toISOString() || null,
        night: nightOf(conversation.eventName, profile),
        messages: messages.map((message) => serializeMessage(message, currentUserId)),
      };
    });
}
