import { clubbers } from "@/data/clubbers";
import { currentUserProfile } from "@/data/currentUserProfile";
import { withPhotos } from "@/lib/demoPhotos";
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
  const own = await Profile.updateOne(
    { profileId: currentUserId },
    {
      $setOnInsert: {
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
  if (process.env.ENABLE_DEMO_DATA !== "true") return;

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
  if (!profile || profile.demoSeeded) return;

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
}

export function serializeMessage(message, currentUserId) {
  return {
    id: message._id.toString(),
    from: message.senderProfileId === currentUserId ? "me" : "them",
    text: message.body,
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
        messages: messages.map((message) => serializeMessage(message, currentUserId)),
      };
    });
}
