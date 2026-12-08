"use client";

// The profile spread (Profile.dc.html and MobileProfile.dc.html). One markup:
// the stylesheet turns the laptop columns into a phone hero with a sheet.

import { useRef, useState } from "react";
import Image from "next/image";
import { useDialog } from "@/lib/useDialog";
import { Briefcase, Building2, Cake, Cigarette, House, Languages, MapPin, Route, User, Wine } from "lucide-react";
import { clipLength, genresOf, pronounWords } from "@/lib/deck.mjs";
import { habitText } from "@/lib/profileFields.mjs";
import { PersonPhoto, placeLine } from "./ClubberCard";
import { BackIcon, CloseIcon, HeartIcon, PlayIcon } from "./icons";
import { thumbOf } from "@/lib/thumb";

function Thumb({ upload, label, selected, onPick }) {
  const [measured, setMeasured] = useState(null);
  const video = upload.type === "video";
  const length = video ? clipLength(upload.duration || measured) : "";

  return (
    <button type="button" className="cl-thumb" aria-label={label} aria-pressed={selected} onClick={onPick}>
      {video ? (
        <video src={upload.url} muted playsInline preload="metadata" onLoadedMetadata={(event) => setMeasured(event.currentTarget.duration)} />
      ) : (
        <PersonPhoto thumb src={upload.url} sizes="90px" />
      )}
      {video && (
        <span className="cl-clip">
          <PlayIcon />
          {length && <span className="cl-num">{length}</span>}
        </span>
      )}
    </button>
  );
}

function Profile({ person, event, position, onClose, onBlock, onSwipe }) {
  const ref = useRef(null);
  useDialog(true, ref, onClose);
  const [shown, setShown] = useState(0);
  const [wholeBio, setWholeBio] = useState(false);

  const uploads = person.uploads.slice(0, 5);
  const upload = uploads[Math.min(shown, uploads.length - 1)];
  const step = (by) => setShown((value) => Math.max(0, Math.min(uploads.length - 1, value + by)));
  const kind = (item) => (item.type === "video" ? "Video" : "Photo");

  const { area, distance } = placeLine(person);
  const words = pronounWords(person.pronouns);
  const shared = new Set(person.sharedMusic.map((genre) => genre.toLowerCase()));
  const music = genresOf(person).sort((a, b) => Number(shared.has(b.toLowerCase())) - Number(shared.has(a.toLowerCase())));
  const nights = [...person.events].sort((a, b) => Number(b.status === "going") - Number(a.status === "going") || a.dateISO.localeCompare(b.dateISO));
  const mutual = person.mutualCount && !person.reason.includes("mutual") ? ` · ${person.mutualCount} mutual ${person.mutualCount === 1 ? "vibe" : "vibes"}` : "";
  const name = [person.name, person.age].filter(Boolean).join(", ");
  const interests = [...new Set((person.interests || []).map((item) => String(item).trim()).filter(Boolean))];
  // Everything the member filled in about themselves, as on the Discover card.
  const facts = [
    person.age && { icon: Cake, label: "Age", text: person.age },
    person.pronouns && { icon: User, label: "Pronouns", text: person.pronouns },
    person.gender && person.gender !== "Prefer not to say" && { icon: User, label: "Gender", text: person.gender },
    area && { icon: MapPin, label: "Area", text: area },
    // The area falls back to the city, so the city is its own line only beside a real area.
    person.area && person.city && { icon: Building2, label: "City", text: person.city },
    distance && { icon: Route, label: "Distance", text: distance },
    person.work && { icon: Briefcase, label: "Work", text: person.work },
    person.hometown && { icon: House, label: "Hometown", text: person.hometown },
    person.languages && { icon: Languages, label: "Languages", text: person.languages },
    person.drinks && { icon: Wine, label: "Drinking", text: habitText.drinks[person.drinks] },
    person.smokes && { icon: Cigarette, label: "Smoking", text: habitText.smokes[person.smokes] },
  ].filter((fact) => fact && fact.text);

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="clubber-profile-title" className="cl-profile">
      <div className="cl-topbar">
        <button type="button" className="cl-back" onClick={onClose}>
          <BackIcon size={16} />
          Back to {event?.name || "Discover"}
        </button>
        <div className="cl-topmeta">
          <button type="button" className="cl-block" onClick={() => onBlock(person)}>Block this profile</button>
          <span><span className="cl-num">{position.at} / {position.of}</span> in {position.tab}</span>
        </div>
      </div>

      <div className="cl-spread">
        <div className="cl-gallery">
          <div className="cl-hero">
            {upload.type === "video" ? (
              <video key={upload.id} src={upload.url} aria-label={upload.alt} controls autoPlay muted loop playsInline />
            ) : (
              <PersonPhoto key={upload.id} src={upload.url} alt={`${upload.alt}, ${shown + 1} of ${uploads.length}`} sizes="480px" priority />
            )}
            <span className="cl-herofade" aria-hidden="true" />
            <span className="cl-count cl-num" aria-live="polite">{shown + 1} / {uploads.length}</span>
            {uploads.length > 1 && (
              <>
                <div className="cl-bars cl-phone" aria-hidden="true">
                  {uploads.map((item, index) => <span key={item.id} data-on={index === shown} />)}
                </div>
                <button type="button" className="cl-zone cl-phone left-0" aria-label="Previous photo" onClick={() => step(-1)} />
                <button type="button" className="cl-zone cl-phone right-0" aria-label="Next photo" onClick={() => step(1)} />
              </>
            )}
            <button type="button" className="cl-roundback cl-phone" aria-label="Back" onClick={onClose}><BackIcon /></button>
          </div>
          <div className="cl-thumbs" role="group" aria-label="Uploads">
            {uploads.map((item, index) => (
              <Thumb key={item.id} upload={item} label={`${kind(item)} ${index + 1} of ${uploads.length}`} selected={index === shown} onPick={() => setShown(index)} />
            ))}
          </div>
        </div>

        <section className="cl-info">
          <div className="cl-heading">
            <div className="cl-namerow">
              <h2 id="clubber-profile-title">{name}</h2>
              {person.goingToo && <span className="cl-badge">Going too</span>}
            </div>
            <div className="cl-meta">
              {(area || distance) && (
                <span>
                  {area}
                  {area && distance ? " · " : ""}
                  {distance && <><span className="cl-num">{distance}</span><span className="cl-away"> away</span></>}
                </span>
              )}
              {person.pronouns && <span className="cl-pronouns">{person.pronouns}</span>}
            </div>
          </div>

          <p className="cl-bio">{person.bio}</p>

          {facts.length > 0 && (
            <div className="cl-section">
              <h3>About {person.name}</h3>
              <ul className="cl-facts cl-num">
                {facts.map(({ icon: Glyph, label, text }) => (
                  <li key={label}><Glyph size={14} strokeWidth={1.75} aria-hidden="true" /><span><span className="sr-only">{label}: </span>{text}</span></li>
                ))}
              </ul>
            </div>
          )}

          <div className="cl-why">
            <h3>Why you&apos;re seeing {words.them}</h3>
            <ul>
              {person.reasons.map((reason, index) => (
                <li key={reason}><span className={index === 0 ? "cl-dot cl-dot-wine" : "cl-dot"} aria-hidden="true" />{reason}</li>
              ))}
            </ul>
            <p>{person.reason}{mutual}</p>
          </div>

          <button type="button" className="cl-bioline cl-phone" aria-expanded={wholeBio} onClick={() => setWholeBio((value) => !value)}>{person.bio}</button>

          {(music.length > 0 || person.favoriteSong) && (
            <div className="cl-section">
              <h3>{words.their} music</h3>
              {music.length > 0 && (
                <ul className="cl-pills">
                  {music.map((genre) => {
                    const both = shared.has(genre.toLowerCase());
                    return <li key={genre} data-shared={both}>{genre}{both && <span className="sr-only"> (you share this)</span>}</li>;
                  })}
                </ul>
              )}
              {music.length > 0 && shared.size > 0 && <p className="cl-sectionnote">Silver outline = you share it</p>}
              {person.favoriteSong && <p className="cl-song"><span>On repeat</span>{person.favoriteSong}</p>}
            </div>
          )}

          {person.vibe && (
            <div className="cl-section">
              <h3>Nightlife style</h3>
              <p className="cl-sectiontext">{person.vibe}</p>
            </div>
          )}

          {interests.length > 0 && (
            <div className="cl-section">
              <h3>Interests</h3>
              <ul className="cl-pills">
                {interests.map((interest) => <li key={interest}>{interest}</li>)}
              </ul>
            </div>
          )}

          {person.prompts?.length > 0 && (
            <div className="cl-prompts">
              {person.prompts.map(({ question, answer }, index) => (
                <div key={index} className="cl-prompt">
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
            </div>
          )}

          <div className="cl-section cl-nights">
            <h3>{words.their} nights</h3>
            {nights.length > 0 ? (
              <ul>
                {nights.map((night) => (
                  <li key={night.id}>
                    <span className="cl-nightflyer"><Image src={thumbOf(night.image)} alt="" fill sizes="32px" unoptimized={night.image.startsWith("/api/")} /></span>
                    <span>{night.name}</span>
                    {night.status === "going" ? <span className="cl-num cl-when">{night.dateLabel.slice(4)}</span> : <span className="cl-when">Interested</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="cl-sectiontext">No plans yet. Ask if {words.them === "her" ? "she wants" : words.them === "him" ? "he wants" : "they want"} to come along.</p>
            )}
          </div>

          <button type="button" className="cl-block cl-phone" onClick={() => onBlock(person)}>Block this profile</button>

          <div className="cl-split">
            <button type="button" className="cl-split-pass" onClick={() => onSwipe(-1)}><CloseIcon />Pass</button>
            <button type="button" className="cl-split-vibe" onClick={() => onSwipe(1)}><HeartIcon size={18} stroke={1.8} />Vibe</button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function ClubberProfileModal({ person, ...props }) {
  return person ? <Profile key={person.id} person={person} {...props} /> : null;
}
