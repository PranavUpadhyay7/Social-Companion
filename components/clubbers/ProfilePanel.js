"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Camera,
  ImagePlus,
  MapPin,
  Music2,
  Settings2,
  Star,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { currentUserProfile } from "@/data/currentUserProfile";
import OverlayPortal from "./OverlayPortal";
import { fromHeic, isHeic, PHOTO_ACCEPT, shrinkImage } from "@/lib/shrinkImage";
import { thumbOf } from "@/lib/thumb";
import { videoSeconds } from "@/lib/videoSeconds";
import { DEHRADUN_AREAS } from "@/lib/areas.mjs";
import { BasicsFields, PromptFields } from "@/components/profile/MoreAboutYou";

const fieldClass =
  "mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted hover:border-silver focus:border-silver focus:ring-2 focus:ring-silver/20";

function MediaPreview({ item, sizes = "390px", controls = true, thumb = false }) {
  if (!item) {
    return (
      <div className="flex h-full items-center justify-center text-muted">
        <Camera size={28} strokeWidth={1.5} />
      </div>
    );
  }

  if (item.type === "video") {
    return (
      <video
        src={item.src}
        controls={controls}
        muted={!controls}
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
        aria-label={item.name}
      />
    );
  }

  return (
    <Image
      src={thumb ? thumbOf(item.src) : item.src}
      alt={item.name}
      fill
      sizes={sizes}
      unoptimized={item.src.startsWith("blob:") || item.src.startsWith("/api/profile/media/")}
      className="object-cover"
    />
  );
}

export default function ProfilePanel({ open, onClose }) {
  const [profile, setProfile] = useState(currentUserProfile);
  const [draft, setDraft] = useState(currentUserProfile);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const profileOpen = open && !settingsOpen;
  const [activeMediaId, setActiveMediaId] = useState(
    currentUserProfile.featuredMediaId || currentUserProfile.media[0]?.id || null,
  );
  const [mediaError, setMediaError] = useState("");
  const [converting, setConverting] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [deletedMediaIds, setDeletedMediaIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const createdUrls = useRef(new Set());
  const reducedMotion = useReducedMotion();

  const activeMedia =
    profile.media.find((item) => item.id === activeMediaId) || profile.media[0];

  useEffect(() => {
    const urls = createdUrls.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch("/api/profile", { cache: "no-store" });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Profile could not be loaded.");
        if (!active) return;
        setProfile(payload.profile);
        setDraft(payload.profile);
        setActiveMediaId(
          payload.profile.featuredMediaId || payload.profile.media[0]?.id || null,
        );
        setProfileError("");
      } catch (error) {
        if (active) setProfileError(error.message);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const closeAll = useCallback(() => {
    setSettingsOpen(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) {
      setSettingsOpen(false);
      return undefined;
    }
    const handleKeyDown = (event) => event.key === "Escape" && closeAll();
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeAll]);

  // "Add photos" on your profile: pick photos (iPhone HEIC included) and they
  // upload straight away, one by one, without opening the editor.
  const photoInput = useRef(null);
  const [adding, setAdding] = useState(null);
  const [addError, setAddError] = useState("");
  const savedPhotos = profile.media.filter((item) => item.type === "image").length;
  const hasVideo = profile.media.some((item) => item.type === "video");
  const photoRoom = Math.max(0, Math.min(5 - profile.media.length, (hasVideo ? 3 : 5) - savedPhotos));

  const addPhotos = async (event) => {
    const picked = Array.from(event.target.files || []);
    event.target.value = "";
    if (!picked.length) return;
    setAddError("");
    if (picked.length > photoRoom) {
      setAddError(photoRoom ? `You have room for ${photoRoom} more ${photoRoom === 1 ? "photo" : "photos"}. Pick fewer, or remove one first.` : "Your profile is full. Remove a photo in Edit profile first.");
      return;
    }
    let latest = null;
    try {
      for (const [index, file] of picked.entries()) {
        setAdding({ at: index + 1, of: picked.length, step: isHeic(file) ? "Converting" : "Uploading" });
        const photo = await fromHeic(file).catch(() => {
          throw new Error(`${file.name} could not be opened. Try saving it as a JPG first.`);
        });
        if (!photo.type.startsWith("image/")) throw new Error(`${file.name} is not a photo.`);
        setAdding({ at: index + 1, of: picked.length, step: "Uploading" });
        const formData = new FormData();
        formData.set("file", await shrinkImage(photo));
        formData.set("featured", "false");
        const response = await fetch("/api/profile/media", { method: "POST", body: formData });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || (response.status === 413 ? `${file.name} is too large. Try a smaller photo.` : "The photo could not be uploaded."));
        latest = payload.profile;
        setProfile(latest);
      }
    } catch (error) {
      setAddError(error.message);
    } finally {
      setAdding(null);
      if (latest) {
        setActiveMediaId(latest.media[latest.media.length - 1]?.id || latest.featuredMediaId || null);
        window.dispatchEvent(new CustomEvent("scenemates:profile-updated", { detail: { profile: latest } }));
      }
    }
  };

  const openSettings = () => {
    setDraft(profile);
    setMediaError("");
    setProfileError("");
    setDeletedMediaIds([]);
    setSettingsOpen(true);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  };

  const handleMediaUpload = async (event) => {
    const input = event.target;
    const picked = Array.from(input.files || []);
    input.value = "";
    let files;
    try {
      if (picked.some(isHeic)) setConverting(true);
      files = await Promise.all(picked.map(fromHeic));
    } catch {
      setMediaError("This iPhone photo (HEIC) could not be opened. Try saving it as a JPG first.");
      return;
    } finally {
      setConverting(false);
    }
    files = files.filter((file) => file.type.startsWith("image/") || file.type.startsWith("video/"));

    if (!files.length) return;

    const additions = files.map((file) => {
      const src = URL.createObjectURL(file);
      createdUrls.current.add(src);
      return {
        id: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
        type: file.type.startsWith("video/") ? "video" : "image",
        src,
        name: file.name,
        file,
      };
    });
    const nextMedia = [...draft.media, ...additions];
    const photoCount = nextMedia.filter((item) => item.type === "image").length;
    const videoCount = nextMedia.filter((item) => item.type === "video").length;
    const invalidMix = videoCount > 0 && photoCount > 3;

    if (nextMedia.length > 5 || videoCount > 2 || invalidMix) {
      additions.forEach((item) => {
        URL.revokeObjectURL(item.src);
        createdUrls.current.delete(item.src);
      });
      setMediaError(
        "Use up to 5 photos, or a mixed gallery with no more than 3 photos and 2 videos.",
      );
      return;
    }

    setDraft((current) => ({
      ...current,
      media: nextMedia,
      featuredMediaId:
        current.featuredMediaId ||
        additions.find((item) => item.type === "image")?.id ||
        "",
    }));
    setMediaError("");
  };

  const removeMedia = (id) => {
    const item = draft.media.find((entry) => entry.id === id);
    if (item && !item.file) {
      setDeletedMediaIds((current) => [...new Set([...current, id])]);
    }
    if (item?.src?.startsWith("blob:")) {
      URL.revokeObjectURL(item.src);
      createdUrls.current.delete(item.src);
    }
    setDraft((current) => {
      const media = current.media.filter((entry) => entry.id !== id);
      const featuredMediaId =
        current.featuredMediaId === id
          ? media.find((entry) => entry.type === "image")?.id || ""
          : current.featuredMediaId;
      return { ...current, media, featuredMediaId };
    });
    setMediaError("");
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setProfileError("");

    try {
      for (const mediaId of deletedMediaIds) {
        const response = await fetch(`/api/profile/media/${encodeURIComponent(mediaId)}`, {
          method: "DELETE",
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Media could not be removed.");
      }

      const selectedFeatured = draft.media.find(
        (item) => item.id === draft.featuredMediaId,
      );
      const profileResponse = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...draft,
          featuredMediaId: selectedFeatured?.file ? "" : draft.featuredMediaId,
        }),
      });
      const profilePayload = await profileResponse.json();
      if (!profileResponse.ok) {
        throw new Error(profilePayload.error || "Profile could not be updated.");
      }

      let savedProfile = profilePayload.profile;
      for (const item of draft.media.filter((entry) => entry.file)) {
        const formData = new FormData();
        formData.set("file", item.type === "image" ? await shrinkImage(item.file) : item.file);
        formData.set("featured", String(item.id === draft.featuredMediaId));
        if (item.type === "video") formData.set("duration", String((await videoSeconds(item.file)) || ""));
        const response = await fetch("/api/profile/media", {
          method: "POST",
          body: formData,
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || (response.status === 413 ? `${item.name} is too large to upload. Try a smaller file.` : "Media could not be uploaded."));
        savedProfile = payload.profile;
      }

      createdUrls.current.forEach((url) => URL.revokeObjectURL(url));
      createdUrls.current.clear();
      setProfile(savedProfile);
      setDraft(savedProfile);
      setActiveMediaId(
        savedProfile.featuredMediaId || savedProfile.media[0]?.id || null,
      );
      window.dispatchEvent(
        new CustomEvent("scenemates:profile-updated", {
          detail: { profile: savedProfile },
        }),
      );
      setDeletedMediaIds([]);
      setSettingsOpen(false);
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const photoCount = draft.media.filter((item) => item.type === "image").length;
  const videoCount = draft.media.filter((item) => item.type === "video").length;

  return (
    <>
      <OverlayPortal>
        <AnimatePresence>
          {profileOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-bg/90 p-0 sm:items-center sm:p-5"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeAll();
            }}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="your-profile-title"
              initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.99 }}
              transition={{ duration: reducedMotion ? 0 : 0.22 }}
              className="relative max-h-[92dvh] w-full max-w-[880px] overflow-y-auto rounded-t-[22px] border border-line bg-surface p-4 sm:rounded-[22px] sm:p-6"
            >
              <button
                type="button"
                onClick={closeAll}
                aria-label="Close your profile"
                className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-surface/85 text-ink transition hover:text-ink"
              >
                <X size={18} />
              </button>

              <div className="grid gap-7 md:grid-cols-[0.95fr_1.05fr] md:items-start">
                <div>
                  <div className="relative mx-auto aspect-[3/4] w-full max-w-[330px] overflow-hidden rounded-2xl bg-surface">
                    <MediaPreview item={activeMedia} sizes="420px" />
                  </div>
                  <div className="mt-3 grid grid-cols-5 gap-2">
                    {Array.from({ length: 5 }).map((_, index) => {
                      const item = profile.media[index];
                      return item ? (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveMediaId(item.id)}
                          aria-label={`View ${item.name}`}
                          className={`relative aspect-[3/4] overflow-hidden rounded-xl border transition ${
                            activeMedia?.id === item.id
                              ? "border-silver"
                              : "border-line hover:border-silver"
                          }`}
                        >
                          <MediaPreview thumb item={item} sizes="80px" controls={false} />
                        </button>
                      ) : (
                        <button
                          key={`empty-${index}`}
                          type="button"
                          tabIndex={-1}
                          aria-hidden="true"
                          disabled={Boolean(adding) || !photoRoom}
                          onClick={() => photoInput.current?.click()}
                          className="flex aspect-[3/4] items-center justify-center rounded-xl border border-dashed border-line text-muted transition hover:border-silver hover:text-ink disabled:cursor-default disabled:hover:border-line disabled:hover:text-muted"
                        >
                          <Camera size={14} />
                        </button>
                      );
                    })}
                  </div>
                  <input
                    ref={photoInput}
                    type="file"
                    accept={PHOTO_ACCEPT}
                    multiple
                    onChange={addPhotos}
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <div className="mx-auto mt-3 flex w-full max-w-[330px] flex-col gap-2 md:max-w-none">
                    <button
                      type="button"
                      onClick={() => photoInput.current?.click()}
                      disabled={Boolean(adding) || !photoRoom}
                      className="flex h-11 items-center justify-center gap-2 rounded-full border border-line px-5 text-xs font-semibold text-ink transition hover:border-silver/65 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <ImagePlus size={15} />
                      {adding ? `${adding.step} ${adding.of > 1 ? `${adding.at} of ${adding.of}` : "your photo"}...` : photoRoom ? "Add photos" : "Profile full (5 of 5)"}
                    </button>
                    <p role="status" className="text-center text-xs leading-5 text-muted">
                      {adding ? "Keep this open until it finishes." : photoRoom ? `Room for ${photoRoom} more. iPhone photos work too.` : "Remove one in Edit profile to add another."}
                    </p>
                    {addError && <p role="alert" className="text-center text-xs leading-5 text-red-300">{addError}</p>}
                  </div>
                </div>

                <div className="px-1 pb-2 pt-2 md:pt-10">
                  <p className="text-xs font-medium text-silver">Your profile</p>
                  <h1
                    id="your-profile-title"
                    className="mt-3 text-4xl font-semibold tracking-[-0.055em] text-ink sm:text-5xl"
                  >
                    {[profile.name, profile.age].filter(Boolean).join(", ")}
                  </h1>
                  <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                    <MapPin size={14} /> {profile.city}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    {profile.gender} · {profile.pronouns}
                  </p>
                  <p className="mt-6 text-sm leading-7 text-ink">{profile.bio}</p>

                  <dl className="mt-7 grid gap-3 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                    <div className="rounded-xl bg-surface p-4">
                      <dt className="flex items-center gap-2 text-xs font-medium text-silver">
                        <Music2 size={14} /> On repeat
                      </dt>
                      <dd className="mt-2 text-sm leading-5 text-ink">
                        {profile.favoriteSong}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-surface p-4">
                      <dt className="flex items-center gap-2 text-xs font-medium text-silver">
                        <UserRound size={14} /> Party preferences
                      </dt>
                      <dd className="mt-2 text-sm leading-5 text-ink">
                        {profile.partyGenres}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-4 text-xs leading-5 text-muted">
                    {profile.nightlifeStyle}
                  </p>
                  <button
                    type="button"
                    onClick={openSettings}
                    className="mt-8 flex h-11 items-center gap-2 rounded-full border border-line px-5 text-xs font-semibold text-ink transition hover:border-silver/65 hover:text-ink active:scale-[0.98]"
                  >
                    <Settings2 size={15} /> Edit profile
                  </button>
                  <nav aria-label="Account" className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-line pt-5 text-[13px] text-silver">
                    <Link href="/events" className="hover:text-ink">Events</Link>
                    <Link href="/settings" className="hover:text-ink">Settings</Link>
                    <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="hover:text-ink">Log out</button>
                  </nav>
                </div>
              </div>
            </motion.section>
          </motion.div>
          )}
        </AnimatePresence>
      </OverlayPortal>

      <OverlayPortal>
        <AnimatePresence>
          {settingsOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-bg/90 p-0 sm:items-center sm:p-5"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeAll();
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="profile-settings-title"
              initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 18, scale: 0.99 }}
              transition={{ duration: reducedMotion ? 0 : 0.22 }}
              className="max-h-[92dvh] w-full max-w-[760px] overflow-y-auto rounded-t-[22px] border border-line bg-surface sm:rounded-[22px]"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/95 px-5 py-4 sm:px-7">
                <div>
                  <h2
                    id="profile-settings-title"
                    className="text-xl font-medium tracking-[-0.035em] text-ink"
                  >
                    Profile settings
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Update what other clubbers can see.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  aria-label="Close profile settings"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-silver hover:text-ink"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={saveProfile} className="space-y-8 p-5 sm:p-7">
                {profileError && (
                  <p role="alert" className="rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-xs leading-5 text-red-200">
                    {profileError}
                  </p>
                )}
                <fieldset>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <legend className="text-sm font-semibold text-ink">Profile media</legend>
                      <p className="mt-1 max-w-[52ch] text-xs leading-5 text-muted">
                        Add up to 5 photos. You can also use 2 video slots with up to 3 photos.
                        Choose one photo as featured. It appears first on your profile and in the navbar.
                      </p>
                    </div>
                    <p className="text-xs text-muted">
                      {photoCount} photos / {videoCount} videos
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {Array.from({ length: 5 }).map((_, index) => {
                      const item = draft.media[index];
                      return item ? (
                        <div
                          key={item.id}
                          className={`group relative aspect-[3/4] overflow-hidden rounded-xl border bg-surface transition ${
                            draft.featuredMediaId === item.id
                              ? "border-silver"
                              : "border-line"
                          }`}
                        >
                          <MediaPreview thumb item={item} sizes="140px" controls={false} />
                          {item.type === "image" && (
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((current) => ({
                                  ...current,
                                  featuredMediaId: item.id,
                                }))
                              }
                              aria-pressed={draft.featuredMediaId === item.id}
                              aria-label={
                                draft.featuredMediaId === item.id
                                  ? `${item.name} is your featured photo`
                                  : `Make ${item.name} your featured photo`
                              }
                              className={`absolute inset-x-2 bottom-2 flex min-h-9 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold shadow-[0_5px_16px_rgba(0,0,0,0.3)] transition active:scale-[0.97] ${
                                draft.featuredMediaId === item.id
                                  ? "bg-silver text-bg"
                                  : "bg-surface/90 text-ink hover:bg-ink hover:text-bg"
                              }`}
                            >
                              <Star
                                size={12}
                                fill={
                                  draft.featuredMediaId === item.id
                                    ? "currentColor"
                                    : "none"
                                }
                              />
                              {draft.featuredMediaId === item.id
                                ? "Featured"
                                : "Feature"}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeMedia(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-surface/90 text-ink opacity-100 transition hover:bg-red-950 hover:text-red-100 active:scale-[0.96] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ) : (
                        <label
                          key={`upload-slot-${index}`}
                          className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface text-center text-xs text-muted transition hover:border-silver/70 hover:bg-silver/[0.06] hover:text-ink active:scale-[0.98]"
                        >
                          <Upload size={18} />
                          Add media
                          <span className="text-xs text-muted">Slot {index + 1}</span>
                          <input
                            type="file"
                            accept={`${PHOTO_ACCEPT},video/mp4,video/webm`}
                            multiple
                            onChange={handleMediaUpload}
                            className="sr-only"
                          />
                        </label>
                      );
                    })}
                  </div>
                  {converting && (
                    <p role="status" className="mt-3 text-xs leading-5 text-muted">
                      Converting your iPhone photo...
                    </p>
                  )}
                  {mediaError && (
                    <p role="alert" className="mt-3 text-xs leading-5 text-red-300">
                      {mediaError}
                    </p>
                  )}
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-semibold text-ink">About you</legend>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <label className="text-xs font-medium text-ink">
                      Name
                      <input
                        required
                        name="name"
                        value={draft.name}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink">
                      Age
                      <input
                        required
                        min="18"
                        max="99"
                        type="number"
                        name="age"
                        value={draft.age}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink">
                      Gender
                      <select
                        name="gender"
                        value={draft.gender}
                        onChange={updateField}
                        className={fieldClass}
                      >
                        <option>Man</option>
                        <option>Woman</option>
                        <option>Non-binary</option>
                        <option>Prefer not to say</option>
                      </select>
                    </label>
                    <label className="text-xs font-medium text-ink">
                      Pronouns
                      <input
                        name="pronouns"
                        value={draft.pronouns}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink">
                      City
                      <input
                        required
                        name="city"
                        value={draft.city}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink">
                      Dehradun area (shows distance)
                      <select name="area" value={draft.area || ""} onChange={updateField} className={fieldClass}>
                        <option value="">Not set</option>
                        {DEHRADUN_AREAS.map((area) => <option key={area}>{area}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-ink sm:col-span-2">
                      Bio
                      <textarea
                        required
                        name="bio"
                        value={draft.bio}
                        onChange={updateField}
                        rows={4}
                        maxLength={240}
                        className={`${fieldClass} resize-none`}
                      />
                      <span className="mt-2 block text-right text-xs text-muted">
                        {draft.bio.length}/240
                      </span>
                    </label>
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-semibold text-ink">Your nightlife</legend>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <label className="text-xs font-medium text-ink">
                      Favourite song
                      <input
                        name="favoriteSong"
                        value={draft.favoriteSong}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink">
                      Favourite party genres
                      <input
                        name="partyGenres"
                        value={draft.partyGenres}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                    <label className="text-xs font-medium text-ink sm:col-span-2">
                      Nightlife style
                      <input
                        name="nightlifeStyle"
                        value={draft.nightlifeStyle}
                        onChange={updateField}
                        className={fieldClass}
                      />
                    </label>
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-semibold text-ink">Basics</legend>
                  <p className="mt-1 text-xs leading-5 text-muted">Shown as short points on your card. Leave any empty to hide it.</p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <BasicsFields draft={draft} onChange={updateField} fieldClass={fieldClass} labelClass="text-xs font-medium text-ink" />
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="text-sm font-semibold text-ink">Prompts</legend>
                  <p className="mt-1 text-xs leading-5 text-muted">Write up to three questions of your own and answer them. Each shows between your photos.</p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <PromptFields draft={draft} setDraft={setDraft} fieldClass={fieldClass} labelClass="text-xs font-medium text-ink" mutedClass="text-xs text-muted" />
                  </div>
                </fieldset>

                <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-ink transition hover:border-silver hover:text-ink active:scale-[0.98]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || converting}
                    className="rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-ink transition hover:border-silver active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save profile"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
          )}
        </AnimatePresence>
      </OverlayPortal>
    </>
  );
}
