"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ChevronRight, HeartOff, MessageCircle, Search, Send } from "lucide-react";
import OverlayPortal from "./OverlayPortal";
import { thumbOf } from "@/lib/thumb";

export default function ChatPanel({ chats, activeChatId, threadRequest, onSelectChat, onSendMessage, onUnvibe, isOpen, loading, error, onRetry }) {
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const reducedMotion = useReducedMotion();
  const activeChat = chats.find((chat) => chat.id === activeChatId) || chats[0];
  // Matches you have not written to yet. Once you send a message they move out of this row.
  const fresh = useMemo(() => chats.filter((chat) => !chat.messages.some((message) => message.from === "me")), [chats]);
  const filteredChats = useMemo(() => {
    const value = query.trim().toLowerCase();
    return value
      ? chats.filter((chat) => `${chat.name} ${chat.event}`.toLowerCase().includes(value))
      : chats;
  }, [chats, query]);

  // Arriving from a match or "Open chat" goes straight to that thread on phones.
  useEffect(() => {
    if (threadRequest) setMobileThreadOpen(true);
  }, [threadRequest]);

  const [sending, setSending] = useState(false);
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
    <div className={`${mobile && mobileThreadOpen ? "hidden" : "flex"} min-h-0 flex-col border-line md:flex md:border-r`}>
      {/* Same height as the conversation header, so one line runs across both columns. */}
      <div className="flex h-[72px] shrink-0 flex-col justify-center border-b border-line px-5 md:px-6">
        <h2 className="text-lg font-semibold tracking-[-0.035em] text-ink">Messages</h2>
        <p className="mt-0.5 text-xs text-muted">Chats open after you vibe</p>
      </div>

      <label className="mx-5 mt-4 flex items-center gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-muted focus-within:ring-1 focus-within:ring-silver md:mx-6">
        <Search size={15} />
        <span className="sr-only">Search chats</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people or events" className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted" />
      </label>

      {fresh.length > 0 && (
        <div className="px-5 pb-2 pt-5 md:px-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-semibold text-ink">New matches</p>
            <p className="text-xs text-muted">{fresh.length}</p>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
            {fresh.map((chat) => (
              <button key={`match-${chat.id}`} type="button" onClick={() => selectChat(chat.id, mobile)} className="w-[54px] shrink-0 text-center text-muted transition hover:text-ink active:scale-[0.98]">
                <span className="relative mx-auto block aspect-[3/4] w-[54px] overflow-hidden rounded-[10px] border border-line">
                  <Image src={thumbOf(chat.image)} alt="" fill sizes="54px" unoptimized={chat.image.startsWith("/api/profile/media/")} className="object-cover" />
                </span>
                <span className="mt-2 block truncate text-xs">{chat.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between px-5 pb-2 pt-3 md:px-6">
        <p className="text-xs font-semibold text-ink">Conversations</p>
        <p className="text-xs text-muted">Recent</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        {loading ? (
          <div aria-label="Loading conversations" className="space-y-2 px-5 py-2 md:px-6">
            {[0, 1, 2].map((item) => <div key={item} className="h-[66px] animate-pulse rounded-xl bg-surface" />)}
          </div>
        ) : error ? (
          <div className="px-4 py-9 text-center">
            <p className="text-xs leading-5 text-red-200">{error}</p>
            <button type="button" onClick={() => onRetry()} className="mt-4 rounded-full border border-line px-4 py-2 text-xs text-ink active:scale-[0.98]">Try again</button>
          </div>
        ) : filteredChats.length ? filteredChats.map((chat) => {
          const lastMessage = chat.messages.at(-1)?.text || "You matched. Say hello.";
          const selected = activeChat?.id === chat.id;
          return (
            <button key={chat.id} type="button" onClick={() => selectChat(chat.id, mobile)} aria-pressed={selected} className={`flex w-full items-center gap-3 px-5 py-3 text-left transition md:px-6 ${selected ? "md:bg-surface" : ""} hover:bg-surface/60`}>
              <span className="relative h-[52px] w-[39px] shrink-0 overflow-hidden rounded-lg border border-line">
                <Image src={thumbOf(chat.image)} alt="" fill sizes="48px" unoptimized={chat.image.startsWith("/api/profile/media/")} className="object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">{chat.name}</span>
                <span className="mt-0.5 block truncate text-[13px] text-muted">{lastMessage}</span>
              </span>
              {/* Phones open the conversation on its own screen; laptops show it alongside. */}
              <ChevronRight size={14} className="shrink-0 text-muted md:hidden" />
            </button>
          );
        }) : <p className="px-4 py-10 text-center text-xs text-muted">No chats match your search.</p>}
      </div>
    </div>
  );

  const renderThread = (mobile = false) => (
    <div className={`${mobile && !mobileThreadOpen ? "hidden" : "flex"} min-h-0 flex-col md:flex`}>
      {activeChat ? (
        <>
          <header className="h-[72px] shrink-0 border-b border-line">
            <div className="mx-auto flex h-full w-full max-w-[760px] items-center gap-3 px-5 md:px-8">
              {mobile && <button type="button" onClick={() => setMobileThreadOpen(false)} aria-label="Back to conversations" className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-line hover:text-ink md:hidden"><ArrowLeft size={17} /></button>}
              <span className="relative h-11 w-[33px] shrink-0 overflow-hidden rounded-lg"><Image src={thumbOf(activeChat.image)} alt="" fill sizes="40px" unoptimized={activeChat.image.startsWith("/api/profile/media/")} className="object-cover" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">{activeChat.name}</p>
                <p className="mt-1 truncate text-xs text-silver">Matched for {activeChat.event}</p>
              </div>
              <button type="button" onClick={() => { setRemoveError(""); setConfirming(activeChat.id); }} aria-label={`Unvibe with ${activeChat.name}`} className="ml-auto flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold text-muted transition hover:bg-red-400/[0.08] hover:text-red-200 active:scale-[0.98]">
                <HeartOff size={15} /> <span className="hidden sm:inline">Unvibe</span>
              </button>
            </div>
          </header>
          {confirming === activeChat.id && (
            <div role="alertdialog" aria-label={`Unvibe with ${activeChat.name}`} className="shrink-0 border-b border-line bg-red-400/[0.06]">
              <div className="mx-auto flex w-full max-w-[760px] flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 md:px-8">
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

          {/* Messages and the composer share one readable column on wide screens. */}
          <div className="mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col justify-end gap-2 overflow-y-auto px-5 py-6 md:px-8">
            {activeChat.messages.length ? activeChat.messages.map((message) => (
              <p key={message.id} className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm leading-6 ${message.from === "me" ? "ml-auto rounded-br-md bg-silver text-bg" : "mr-auto rounded-bl-md bg-surface text-ink"}`}>{message.text}</p>
            )) : (
              <div className="my-auto text-center">
                <span className="relative mx-auto block h-20 w-[60px] overflow-hidden rounded-xl border border-line"><Image src={thumbOf(activeChat.image)} alt="" fill sizes="80px" unoptimized={activeChat.image.startsWith("/api/profile/media/")} className="object-cover" /></span>
                <p className="mt-4 text-base font-semibold text-ink">You matched with {activeChat.name}</p>
                <p className="mx-auto mt-2 max-w-[32ch] text-sm leading-6 text-muted">Start a conversation and make plans for {activeChat.event}.</p>
              </div>
            )}
          </div>

          <form onSubmit={submit} className="mx-auto flex w-full max-w-[760px] shrink-0 gap-2 px-5 pb-5 pt-2 md:px-8 md:pb-6">
            <input aria-label={`Message ${activeChat.name}`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message" className="min-w-0 flex-1 rounded-full border border-line bg-transparent px-4 py-3 text-sm text-ink outline-none placeholder:text-muted focus:border-silver" />
            <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-silver active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"><Send size={16} /></button>
          </form>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full border border-line"><MessageCircle size={30} strokeWidth={1.4} className="text-ink" /></span>
          <p className="mt-5 text-lg font-semibold text-ink">Your messages</p>
          <p className="mt-2 max-w-[32ch] text-sm leading-6 text-muted">Match with someone to unlock a new conversation.</p>
        </div>
      )}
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
