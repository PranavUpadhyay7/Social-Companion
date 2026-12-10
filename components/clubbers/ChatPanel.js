"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUp, HeartOff, MessageCircle, Plus, Search } from "lucide-react";
import { AttachmentTray, MessageCard } from "./ChatAttachments";
import OverlayPortal from "./OverlayPortal";
import { thumbOf } from "@/lib/thumb";
import { dayLabel, listTime, threadItems } from "@/lib/chatThread.mjs";
import { dateParts, planLine } from "@/lib/chatNight.mjs";

// A bubble inside a run keeps its outer corners round and flattens the ones that touch its neighbours.
const joined = (mine, index, count) => [
  index > 0 && (mine ? "rounded-tr-md" : "rounded-tl-md"),
  index < count - 1 && (mine ? "rounded-br-md" : "rounded-bl-md"),
].filter(Boolean).join(" ");

// "You matched today", "You matched yesterday", "You matched on 9 Dec".
function matchedLine(iso) {
  if (!iso) return "You matched";
  const label = dayLabel(new Date(iso));
  return label === "Today" || label === "Yesterday" ? `You matched ${label.toLowerCase()}` : `You matched on ${label}`;
}

// The party the chat is about, pinned under the header.
function NightCard({ chat }) {
  const night = chat.night;
  if (!night) return null;
  const { weekday, day } = dateParts(night.dateLabel);
  const line = night.past ? "This night has passed" : planLine({ mine: night.mine, theirs: night.theirs, name: chat.name });
  const both = night.mine === "going" && night.theirs === "going" && !night.past;
  return (
    <div className="shrink-0 border-b border-line bg-surface/40">
      <div className={`flex w-full items-center gap-3.5 px-5 py-3 md:px-8 ${night.past ? "opacity-60" : ""}`}>
        <span aria-hidden="true" className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-bg leading-none">
          <span className="text-[10px] font-medium text-muted">{weekday}</span>
          <span className="mt-1 text-base font-semibold tabular-nums text-ink">{day}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{night.name}</p>
          <p className="mt-0.5 truncate text-xs text-muted">
            <span className="sr-only">{night.dateLabel}, </span>{[night.time, night.venue].filter(Boolean).join(" at ")}
          </p>
          {line && <p className={`mt-1 truncate text-xs sm:hidden ${both ? "text-ink" : "text-muted"}`}>{line}</p>}
        </div>
        {line && (
          <span className={`hidden shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs sm:inline-flex ${both ? "bg-wine/15 text-ink" : "border border-line text-muted"}`}>
            {both && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-wine" />}{line}
          </span>
        )}
      </div>
    </div>
  );
}

const openers = () => ["What time are you heading there?", "Who are you most excited to see?", "Meet before the doors open?"];

export default function ChatPanel({ chats, activeChatId, threadRequest, onSelectChat, onSendMessage, onUnvibe, nights = [], onOpenParty, isOpen, loading, error, onRetry }) {
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const reducedMotion = useReducedMotion();
  const activeChat = chats.find((chat) => chat.id === activeChatId) || chats[0];
  // New matches: nobody has written yet. Conversations: someone has, so a
  // person is only ever in one of the two.
  const fresh = useMemo(() => chats.filter((chat) => !chat.messages.length), [chats]);
  const started = useMemo(() => chats.filter((chat) => chat.messages.length), [chats]);
  const searching = query.trim().length > 0;
  const listed = useMemo(() => {
    const value = query.trim().toLowerCase();
    return value ? chats.filter((chat) => `${chat.name} ${chat.event}`.toLowerCase().includes(value)) : started;
  }, [chats, started, query]);

  // Arriving from a match or "Open chat" goes straight to that thread on phones.
  useEffect(() => {
    if (threadRequest) setMobileThreadOpen(true);
  }, [threadRequest]);

  const [sending, setSending] = useState(false);
  const scroller = useRef(null);
  const composer = useRef(null);
  const messageCount = activeChat?.messages.length || 0;
  const items = useMemo(() => threadItems(activeChat?.messages || []), [activeChat?.messages]);

  // The "+" tray: null, "menu", or one of "party", "meet", "sticker".
  const [tray, setTray] = useState(null);
  // Always land on the newest message: at once when changing chat, smoothly for new ones,
  // and again when the tray opens or closes and the space for messages changes.
  const shownChat = useRef(null);
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const switched = shownChat.current !== activeChat?.id;
    shownChat.current = activeChat?.id;
    box.scrollTo({ top: box.scrollHeight, behavior: switched || reducedMotion ? "auto" : "smooth" });
  }, [activeChat?.id, messageCount, mobileThreadOpen, isOpen, reducedMotion, tray]);
  // Unvibe asks first: it deletes the conversation. `confirming` holds the chat's id.
  const [confirming, setConfirming] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  const unvibe = async () => {
    if (!activeChat || removing) return;
    setRemoving(true);
    setRemoveError("");
    const removed = await onUnvibe(activeChat.profileId);
    setRemoving(false);
    if (removed) {
      setConfirming(null);
      setMobileThreadOpen(false);
    } else setRemoveError(`Could not unvibe with ${activeChat.name}. Please try again.`);
  };

  useEffect(() => setTray(null), [activeChat?.id]);
  useEffect(() => {
    if (!tray) return undefined;
    const onKey = (event) => event.key === "Escape" && setTray(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tray]);

  const sendAttachment = async (content) => {
    if (!activeChat || sending) return;
    setSending(true);
    const sent = await onSendMessage(activeChat.id, content);
    setSending(false);
    if (sent) setTray(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!activeChat || !draft.trim() || sending) return;
    setSending(true);
    const sent = await onSendMessage(activeChat.id, draft);
    if (sent) setDraft("");
    setSending(false);
  };

  const selectChat = (chatId, fromMobile = false) => {
    onSelectChat(chatId);
    if (fromMobile) setMobileThreadOpen(true);
  };

  const renderInbox = (mobile = false) => (
    <div className={`${mobile && mobileThreadOpen ? "hidden" : "flex"} min-h-0 flex-col md:flex`}>
      {/* On laptops the title lines up with the top of the chat window. */}
      <div className="flex h-[72px] shrink-0 items-center border-b border-line px-5 md:border-b-0 md:px-6 md:pt-4">
        <h2 className="text-lg font-semibold tracking-[-0.035em] text-ink">Messages</h2>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        <label className="mx-5 mt-4 flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-muted focus-within:ring-1 focus-within:ring-silver md:mx-6">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Search chats</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chats" className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
        </label>

        {!searching && fresh.length > 0 && (
          <section aria-labelledby="new-matches" className="pt-6">
            <h3 id="new-matches" className="mb-3 px-5 text-xs font-semibold text-ink md:px-6">New matches <span className="ml-1 font-normal text-muted">{fresh.length}</span></h3>
            <div className="flex gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:px-6">
              {fresh.map((chat) => {
                const selected = activeChat?.id === chat.id;
                return (
                  <button key={`match-${chat.id}`} type="button" onClick={() => selectChat(chat.id, mobile)} aria-pressed={selected} className="group w-16 shrink-0 text-center active:scale-[0.98]">
                    <span className={`relative mx-auto block aspect-[3/4] w-16 overflow-hidden rounded-xl ring-2 ring-offset-2 ring-offset-bg transition ${selected ? "ring-silver" : "ring-wine/70 group-hover:ring-wine"}`}>
                      <Image src={thumbOf(chat.image)} alt="" fill sizes="64px" unoptimized={chat.image.startsWith("/api/profile/media/")} className="object-cover" />
                    </span>
                    <span className={`mt-2 block truncate text-xs transition ${selected ? "text-ink" : "text-muted group-hover:text-ink"}`}>{chat.name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <h3 className="px-5 pb-1 pt-6 text-xs font-semibold text-ink md:px-6">{searching ? "Results" : "Conversations"}</h3>

        {loading ? (
          <div aria-label="Loading conversations" className="space-y-2 px-5 py-2 md:px-6">
            {[0, 1, 2].map((item) => <div key={item} className="h-[66px] animate-pulse rounded-xl bg-surface" />)}
          </div>
        ) : error ? (
          <div className="px-5 py-9 text-center">
            <p className="text-xs leading-5 text-red-200">{error}</p>
            <button type="button" onClick={() => onRetry()} className="mt-4 rounded-full border border-line px-4 py-2 text-xs text-ink active:scale-[0.98]">Try again</button>
          </div>
        ) : listed.length ? listed.map((chat) => {
          const last = chat.messages.at(-1);
          const selected = activeChat?.id === chat.id;
          // Their latest message, not yet read.
          const unread = last?.from === "them" && !last.readAt;
          const preview = !last ? "New match. Say hello." : last.from === "me" ? `You: ${last.text}` : last.text;
          return (
            <button key={chat.id} type="button" onClick={() => selectChat(chat.id, mobile)} aria-pressed={selected} className={`flex w-full items-center gap-3 px-5 py-3 text-left transition md:mx-3 md:w-[calc(100%-24px)] md:rounded-xl md:px-3 ${selected ? "md:bg-surface" : "hover:bg-surface/60"}`}>
              <span className="relative h-[52px] w-[39px] shrink-0 overflow-hidden rounded-lg border border-line">
                <Image src={thumbOf(chat.image)} alt="" fill sizes="48px" unoptimized={chat.image.startsWith("/api/profile/media/")} className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className={`min-w-0 flex-1 truncate text-sm text-ink ${unread ? "font-bold" : "font-semibold"}`}>{chat.name}</span>
                  {last && <span className={`shrink-0 text-[11px] tabular-nums ${unread ? "text-ink" : "text-muted"}`}>{listTime(new Date(last.createdAt))}</span>}
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className={`min-w-0 flex-1 truncate text-[13px] ${unread ? "font-medium text-ink" : "text-muted"}`}>{preview}</span>
                  {unread && <span className="h-2 w-2 shrink-0 rounded-full bg-wine"><span className="sr-only">Unread</span></span>}
                </span>
              </span>
            </button>
          );
        }) : searching ? (
          <p className="px-5 py-10 text-center text-xs text-muted">No chats match “{query.trim()}”.</p>
        ) : (
          <div className="px-5 py-8 md:px-6">
            <p className="text-sm text-ink">No conversations yet</p>
            <p className="mt-1 text-[13px] leading-5 text-muted">{fresh.length ? "Pick a new match above and say hello." : "When you and someone vibe, you can message them here."}</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderThread = (mobile = false) => (
    <div className={`${mobile && !mobileThreadOpen ? "hidden" : "flex"} min-h-0 flex-col md:flex md:py-4 md:pr-4`}>
      {/* On laptops the conversation sits in its own framed window beside the list. */}
      <div className="flex min-h-0 flex-1 flex-col md:overflow-hidden md:rounded-2xl md:border md:border-line md:bg-surface/40 md:shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)]">
      {activeChat ? (
        <>
          <header className="h-[72px] shrink-0 border-b border-line">
            <div className="flex h-full w-full items-center gap-3 px-5 md:px-8">
              {mobile && <button type="button" onClick={() => setMobileThreadOpen(false)} aria-label="Back to conversations" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-line hover:text-ink md:hidden"><ArrowLeft size={17} /></button>}
              <span className="relative h-11 w-[33px] shrink-0 overflow-hidden rounded-lg ring-1 ring-silver/30"><Image src={thumbOf(activeChat.image)} alt="" fill sizes="40px" unoptimized={activeChat.image.startsWith("/api/profile/media/")} className="object-cover" /></span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-ink">{activeChat.name}</p>
                <p className="mt-0.5 truncate text-xs text-muted">{[activeChat.age, activeChat.city].filter(Boolean).join(", ") || `Matched for ${activeChat.event}`}</p>
              </div>
              <button type="button" onClick={() => { setRemoveError(""); setConfirming(activeChat.id); }} aria-label={`Unvibe with ${activeChat.name}`} className="ml-auto flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold text-muted transition hover:bg-red-400/[0.08] hover:text-red-200 active:scale-[0.98]">
                <HeartOff size={15} /> <span className="hidden sm:inline">Unvibe</span>
              </button>
            </div>
          </header>
          {confirming === activeChat.id && (
            <div role="alertdialog" aria-label={`Unvibe with ${activeChat.name}`} className="shrink-0 border-b border-line bg-red-400/[0.06]">
              <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 md:px-8">
                <p className="min-w-0 flex-1 basis-60 text-[13px] leading-5 text-ink">
                  {removeError || `Remove your vibe with ${activeChat.name}? This also deletes your chat history.`}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setConfirming(null)} disabled={removing} className="min-h-10 rounded-full border border-line px-4 text-xs font-semibold text-ink transition hover:border-silver active:scale-[0.98] disabled:opacity-50">Cancel</button>
                  <button type="button" onClick={unvibe} disabled={removing} className="min-h-10 rounded-full bg-red-200 px-4 text-xs font-semibold text-red-950 transition hover:bg-red-100 active:scale-[0.98] disabled:cursor-wait disabled:opacity-60">{removing ? "Removing" : "Unvibe"}</button>
                </div>
              </div>
            </div>
          )}
          <NightCard chat={activeChat} />

          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {/* One readable column on wide screens. */}
            <div className="w-full px-5 pb-6 md:px-8">
              {messageCount ? (
                <p className="pb-5 pt-6 text-center text-xs text-muted">{matchedLine(activeChat.matchedAt)}</p>
              ) : (
                <div className="flex flex-col items-center px-4 pb-6 pt-12 text-center">
                  <span className="relative block h-20 w-[60px] overflow-hidden rounded-xl ring-1 ring-silver/30">
                    <Image src={thumbOf(activeChat.image)} alt="" fill sizes="64px" unoptimized={activeChat.image.startsWith("/api/profile/media/")} className="object-cover" />
                  </span>
                  <p className="mt-4 text-lg font-semibold tracking-[-0.03em] text-ink">{matchedLine(activeChat.matchedAt).replace("You matched", `You matched with ${activeChat.name}`)}</p>
                  <p className="mt-1 max-w-[34ch] text-sm leading-6 text-muted">Say hello and make plans for {activeChat.night?.name || activeChat.event}.</p>
                </div>
              )}

              <div className="flex flex-col">
                {items.map((item, index) => item.type === "day" ? (
                  // The first day label repeats "You matched yesterday" when it is the same day.
                  index === 0 && activeChat.matchedAt && dayLabel(new Date(activeChat.matchedAt)) === item.label ? null :
                  <p key={item.key} className="my-5 text-center text-xs text-muted">{item.label}</p>
                ) : (
                  <div key={item.key} className={`mt-3 flex flex-col first:mt-0 ${item.from === "me" ? "items-end" : "items-start"}`}>
                    <div className={`flex max-w-[78%] flex-col gap-0.5 sm:max-w-[68%] ${item.from === "me" ? "items-end" : "items-start"}`}>
                      {item.messages.map((message, index) => message.kind && message.kind !== "text" ? (
                        <div key={message.id} className="my-1"><MessageCard message={message} nights={nights} onOpenParty={onOpenParty} /></div>
                      ) : (
                        <p key={message.id} className={`w-fit break-words whitespace-pre-wrap rounded-[20px] px-4 py-2.5 text-[15px] leading-[22px] ${joined(item.from === "me", index, item.messages.length)} ${item.from === "me" ? "bg-gradient-to-b from-[#d3dae6] to-[#b3bdcd] text-bg" : "border border-line bg-surface text-ink"}`}>{message.text}</p>
                      ))}
                    </div>
                    <p className="mt-1.5 px-1 text-[11px] tabular-nums text-muted">{item.time}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="w-full shrink-0 px-5 pb-5 pt-2 md:px-8 md:pb-6">
            {tray && <AttachmentTray view={tray} onView={setTray} nights={nights} onSend={sendAttachment} sending={sending} />}
            {!tray && !draft && !activeChat.messages.some((message) => message.from === "me") && (
              <div className="mb-3 flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] md:flex-wrap md:overflow-visible" aria-label="Ways to start">
                {openers().map((line) => (
                  <button key={line} type="button" onClick={() => { setDraft(line); composer.current?.focus(); }} className="shrink-0 rounded-full border border-line px-3.5 py-2 text-[13px] text-muted transition hover:border-silver hover:text-ink active:scale-[0.98]">{line}</button>
                ))}
              </div>
            )}
            <form onSubmit={submit} className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 transition focus-within:border-silver/70 focus-within:shadow-[0_0_0_4px_rgba(184,196,214,0.08)]">
              <button type="button" onClick={() => setTray((value) => (value ? null : "menu"))} aria-label={tray ? "Close" : "Share a party, meeting point or sticker"} aria-expanded={Boolean(tray)} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition active:scale-95 ${tray ? "bg-line text-ink" : "text-muted hover:bg-line hover:text-ink"}`}>
                <Plus size={19} strokeWidth={2} className={`transition-transform duration-200 ${tray ? "rotate-45" : ""}`} />
              </button>
              <input ref={composer} aria-label={`Message ${activeChat.name}`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${activeChat.name}`} autoComplete="off" className="min-w-0 flex-1 bg-transparent py-2 text-base text-ink outline-none placeholder:text-muted md:text-[15px]" />
              <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-silver text-bg transition hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted disabled:hover:bg-line"><ArrowUp size={18} strokeWidth={2.25} /></button>
            </form>
          </div>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-line"><MessageCircle size={30} strokeWidth={1.4} className="text-ink" /></span>
          <p className="mt-5 text-lg font-semibold text-ink">Your messages</p>
          <p className="mt-2 max-w-[32ch] text-sm leading-6 text-muted">Match with someone to unlock a new conversation.</p>
        </div>
      )}
      </div>
    </div>
  );

  const panel = (mobile = false) => (
    <section aria-label="Matched clubber chats" className="grid h-full min-h-0 grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[360px_minmax(0,1fr)]">
      {renderInbox(mobile)}
      {renderThread(mobile)}
    </section>
  );

  return (
    <OverlayPortal>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="cl-page">
            {panel(true)}
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
}
