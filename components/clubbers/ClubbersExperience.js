"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProfilePanel from "./ProfilePanel";
import SwipeDeck from "./SwipeDeck";
import ChatPanel from "./ChatPanel";
import MatchesPanel from "./MatchesPanel";
import ClubbersRail, { unreadChats } from "./ClubbersRail";
import ViewSwitch from "./ViewSwitch";
import WhosGoingWall from "./WhosGoingWall";
import CommandCenter from "./CommandCenter";
import CityLineup from "./CityLineup";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { applyChatUpdates, mergeMessages, sameConversations } from "@/lib/chatMessages.mjs";
import { usePolling } from "@/lib/usePolling";

export default function ClubbersExperience({ initialLayout = "stage", initialEventId = null, initialView = "discover", initialChatId = null }) {
  const [layout, setLayout] = useState(initialLayout);
  const [eventId, setEventId] = useState(initialEventId);
  // The command centre and lineup have three columns, so they need a laptop.
  const wide = useMediaQuery("(min-width: 1280px)");
  const needsWidth = layout === "command" || layout === "lineup";
  const shown = needsWidth ? (wide === null ? null : wide ? layout : "stage") : layout;
  // Saves from every view queue here.
  const saving = useRef(Promise.resolve());
  const [chats, setChats] = useState([]);
  // My parties, for sharing one or setting a meeting point in a chat.
  const [nights, setNights] = useState([]);
  const [activeChatId, setActiveChatId] = useState(initialChatId);
  const [activeView, setActiveView] = useState(initialView);
  // A link to one conversation opens it straight away on phones.
  const [threadRequest, setThreadRequest] = useState(initialChatId ? 1 : 0);
  const [chatState, setChatState] = useState({ loading: true, error: "" });

  const cursorRef = useRef(null);
  const chatsRef = useRef(chats);
  chatsRef.current = chats;

  const loadChats = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setChatState({ loading: true, error: "" });
    try {
      const response = await fetch("/api/chat/bootstrap", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load chats.");

      cursorRef.current = payload.cursor || null;
      setChats(payload.conversations || []);
      setNights(payload.nights || []);
      // No chat opens by itself: the person picks one from the list.
      setActiveChatId((current) => (payload.conversations?.some((chat) => chat.id === current) ? current : null));
      setChatState({ loading: false, error: "" });
    } catch (error) {
      setChatState({ loading: false, error: error.message });
    }
  }, []);

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // While chats are open, ask only for what is new. A full reload happens when
  // a conversation appears or disappears.
  const checkForUpdates = useCallback(async () => {
    if (!cursorRef.current) return loadChats({ quiet: true });
    const response = await fetch(`/api/chat/updates?after=${encodeURIComponent(cursorRef.current)}`, { cache: "no-store" });
    if (!response.ok) return undefined;
    const payload = await response.json();
    if (payload.reload || !sameConversations(chatsRef.current, payload.conversationIds)) {
      return loadChats({ quiet: true });
    }
    cursorRef.current = payload.cursor;
    setChats((current) => applyChatUpdates(current, payload.messages));
    setChatState((current) => (current.error ? { loading: false, error: "" } : current));
    return undefined;
  }, [loadChats]);

  // Opening a chat reads it, and so does a message that arrives while it is open.
  const unreadInOpenChat = activeView === "chats" && chats.find((chat) => chat.id === activeChatId)?.messages.some((message) => message.from === "them" && !message.readAt);
  useEffect(() => {
    if (!unreadInOpenChat) return;
    const readAt = new Date().toISOString();
    setChats((current) =>
      current.map((chat) =>
        chat.id === activeChatId ? { ...chat, messages: chat.messages.map((message) => (message.from === "them" && !message.readAt ? { ...message, readAt } : message)) } : chat,
      ),
    );
    fetch(`/api/conversations/${activeChatId}/read`, { method: "POST" }).catch(() => {});
  }, [unreadInOpenChat, activeChatId, chats]);

  usePolling(checkForUpdates, 4000, activeView === "chats" || activeView === "vibes" || (activeView === "discover" && shown === "command"));

  // The view, party, page (Chats or Vibes) and open chat stay in the address, so a
  // refresh keeps them. Moving between pages adds a history step, so Back returns.
  const page = activeView === "chats" || activeView === "vibes" ? activeView : null;
  const lastPage = useRef(page);
  useEffect(() => {
    const params = new URLSearchParams();
    if (layout !== "stage") {
      params.set("view", layout);
      if (eventId) params.set("event", String(eventId));
    }
    if (page) params.set("tab", page);
    if (page === "chats" && activeChatId) params.set("chat", activeChatId);
    const query = params.toString();
    const url = query ? `/clubbers?${query}` : "/clubbers";
    const moved = lastPage.current !== page;
    lastPage.current = page;
    if (url === `${window.location.pathname}${window.location.search}`) return;
    if (moved) window.history.pushState(window.history.state, "", url);
    else window.history.replaceState(window.history.state, "", url);
  }, [layout, eventId, page, activeChatId]);

  // Back and Forward move between Discover, Chats and Vibes.
  useEffect(() => {
    const onPop = () => {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      const next = tab === "chats" || tab === "vibes" ? tab : null;
      lastPage.current = next;
      if (next === "chats" && params.get("chat")) setActiveChatId(params.get("chat"));
      setActiveView((current) => next || (current === "chats" || current === "vibes" ? "discover" : current));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const changeLayout = useCallback((next) => {
    setLayout(next);
    setActiveView("discover");
  }, []);

  // Both report back, so the deck can roll a card back when a save fails.
  // `event` is the party being browsed and `tab` the deck: a pass counts only there.
  const saveSwipe = useCallback(async (person, decision, event, tab) => {
    try {
      const response = await fetch("/api/matches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profileId: person.id, eventName: event?.name || "SceneMates night", eventId: event?.id ?? null, city: event?.city || "", tab: tab || "", decision }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not save that swipe.");
      if (!payload.matched || !payload.conversation) return { ok: true };
      setChats((current) => [payload.conversation, ...current.filter((chat) => chat.id !== payload.conversation.id)]);
      setChatState({ loading: false, error: "" });
      return { ok: true, conversation: payload.conversation };
    } catch (error) {
      return { ok: false, error: error.message };
    }
  }, []);

  const openThread = useCallback((chatId) => {
    setActiveChatId(chatId);
    setThreadRequest((value) => value + 1);
    setActiveView("chats");
  }, []);

  const showDiscover = useCallback(() => setActiveView("discover"), []);

  // A party card in a chat opens that party in Discover.
  const openParty = useCallback((partyId) => {
    setActiveView("discover");
    window.dispatchEvent(new CustomEvent("scenemates:open-party", { detail: partyId }));
  }, []);

  const removeVibe = useCallback(async (profileId) => {
    try {
      const response = await fetch("/api/matches", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profileId }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not remove this vibe.");

      const conversations = payload.conversations || [];
      setChats(conversations);
      setActiveChatId((current) => (conversations.some((chat) => chat.id === current) ? current : null));
      setChatState({ loading: false, error: "" });
      window.dispatchEvent(new Event("scenemates:matches-updated"));
      return true;
    } catch (error) {
      setChatState({ loading: false, error: error.message });
      return false;
    }
  }, []);

  // `content` is the text, or a party, meeting point or sticker: { kind, ... }.
  const sendMessage = async (chatId, content) => {
    const body = typeof content === "string" ? { text: content.trim() } : content;
    if (typeof content === "string" && !body.text) return false;

    try {
      const response = await fetch(`/api/conversations/${chatId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Message could not be sent.");

      setChats((current) =>
        current.map((chat) =>
          chat.id === chatId
            ? { ...chat, messages: mergeMessages(chat.messages, [payload.message]) }
            : chat,
        ),
      );
      setChatState({ loading: false, error: "" });
      return true;
    } catch (error) {
      setChatState({ loading: false, error: error.message });
      return false;
    }
  };

  const switcher = (placement) => <ViewSwitch view={shown || layout} wide={Boolean(wide)} onChange={changeLayout} placement={placement} />;
  const shared = { active: activeView === "discover", saving, initialEventId: eventId, onEvent: setEventId, onSwipeSave: saveSwipe, onMessage: openThread };

  return (
    <div className="cl-shell">
      <ClubbersRail view={activeView} onChange={setActiveView} unread={unreadChats(chats)} viewSwitch={switcher("rail")} />
      {shown === "stage" && <SwipeDeck {...shared} viewSwitch={switcher("header")} />}
      {shown === "wall" && <WhosGoingWall {...shared} viewSwitch={switcher("header")} />}
      {shown === "command" && <CommandCenter {...shared} chats={chats} />}
      {shown === "lineup" && <CityLineup {...shared} onShowWall={() => changeLayout("wall")} />}
      {shown === null && <main className="cl-main" aria-busy="true" />}
      <ChatPanel
        chats={chats}
        activeChatId={activeChatId}
        threadRequest={threadRequest}
        onSelectChat={setActiveChatId}
        onSendMessage={sendMessage}
        isOpen={activeView === "chats"}
        onUnvibe={removeVibe}
        nights={nights}
        onOpenParty={openParty}
        loading={chatState.loading}
        error={chatState.error}
        onRetry={loadChats}
      />
      <MatchesPanel open={activeView === "vibes"} chats={chats} onOpenChat={openThread} onUnvibe={removeVibe} />
      <ProfilePanel open={activeView === "profile"} onClose={showDiscover} />
    </div>
  );
}
