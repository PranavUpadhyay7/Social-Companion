"use client";

import { useEffect, useState } from "react";

// null until the browser has answered, so nothing is decided on the server.
export function useMediaQuery(query) {
  const [matches, setMatches] = useState(null);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}
