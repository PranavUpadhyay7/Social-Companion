"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, HeartOff, MessageCircle, X } from "lucide-react";
import OverlayPortal from "./OverlayPortal";
import { thumbOf } from "@/lib/thumb";

export default function MatchesPanel({ open, onClose, chats, onOpenChat, onUnvibe }) {
  const [confirmingId, setConfirmingId] = useState(null);
  const [unvibingId, setUnvibingId] = useState(null);
  const [error, setError] = useState("");
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  // Vibes are matches you have not written to yet. Once you message someone they live in Chats.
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
    <>
      <OverlayPortal>
        <AnimatePresence>
          {open && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[76] flex items-end justify-center bg-bg/90 p-0 sm:items-center sm:p-5"
              onMouseDown={(event) =>
                event.target === event.currentTarget && onClose()
              }
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-labelledby="matches-title"
                initial={reducedMotion ? false : { y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 12, opacity: 0 }}
                className="relative max-h-[86dvh] w-full max-w-[760px] overflow-y-auto rounded-t-[22px] border border-line bg-surface p-5 sm:rounded-[22px] sm:p-8"
              >
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Vibes"
                  className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition hover:border-silver hover:text-ink active:scale-[0.96]"
                >
                  <X size={16} />
                </button>
                <p className="font-mono text-xs uppercase tracking-[0.16em] text-silver">
                  Mutual interest
                </p>
                <h2
                  id="matches-title"
                  className="mt-3 text-3xl font-medium tracking-[-0.045em] text-ink"
                >
                  Vibes
                </h2>
                <p className="mt-2 text-xs leading-5 text-muted">
                  Open a chat or remove a connection you no longer want.
                </p>

                {error && (
                  <p
                    role="alert"
                    className="mt-5 rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 py-3 text-xs text-red-200"
                  >
                    {error}
                  </p>
                )}

                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {fresh.length ? (
                    fresh.map((chat) => (
                      <article
                        key={chat.id}
                        className="rounded-2xl border border-line bg-surface p-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="relative h-[52px] w-[39px] shrink-0 overflow-hidden rounded-lg border border-line">
                            <Image
                              src={thumbOf(chat.image)}
                              alt=""
                              fill
                              sizes="48px"
                              unoptimized={chat.image.startsWith("/api/profile/media/")}
                              className="object-cover"
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium text-ink">
                              {chat.name}
                            </span>
                            <span className="mt-1 block truncate text-xs text-muted">
                              Vibed for {chat.event}
                            </span>
                          </span>
                        </div>

                        {confirmingId === chat.id ? (
                          <div className="mt-3 rounded-xl bg-red-400/[0.06] p-3">
                            <p className="text-xs leading-5 text-ink">
                              This removes the vibe and your chat history with {chat.name}.
                            </p>
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmingId(null)}
                                disabled={unvibingId === chat.id}
                                className="min-h-10 rounded-full border border-line px-3 text-xs font-semibold text-ink transition hover:border-silver active:scale-[0.98] disabled:opacity-50"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => removeVibe(chat)}
                                disabled={unvibingId === chat.id}
                                className="min-h-10 rounded-full bg-red-200 px-3 text-xs font-semibold text-red-950 transition hover:bg-red-100 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
                              >
                                {unvibingId === chat.id ? "Removing" : "Confirm Unvibe"}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 grid grid-cols-[1fr_0.72fr] gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onOpenChat(chat.id);
                              }}
                              className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-xs font-semibold text-ink transition hover:border-silver active:scale-[0.98]"
                            >
                              <MessageCircle size={15} /> Open chat
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmingId(chat.id)}
                              aria-label={`Unvibe with ${chat.name}`}
                              className="flex min-h-11 items-center justify-center gap-2 rounded-full border border-line px-3 text-xs font-semibold text-muted transition hover:border-red-300/50 hover:bg-red-400/[0.06] hover:text-red-200 active:scale-[0.98]"
                            >
                              <HeartOff size={15} /> Unvibe
                            </button>
                          </div>
                        )}
                      </article>
                    ))
                  ) : (
                    <p className="py-12 text-center text-sm text-muted sm:col-span-2">
                      {chats.length
                        ? "You have messaged everyone you vibed with. Your conversations are in Chats."
                        : "People you vibe with will appear here."}
                    </p>
                  )}
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>
      </OverlayPortal>
    </>
  );
}
