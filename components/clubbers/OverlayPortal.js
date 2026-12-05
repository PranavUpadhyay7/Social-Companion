"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { clubbersType } from "./fonts";

export default function OverlayPortal({ children }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // The wrapper carries the page fonts to pop-ups rendered on <body>.
  return mounted ? createPortal(<div className={`${clubbersType} contents`}>{children}</div>, document.body) : null;
}
