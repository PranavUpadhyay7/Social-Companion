"use client";

import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HeartOff, MessageCircle } from "lucide-react";
import OverlayPortal from "./OverlayPortal";
import { thumbOf } from "@/lib/thumb";

// Vibes: a page beside the rail, like Chats. Matches you have not written to yet.
export default function MatchesPanel({ open, chats, onOpenChat, onUnvibe }) {
  const [confirmingId, setConfirmingId] = useState(null);
  const [unvibingId, setUnvibingId] = useState(null);
  const [error, setError] = useState("");
  const reducedMotion = useReducedMotion();

  // Once you message someone they live in Chats.
  const fresh = chats.filter((chat) => !chat.messages.some((message) => message.from === "me"));

  const removeVibe = async (chat) => {
    setUnvibingId(chat.id);
    setError("");
    const removed = await onUnvibe(chat.profileId);
    setUnvibingId(null);
    if (removed) {
      setConfirmingId(null);
      return;
    }
    setError(`Could not unvibe with ${chat.name}. Please try again.`);
  };

  return (
    <OverlayPortal>
      <AnimatePresence>
        {open && (
          <motion.main initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} aria-labelledby="vibes-title" className="cl-page overflow-y-auto overscroll-contain">
            <div className="w-full max-w-[1240px] px-5 pb-10 pt-8 md:px-10 md:pt-10">
              <h1 id="vibes-title" className="text-3xl font-medium tracking-[-0.045em] text-ink">Vibes</h1>
              <p className="mt-2 max-w-[52ch] text-sm leading-6 text-muted">Matches you haven&apos;t messaged yet. Say hello, or remove one you don&apos;t want.</p>

              {error && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-sm text-red-200">{error}</p>}

              {fresh.length ? (
                <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
                  {fresh.map((chat) => (
                    <li key={chat.id} className="min-w-0">
                      <span className="relative block aspect-[3/4] overflow-hidden rounded-xl border border-line">
                        <Image src={thumbOf(chat.image)} alt="" fill sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 45vw" unoptimized={chat.image.startsWith("/api/profile/media/")} className="object-cover" />
                      </span>
                      <p className="mt-3 truncate text-base font-medium text-ink">{chat.name}</p>
                      <p className="mt-0.5 truncate text-[13px] text-muted">Vibed for {chat.event}</p>

                      {confirmingId === chat.id ? (
                        <div className="mt-3 rounded-xl bg-red-400/[0.06] p-3">
                          <p className="text-[13px] leading-5 text-ink">This removes the vibe and your chat history with {chat.name}.</p>
                          <div className="mt-3 grid grid-cols-2 gap-2">
                            <button type="button" onClick={() => setConfirmingId(null)} disabled={unvibingId === chat.id} className="min-h-10 rounded-full border border-line px-3 text-xs font-semibold text-ink transition hover:border-silver active:scale-[0.98] disabled:opacity-50">Cancel</button>
                            <button type="button" onClick={() => removeVibe(chat)} disabled={unvibingId === chat.id} className="min-h-10 rounded-full bg-red-200 px-3 text-xs font-semibold text-red-950 transition hover:bg-red-100 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60">{unvibingId === chat.id ? "Removing" : "Unvibe"}</button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-3 flex gap-2">
                          <button type="button" onClick={() => onOpenChat(chat.id)} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:border-silver active:scale-[0.98]">
                            <MessageCircle size={15} /> Say hello
                          </button>
                          <button type="button" onClick={() => setConfirmingId(chat.id)} aria-label={`Unvibe with ${chat.name}`} title="Unvibe" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-muted transition hover:border-red-300/50 hover:bg-red-400/[0.06] hover:text-red-200 active:scale-[0.98]">
                            <HeartOff size={15} />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mx-auto mt-24 max-w-[34ch] text-center">
                  <p className="text-lg font-semibold text-ink">{chats.length ? "You've said hello to everyone" : "No vibes yet"}</p>
                  <p className="mt-2 text-sm leading-6 text-muted">{chats.length ? "Your conversations are in Chats." : "People you vibe with will appear here."}</p>
                </div>
              )}
            </div>
          </motion.main>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
}
