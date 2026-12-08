"use client";

// A Discover card's contents: one scrolling column where photos and short text
// tiles take turns (photo, about, photo, why, photo, music, ...). Each photo is
// a little shorter than the card, so the next tile always peeks in at the
// bottom and shows there is more to scroll.

import { useEffect, useRef } from "react";
import { Briefcase, Cake, Cigarette, House, Languages, MapPin, Music, Route, Sparkles, User, Users, Wine } from "lucide-react";
import { genresOf, pronounWords } from "@/lib/deck.mjs";
import { habitText } from "@/lib/profileFields.mjs";
import { PersonPhoto, placeLine } from "./ClubberCard";

function Photo({ upload, top, first, playing }) {
  return (
    <div className="dx-tile dx-tile-photo">
      {upload.type === "video" ? (
        <video src={upload.url} aria-label={upload.alt} autoPlay={playing} muted loop playsInline preload="metadata" />
      ) : (
        <PersonPhoto src={upload.url} alt={upload.alt} sizes="(min-width: 1440px) 580px, (min-width: 768px) 480px, 100vw" priority={first} eager={top} />
      )}
    </div>
  );
}

function Text({ label, className = "", children }) {
  return (
    <section className={`dx-tile dx-tile-text ${className}`}>
      <h3 className="dx-tilelabel">{label}</h3>
      {children}
    </section>
  );
}

// One icon per kind of reason, so each reads as its own point.
const reasonIcon = (reason) => (/like/i.test(reason) ? Music : /mutual/i.test(reason) ? Users : /area/i.test(reason) ? MapPin : Sparkles);

// The text tiles that have something to say, in the order they appear. The
// person's own prompts go between them: one after About, one after Why, one
// after Music.
function textTiles(person) {
  const words = pronounWords(person.pronouns);
  const { area, distance } = placeLine(person);
  const shared = new Set((person.sharedMusic || []).map((genre) => genre.toLowerCase()));
  const music = genresOf(person).sort((a, b) => Number(shared.has(b.toLowerCase())) - Number(shared.has(a.toLowerCase())));
  const nights = [...(person.events || [])].sort((a, b) => Number(b.status === "going") - Number(a.status === "going") || a.dateISO.localeCompare(b.dateISO));
  const facts = [
    person.age && { icon: Cake, label: "Age", text: person.age },
    person.pronouns && { icon: User, label: "Pronouns", text: person.pronouns },
    area && { icon: MapPin, label: "Area", text: area },
    distance && { icon: Route, label: "Distance", text: distance },
    person.work && { icon: Briefcase, label: "Work", text: person.work },
    person.hometown && { icon: House, label: "Hometown", text: person.hometown },
    person.languages && { icon: Languages, label: "Languages", text: person.languages },
    person.drinks && { icon: Wine, label: "Drinking", text: habitText.drinks[person.drinks] },
    person.smokes && { icon: Cigarette, label: "Smoking", text: habitText.smokes[person.smokes] },
  ].filter(Boolean);
  const tiles = [];

  if (person.bio || facts.length) {
    tiles.push(
      <Text key="about" label={`About ${person.name}`}>
        {facts.length > 0 && (
          <ul className="dx-facts cl-num">
            {facts.map(({ icon: Glyph, label, text }) => (
              <li key={label}><Glyph size={14} strokeWidth={1.75} aria-hidden="true" /><span><span className="sr-only">{label}: </span>{text}</span></li>
            ))}
          </ul>
        )}
        {person.bio && <p className="dx-tilebody">{person.bio}</p>}
      </Text>,
    );
  }
  if (person.reasons?.length) {
    tiles.push(
      <Text key="why" label={`Why you're seeing ${words.them}`} className="dx-tile-why">
        <p className="dx-tilebody">{person.reasons[0]}</p>
        {person.reasons.length > 1 && (
          <ul className="dx-tilelist">
            {person.reasons.slice(1).map((reason) => {
              const Glyph = reasonIcon(reason);
              return <li key={reason}><Glyph size={15} strokeWidth={1.75} aria-hidden="true" />{reason}</li>;
            })}
          </ul>
        )}
      </Text>,
    );
  }
  if (music.length || person.favoriteSong) {
    tiles.push(
      <Text key="music" label={`${words.their} music`}>
        {music.length > 0 && (
          <ul className="dx-genres">
            {music.slice(0, 8).map((genre) => {
              const both = shared.has(genre.toLowerCase());
              return <li key={genre} data-shared={both}>{genre}{both && <span className="sr-only"> (you both like this)</span>}</li>;
            })}
          </ul>
        )}
        {person.favoriteSong && <p className="dx-song"><span className="dx-tilelabel">On repeat</span>{person.favoriteSong}</p>}
      </Text>,
    );
  }
  tiles.push(
    <Text key="nights" label={`${words.their} nights`}>
      {nights.length ? (
        <ul className="dx-nights">
          {nights.slice(0, 4).map((night) => (
            <li key={night.id}>
              <span className="dx-nightname">{night.name}</span>
              <span className="dx-nightwhen cl-num">{night.status === "going" ? night.dateLabel : "Interested"}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dx-tilebody">No plans yet. Ask if {words.them === "her" ? "she wants" : words.them === "him" ? "he wants" : "they want"} to come along.</p>
      )}
    </Text>,
  );
  if (person.vibe) {
    tiles.push(
      <Text key="vibe" label="Nightlife style">
        <p className="dx-tilebody">{person.vibe}</p>
      </Text>,
    );
  }

  const prompts = (person.prompts || []).map(({ question, answer }, index) => (
    <Text key={`prompt-${index}`} label={question} className="dx-tile-prompt">
      <p className="dx-tilebody">{answer}</p>
    </Text>
  ));
  return tiles.flatMap((tile, index) => (prompts[index] ? [tile, prompts[index]] : [tile]));
}

// The first photo carries the name; behind the top card only that is drawn.
export default function ProfileTiles({ person, top, reducedMotion, hero }) {
  const uploads = person.uploads.slice(0, 5);
  if (!top) {
    return (
      <div className="dx-scroll" data-still="true">
        <div className="dx-tiles">
          <div className="dx-tilewrap"><Photo upload={uploads[0]} first top={false} playing={false} />{hero}</div>
        </div>
      </div>
    );
  }

  // Text tiles are shared out evenly after each photo, so photos stay spread
  // through the profile however much someone has written.
  const texts = textTiles(person);
  const each = Math.ceil(texts.length / Math.max(1, uploads.length));
  const column = [];
  uploads.forEach((upload, index) => {
    column.push(
      <div key={upload.id} className="dx-tilewrap">
        <Photo upload={upload} first={index === 0} top playing={!reducedMotion} />
        {index === 0 && hero}
      </div>,
    );
    column.push(...texts.slice(index * each, (index + 1) * each));
  });
  if (!uploads.length) column.push(...texts);

  return <ScrollColumn>{column}</ScrollColumn>;
}

// The profile column. It drives the short bar beside the card (in SwipeDeck):
// the thumb's length is how much of the profile fits on screen and its place
// is how far down you are, so it is clear there is more below. Only the card
// on top drives it, and it updates without re-rendering.
function ScrollColumn({ children }) {
  const list = useRef(null);

  useEffect(() => {
    const scroller = list.current;
    const track = scroller.closest(".dx-slot")?.querySelector(":scope > .dx-scrollbar");
    if (!track) return undefined;
    let idle;
    const update = () => {
      if (!scroller.closest("[data-top='true']")) return;
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const room = track.clientHeight;
      const size = Math.max(10, Math.round(room * Math.min(1, clientHeight / scrollHeight)));
      const travel = scrollHeight - clientHeight;
      track.style.setProperty("--thumb", `${size}px`);
      track.style.setProperty("--at", `${travel > 0 ? Math.round(((room - size) * scrollTop) / travel) : 0}px`);
      track.hidden = travel <= 0;
    };
    const scrolled = () => {
      if (!scroller.closest("[data-top='true']")) return;
      update();
      track.dataset.moving = "true";
      clearTimeout(idle);
      idle = setTimeout(() => delete track.dataset.moving, 700);
    };
    update();
    // Pictures load after the first paint and make the column taller.
    const resize = new ResizeObserver(update);
    resize.observe(scroller);
    resize.observe(scroller.firstElementChild);
    scroller.addEventListener("scroll", scrolled, { passive: true });
    return () => {
      clearTimeout(idle);
      resize.disconnect();
      scroller.removeEventListener("scroll", scrolled);
    };
  }, []);

  return (
    <div ref={list} className="dx-scroll" tabIndex={-1}>
      <div className="dx-tiles">{children}</div>
    </div>
  );
}
