"use client";

import { useState } from "react";
import Image from "next/image";
import { thumbOf } from "@/lib/thumb";

// A person's photo, or their initial when there is none or it fails to load.
export default function PersonAvatar({ name = "", image = "" }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) {
    return (
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-line text-xs font-medium text-silver">
        {name.slice(0, 1).toUpperCase() || "S"}
      </span>
    );
  }
  return (
    <Image
      src={thumbOf(image)}
      alt=""
      width={36}
      height={36}
      // Member uploads need the visitor's login, which the image optimizer doesn't have.
      unoptimized={image.startsWith("/api/profile/media/")}
      onError={() => setFailed(true)}
      className="size-9 shrink-0 rounded-full object-cover"
    />
  );
}
