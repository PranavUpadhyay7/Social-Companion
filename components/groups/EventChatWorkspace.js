"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import { mergeMessages } from "@/lib/chatMessages.mjs";
import { usePolling } from "@/lib/usePolling";

export default function EventChatWorkspace() {
  const [rooms, setRooms] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/event-chats", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "Event chats could not be loaded.");
        setRooms(payload.rooms || []);
        setActiveId(payload.rooms?.[0]?.eventId || null);
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  // Which room is on screen, and when it was last checked.
  const roomRef = useRef({ id: null, cursor: null });

  useEffect(() => {
    roomRef.current = { id: activeId, cursor: null };
    setMessages([]);
  }, [activeId]);

  const loadMessages = useCallback(async () => {
    if (!activeId) return;
    const { cursor } = roomRef.current;
    const query = cursor ? `?after=${encodeURIComponent(cursor)}` : "";
    const response = await fetch(`/api/event-chats/${activeId}/messages${query}`, { cache: "no-store" });
    const payload = await response.json();
    if (!response.ok || roomRef.current.id !== activeId) return;
    roomRef.current.cursor = payload.cursor;
    setMessages((current) => (payload.replace ? payload.messages : mergeMessages(current, payload.messages)));
  }, [activeId]);

  usePolling(loadMessages, 5000, Boolean(activeId));

  const send = async (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || !activeId) return;
    const response = await fetch(`/api/event-chats/${activeId}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
    const payload = await response.json();
    if (!response.ok) return setError(payload.error || "Message could not be sent.");
    setMessages((current) => mergeMessages(current, [payload.message]));
    setDraft("");
  };

  if (!rooms.length) return <div className="mt-10 border border-line bg-surface px-6 py-20 text-center"><MessageCircle className="mx-auto text-silver" /><h2 className="mt-5 text-3xl tracking-[-0.04em]">No event chat unlocked yet</h2><p className="mx-auto mt-3 max-w-[48ch] text-sm leading-6 text-muted">Your event community appears automatically after a ticket payment or guest-list confirmation.</p>{error && <p className="mt-4 text-xs text-red-200">{error}</p>}</div>;

  return <div className="mt-10 grid min-h-[560px] overflow-hidden border border-line bg-surface md:grid-cols-[280px_1fr]">
    <aside className="border-b border-line p-4 md:border-b-0 md:border-r"><p className="px-2 pb-4 font-mono text-[10px] uppercase tracking-[0.15em] text-muted">Your event communities</p>{rooms.map((room) => <button key={room.id} type="button" onClick={() => setActiveId(room.eventId)} className={`mb-2 w-full px-4 py-4 text-left text-sm ${activeId === room.eventId ? "bg-silver text-bg" : "bg-surface text-ink hover:bg-line"}`}>{room.eventName}<span className="mt-1 block text-[10px] opacity-65">Deletes {new Date(room.expiresAt).toLocaleString("en-IN")}</span></button>)}</aside>
    <section className="flex min-h-[420px] flex-col"><div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-5">{messages.map((message) => <p key={message.id} className="max-w-[75%] bg-surface px-4 py-3 text-sm leading-6 text-ink"><span className="mb-1 block font-mono text-[9px] text-silver">{message.senderProfileId.slice(-8)}</span>{message.text}</p>)}</div><form onSubmit={send} className="flex gap-2 border-t border-line p-4"><input value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={1200} placeholder="Message the event community" className="min-w-0 flex-1 bg-surface px-4 text-sm outline-none focus:ring-1 focus:ring-silver" /><button type="submit" disabled={!draft.trim()} className="flex h-12 w-12 items-center justify-center border border-line bg-surface text-ink transition hover:border-silver disabled:opacity-30"><Send size={17} /></button></form>{error && <p className="px-4 pb-3 text-xs text-red-200">{error}</p>}</section>
  </div>;
}
