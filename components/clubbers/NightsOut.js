"use client";

// "Door-verified · Out most weekends", with an info button that opens a short
// explanation of every band below it. The band comes from lib/nightsOut.mjs;
// no count, party or date ever reaches the browser.

import { useEffect, useId, useRef, useState } from "react";
import { Info, ShieldCheck, X } from "lucide-react";
import { BANDS } from "@/lib/nightsOut.mjs";

export const nightsOutText = (band) => (band.label ? `Door-verified · ${band.label}` : "Door-verified");

export default function NightsOut({ band, className = "" }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const button = useRef(null);

  // Escape closes the explanation and returns focus to the info button.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  if (!band) return null;
  const text = nightsOutText(band);
  const cut = text.lastIndexOf(" ") + 1;
  const [head, tail] = [text.slice(0, cut), text.slice(cut)];
  return (
    <div className={`no-wrap ${className}`}>
      <p className="no-line">
        <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
        <span>
          {head}
          {/* The last word and the button never wrap apart. */}
          <span className="no-tail">{tail}<button
            ref={button}
            type="button"
            className="no-info"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label="What does Door-verified mean?"
            onClick={() => setOpen((value) => !value)}
          >
            <Info size={14} strokeWidth={1.75} aria-hidden="true" />
          </button></span>
        </span>
      </p>
      {open && (
        <div id={panelId} className="no-panel" role="region" aria-labelledby={`${panelId}-title`}>
          {/* Close sits on the panel it closes, not on the line that opened it. */}
          <div className="no-head">
            <p id={`${panelId}-title`} className="no-title">What Door-verified means</p>
            <button
              type="button"
              className="no-close"
              aria-label="Close"
              onClick={() => {
                setOpen(false);
                button.current?.focus();
              }}
            >
              <X size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <dl>
            {BANDS.map((item) => (
              <div key={item.level} data-current={item.level === band.level || undefined}>
                <dt>{item.title}{item.level === band.level && <span className="sr-only"> (applies here)</span>}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
          <p>Only check-ins at the door count. Which parties and when are never shown, and anyone can turn this off in Settings.</p>
        </div>
      )}
    </div>
  );
}
