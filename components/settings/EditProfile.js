"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import PersonAvatar from "@/components/events/PersonAvatar";
import { DEHRADUN_AREAS } from "@/lib/areas.mjs";
import { BasicsFields, PromptFields } from "@/components/profile/MoreAboutYou";

const GENDERS = ["Man", "Woman", "Non-binary", "Prefer not to say"];
const BIO_LIMIT = 240; // same as the editor on the Clubbers page
const FIELDS = ["name", "age", "gender", "pronouns", "city", "area", "bio", "favoriteSong", "partyGenres", "nightlifeStyle", "showInClubbers", "showNightsOut", "work", "hometown", "languages", "drinks", "smokes", "prompts"];
// Prompts count as unchanged while only empty slots differ.
const comparable = (value) => (Array.isArray(value) ? JSON.stringify(value.filter((item) => item.question.trim() && item.answer.trim())) : String(value ?? ""));

const inputClass =
  "mt-2 min-h-12 w-full rounded-md border border-line bg-bg px-4 text-sm text-ink outline-none transition placeholder:text-muted focus:border-silver";
const labelClass = "text-xs font-medium text-ink";
const buttonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md border px-6 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] transition active:scale-[0.99]";

function Section({ title, note, children }) {
  return (
    <fieldset className="rounded-lg border border-line bg-surface p-5 sm:p-7">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="text-xl font-medium tracking-[-0.03em]">{title}</h2>
      {note && <p className="mt-2 max-w-[60ch] text-sm leading-6 text-muted">{note}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

// An on/off setting: the title and note on the left, the switch on the right.
function Switch({ name, title, checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 py-5 sm:py-7">
      <span>
        <span aria-hidden="true" className="block text-xl font-medium tracking-[-0.03em]">{title}</span>
        <span className="mt-2 block max-w-[52ch] text-sm leading-6 text-muted">{children}</span>
      </span>
      <input type="checkbox" role="switch" name={name} checked={checked} onChange={onChange} aria-label={title} className="peer sr-only" />
      <span aria-hidden="true" className="relative mt-1 h-6 w-11 shrink-0 rounded-full border border-line-strong bg-bg transition peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-silver after:absolute after:left-[3px] after:top-[3px] after:h-4 after:w-4 after:rounded-full after:bg-muted after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-bg" />
    </label>
  );
}

export default function SettingsForm() {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const response = await fetch("/api/profile", { cache: "no-store" });
      if (response.status === 401) {
        window.location.href = "/auth?callbackUrl=%2Fsettings";
        return;
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setSaved(payload.profile);
      setDraft(payload.profile);
    } catch (failure) {
      setLoadError(failure.message || "Your profile could not be loaded.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changed = Boolean(draft) && FIELDS.some((key) => comparable(draft[key]) !== comparable(saved[key]));

  // Warn before leaving the page with edits that have not been saved.
  useEffect(() => {
    if (!changed) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const update = (event) => {
    const { name, value, type, checked } = event.target;
    setDraft((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setDone(false);
    setError("");
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(FIELDS.map((key) => [key, draft[key]])), featuredMediaId: saved.featuredMediaId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Your changes could not be saved.");
      setSaved(payload.profile);
      setDraft(payload.profile);
      setDone(true);
      window.dispatchEvent(new CustomEvent("scenemates:profile-updated", { detail: { profile: payload.profile } }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setSaving(false);
    }
  };

  const field = (name, label, props = {}, wide = false) => (
    <label className={`${labelClass} ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input name={name} value={draft[name]} onChange={update} className={inputClass} {...props} />
    </label>
  );

  return (
    <div className="mx-auto max-w-[760px] px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">Account</p>
      <h1 className="mt-3 text-4xl font-medium leading-[0.95] tracking-[-0.045em] sm:text-6xl">Settings</h1>
      <p className="mt-4 max-w-[52ch] text-sm leading-6 text-muted sm:text-base sm:leading-7">
        This is what other people see on your profile.
      </p>

      {loadError ? (
        <div role="alert" className="mt-8 rounded-lg border border-line bg-surface p-6">
          <p className="text-sm text-red-300">{loadError}</p>
          <button type="button" onClick={load} className={`${buttonClass} mt-4 border-line hover:border-silver`}>Try again</button>
        </div>
      ) : !draft ? (
        <div aria-label="Loading your profile" className="mt-8 h-96 animate-pulse rounded-lg border border-line bg-surface" />
      ) : (
        <form onSubmit={save} className="mt-8 grid gap-4">
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-surface p-5 sm:px-7">
            <PersonAvatar name={saved.name} image={saved.featuredImage} />
            <p className="min-w-0 flex-1 truncate text-sm font-medium">{saved.name}</p>
            <Link href="/clubbers" className={`${buttonClass} border-line hover:border-silver`}>Manage photos and videos</Link>
          </div>

          <Section title="About you">
            {field("name", "Name", { required: true, maxLength: 60, autoComplete: "name" })}
            {field("age", "Age", { required: true, type: "number", min: 18, max: 99, inputMode: "numeric" })}
            <label className={labelClass}>
              Gender
              <select name="gender" value={draft.gender} onChange={update} className={inputClass}>
                {[...new Set([...GENDERS, draft.gender])].map((gender) => <option key={gender}>{gender}</option>)}
              </select>
            </label>
            {field("pronouns", "Pronouns", { maxLength: 30 })}
            {field("city", "City", { required: true, maxLength: 100 })}
            <label className={labelClass}>
              Dehradun area (shows distance)
              <select name="area" value={draft.area} onChange={update} className={inputClass}>
                <option value="">Not set</option>
                {DEHRADUN_AREAS.map((area) => <option key={area}>{area}</option>)}
              </select>
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              <span className="flex items-baseline justify-between gap-3">
                <span>Bio</span>
                <span className="font-mono text-[10px] text-muted">{draft.bio.length}/{BIO_LIMIT}</span>
              </span>
              <textarea name="bio" required rows={4} maxLength={BIO_LIMIT} value={draft.bio} onChange={update} className={`${inputClass} min-h-28 py-3 leading-6`} />
            </label>
          </Section>

          <Section title="Your nightlife">
            {field("favoriteSong", "Favourite song", { maxLength: 120 }, true)}
            {field("partyGenres", "Favourite party genres", { maxLength: 180, placeholder: "House, Bollywood nights" }, true)}
            {field("nightlifeStyle", "Nightlife style", { maxLength: 180, placeholder: "Late sets, small groups" }, true)}
          </Section>

          <Section title="Basics" note="Shown as short points on your Clubbers profile. Leave any of them empty to hide it.">
            <BasicsFields draft={draft} onChange={update} fieldClass={inputClass} labelClass={labelClass} />
          </Section>

          <Section title="Prompts" note="Write up to three questions of your own and answer them. Each one shows between your photos.">
            <PromptFields draft={draft} setDraft={(next) => { setDraft(next); setDone(false); setError(""); }} fieldClass={inputClass} labelClass={labelClass} mutedClass="font-mono text-[10px] text-muted" />
          </Section>

          <fieldset className="divide-y divide-line rounded-lg border border-line bg-surface px-5 sm:px-7">
            <legend className="sr-only">Clubbers</legend>
            <Switch name="showInClubbers" title="Show me in Clubbers" checked={draft.showInClubbers} onChange={update}>
              People in your city can find you on the Clubbers page, even when you have no plans yet. Turn this off to stay hidden. It stays as you leave it.
            </Switch>
            <Switch name="showNightsOut" title="Show that I go out" checked={draft.showNightsOut} onChange={update}>
              Shows a Door-verified badge once you&apos;ve been checked in at 3 parties with a SceneMates pass, and roughly how often you go out. It never shows which parties or when.
            </Switch>
          </fieldset>

          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={saving || !changed} className={`${buttonClass} border-silver bg-bg hover:bg-line disabled:cursor-default disabled:opacity-50`}>
              {saving ? "Saving..." : "Save changes"}
            </button>
            {changed && !saving && (
              <button type="button" onClick={() => { setDraft(saved); setError(""); }} className="min-h-12 px-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition hover:text-ink">
                Discard
              </button>
            )}
            <p role="status" className="text-sm text-silver">{done ? "Saved." : ""}</p>
          </div>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        </form>
      )}

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-sm text-muted">Signed in with your Google account.</p>
        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={`${buttonClass} border-line hover:border-silver`}>
          <LogOut size={14} /> Log out
        </button>
      </div>
    </div>
  );
}
