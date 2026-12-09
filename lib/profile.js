import Profile from "@/models/Profile";
import { seedTrialData } from "@/lib/chat";
import { DEHRADUN_AREAS } from "@/lib/areas.mjs";
import { cleanExtras, extrasOf } from "@/lib/profileFields.mjs";

export async function getAuthenticatedProfile(user) {
  await seedTrialData(user);
  return Profile.findOne({ profileId: String(user.id) });
}

export function serializeProfile(profile) {
  const media = (profile.media || []).map((item) => ({
    id: item.mediaId,
    type: item.type,
    src: item.src,
    name: item.alt || "Profile upload",
    duration: item.duration || null,
  }));
  const featuredMedia =
    media.find(
      (item) =>
        item.id === profile.featuredMediaId && item.type === "image",
    ) || media.find((item) => item.type === "image");
  const orderedMedia = featuredMedia
    ? [featuredMedia, ...media.filter((item) => item.id !== featuredMedia.id)]
    : media;

  return {
    name: profile.name,
    // Empty until the member enters it, so the editor never pre-fills an age for them.
    age: profile.age || "",
    gender: profile.gender || "Prefer not to say",
    pronouns: profile.pronouns || "",
    city: profile.city || "Mumbai",
    area: profile.area || "",
    bio: profile.bio || "",
    favoriteSong: profile.favoriteSong || "",
    partyGenres:
      profile.partyGenres || (profile.music || []).filter(Boolean).join(", "),
    nightlifeStyle: profile.nightlifeStyle || profile.vibe || "",
    showInClubbers: profile.showInClubbers !== false,
    showNightsOut: profile.showNightsOut !== false,
    ...extrasOf(profile),
    featuredMediaId: featuredMedia?.id || "",
    featuredImage: featuredMedia?.src || profile.image || "",
    media: orderedMedia,
  };
}

function cleanText(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function validateProfileUpdate(body) {
  const age = Number(body.age);
  const profile = {
    name: cleanText(body.name, 60),
    age,
    gender: cleanText(body.gender, 40),
    pronouns: cleanText(body.pronouns, 30),
    city: cleanText(body.city, 100),
    bio: cleanText(body.bio, 500),
    favoriteSong: cleanText(body.favoriteSong, 120),
    partyGenres: cleanText(body.partyGenres, 180),
    nightlifeStyle: cleanText(body.nightlifeStyle, 180),
    featuredMediaId: cleanText(body.featuredMediaId, 120),
  };

  if (!profile.name || !profile.city || !profile.bio) {
    return { error: "Name, city and bio are required." };
  }
  if (!Number.isInteger(age) || age < 18 || age > 99) {
    return { error: "Age must be between 18 and 99." };
  }

  // Only editors that show the area field send it; others leave it untouched.
  if (body.area !== undefined) {
    const area = cleanText(body.area, 60);
    if (area && !DEHRADUN_AREAS.includes(area)) return { error: "Choose an area from the list." };
    profile.area = area;
  }

  // The optional basics and prompts, when sent.
  const { extras, error } = cleanExtras(body);
  if (error) return { error };
  Object.assign(profile, extras);

  // Likewise for the Clubbers visibility switch.
  if (typeof body.showInClubbers === "boolean") profile.showInClubbers = body.showInClubbers;
  if (typeof body.showNightsOut === "boolean") profile.showNightsOut = body.showNightsOut;

  return { profile };
}
