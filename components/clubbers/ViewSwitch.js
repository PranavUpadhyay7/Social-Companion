"use client";

import { useEffect, useRef, useState } from "react";
import { ViewIcon } from "./icons";
import { moveWithin } from "./keys";

export const VIEWS = [
  { id: "stage", label: "Stage", hint: "One card at a time" },
  { id: "wall", label: "Wall", hint: "Everyone going" },
  { id: "command", label: "Command", hint: "Nights, cards and chats", wide: true },
  { id: "lineup", label: "Lineup", hint: "Tonight's parties", wide: true },
];

// One button that opens the ways of looking at Discover. It sits at the foot of
// the rail, and in the page header on phones, which have no side rail.
export default function ViewSwitch({ view, wide, onChange, placement }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const menu = useRef(null);
  const choices = VIEWS.filter((item) => wide || !item.wide);
  const current = VIEWS.find((item) => item.id === view) || VIEWS[0];

  useEffect(() => {
    if (!open) return undefined;
    menu.current?.querySelector('[aria-checked="true"]')?.focus();
    const outside = (event) => !wrap.current?.contains(event.target) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const onKeyDown = (event) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div ref={wrap} className={`cl-views cl-views-${placement}`} onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className="cl-navitem cl-viewbutton" aria-haspopup="menu" aria-expanded={open} aria-label={`Change view. Showing ${current.label}`} title="Change view" onClick={() => setOpen((value) => !value)}>
        <ViewIcon />
        <span>{current.label}</span>
      </button>
      {open && (
        <div ref={menu} role="menu" aria-label="View" className="cl-menu cl-viewmenu" onKeyDown={(event) => moveWithin(event, { vertical: true, select: false })}>
          {choices.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitemradio"
              data-option
              aria-checked={item.id === view}
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
                onChange(item.id);
              }}
            >
              <span>
                {item.label}
                <span className="block text-xs text-muted">{item.hint}</span>
              </span>
              <span className="cl-radio" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
