"use client";

// The profile spread (Profile.dc.html and MobileProfile.dc.html). One markup:
// the stylesheet turns the laptop columns into a phone hero with a sheet.

import { useRef, useState } from "react";
import Image from "next/image";
import { useDialog } from "@/lib/useDialog";
import { clipLength, genresOf, pronounWords } from "@/lib/deck.mjs";
import { PersonPhoto, placeLine } from "./ClubberCard";
import { BackIcon, CloseIcon, HeartIcon, PlayIcon } from "./icons";

function Thumb({ upload, label, selected, onPick }) {
  const [measured, setMeasured] = useState(null);
  const video = upload.type === "video";
  const length = video ? clipLength(upload.duration || measured) : "";

  return (
    <button type="button" className="cl-thumb" aria-label={label} aria-pressed={selected} onClick={onPick}>
      {video ? (
        <video src={upload.url} muted playsInline preload="metadata" onLoadedMetadata={(event) => setMeasured(event.currentTarget.duration)} />
      ) : (
        <PersonPhoto src={upload.url} sizes="90px" />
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

          <div className="cl-why">
            <h3>Why you&apos;re seeing {words.them}</h3>
            <ul>
              {person.reasons.map((reason, index) => (
                <li key={reason}><span className={index === 0 ? "cl-dot cl-dot-wine" : "cl-dot"} aria-hidden="true" />{reason}</li>
              ))}
            </ul>
            <p>{person.reason}{mutual}</p>
          </div>

          {music.length > 0 && (
            <div className="cl-block-section">
              <h3>Music</h3>
              <ul className="cl-pills">
                {music.map((genre) => {
                  const both = shared.has(genre.toLowerCase());
                  return <li key={genre} data-shared={both}>{genre}{both && <span className="sr-only"> (you share this)</span>}</li>;
                })}
              </ul>
              {shared.size > 0 && <p className="cl-note">Silver outline = you share it</p>}
            </div>
          )}

          <button type="button" className="cl-bioline cl-phone" aria-expanded={wholeBio} onClick={() => setWholeBio((value) => !value)}>{person.bio}</button>

          {nights.length > 0 && (
            <div className="cl-block-section cl-nights">
              <h3>{words.their} nights</h3>
              <ul>
                {nights.map((night) => (
                  <li key={night.id}>
                    <span className="cl-nightflyer"><Image src={night.image} alt="" fill sizes="32px" unoptimized={night.image.startsWith("/api/")} /></span>
                    <span>{night.name}</span>
                    {night.status === "going" ? <span className="cl-num cl-when">{night.dateLabel.slice(4)}</span> : <span className="cl-when">Interested</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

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
