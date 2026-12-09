"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { thumbOf } from "@/lib/thumb";

export function placeLine(person) {
  const distance = person.distanceKm === null || person.distanceKm === undefined ? null : person.distanceKm < 1 ? "<1 km" : `${person.distanceKm.toFixed(1)} km`;
  return { area: person.area || person.city, distance };
}

export function PersonPhoto({ src: full, alt = "", sizes = "432px", priority = false, eager = false, thumb = false }) {
  // thumb: the small copy, for avatars and lists.
  const src = thumb ? thumbOf(full) : full;
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} loading={eager && !priority ? "eager" : undefined} draggable={false} unoptimized={src.startsWith("/api/") || src.endsWith(".svg")} />;
}

export default function ClubberCard({ person, onSwipe, onOpen, reducedMotion }) {
  const [shown, setShown] = useState(0);
  const dragged = useRef(false);
  const uploads = person.uploads.slice(0, 5);
  const upload = uploads[Math.min(shown, uploads.length - 1)];
  const { area, distance } = placeLine(person);
  // A drag ends with a click; that click must not also flip the photo.
  const step = (by) => !dragged.current && setShown((value) => Math.max(0, Math.min(uploads.length - 1, value + by)));

  return (
    <motion.article
      aria-label={[person.name, person.age].filter(Boolean).join(", ")}
      className="cl-card"
      drag={reducedMotion ? false : "x"}
      dragSnapToOrigin
      dragElastic={0.6}
      dragConstraints={{ left: 0, right: 0 }}
      onPointerDown={() => (dragged.current = false)}
      onDragStart={() => (dragged.current = true)}
      onDragEnd={(_, info) => {
        if (info.offset.x > 115 || info.velocity.x > 650) onSwipe(1);
        else if (info.offset.x < -115 || info.velocity.x < -650) onSwipe(-1);
      }}
    >
      {upload.type === "video" ? (
        <video key={upload.id} src={upload.url} aria-label={upload.alt} autoPlay={!reducedMotion} muted loop playsInline preload="metadata" />
      ) : (
        <PersonPhoto key={upload.id} src={upload.url} alt={upload.alt} priority />
      )}
      {uploads.length > 1 && (
        <>
          <div className="cl-bars" aria-hidden="true">
            {uploads.map((item, index) => <span key={item.id} data-on={index === shown} />)}
          </div>
          <button type="button" className="cl-zone left-0" aria-label="Previous photo" onClick={() => step(-1)} />
          <button type="button" className="cl-zone right-0" aria-label="Next photo" onClick={() => step(1)} />
          <p className="sr-only" aria-live="polite">Upload {shown + 1} of {uploads.length}</p>
        </>
      )}
      <div className="cl-fade">
        <button type="button" className="cl-about" aria-haspopup="dialog" onClick={() => !dragged.current && onOpen(person)}>
          <span className="cl-namerow">
            <h2 className="cl-name">{[person.name, person.age].filter(Boolean).join(", ")}</h2>
            {person.goingToo && <span className="cl-badge">Going too</span>}
          </span>
          {(area || distance || person.nightsOut) && (
            <span className="cl-where">
              {[
                area,
                distance && <span key="distance" className="cl-num">{distance}</span>,
                person.nightsOut && "Door-verified",
              ].filter(Boolean).flatMap((part, index) => (index ? [" · ", part] : [part]))}
            </span>
          )}
          <span className="cl-reason">{person.reason}</span>
          <span className="sr-only">Open profile</span>
        </button>
      </div>
    </motion.article>
  );
}
