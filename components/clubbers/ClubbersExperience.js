"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ProfilePanel from "./ProfilePanel";
import SwipeDeck from "./SwipeDeck";
import ChatPanel from "./ChatPanel";
import MatchesPanel from "./MatchesPanel";
import ClubbersRail from "./ClubbersRail";
import { applyChatUpdates, mergeMessages, sameConversations } from "@/lib/chatMessages.mjs";
import { usePolling } from "@/lib/usePolling";

export default function ClubbersExperience() {
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeView, setActiveView] = useState("discover");
  const [threadRequest, setThreadRequest] = useState(0);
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
      setActiveChatId((current) =>
        payload.conversations?.some((chat) => chat.id === current)
          ? current
          : payload.conversations?.[0]?.id || null,
      );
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

  usePolling(checkForUpdates, 4000, activeView === "chats");

  // Both report back, so the deck can roll a card back when a save fails.
  const saveSwipe = useCallback(async (person, decision, eventName) => {
    try {
      const response = await fetch("/api/matches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profileId: person.id, eventName: eventName || "SceneMates night", decision }),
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

  const undoSwipe = useCallback(async (profileId) => {
    try {
      const response = await fetch("/api/matches/undo", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ profileId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Could not undo that swipe.");
      return { ok: true };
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
      setActiveChatId((current) =>
        conversations.some((chat) => chat.id === current)
          ? current
          : conversations[0]?.id || null,
      );
      setChatState({ loading: false, error: "" });
      window.dispatchEvent(new Event("scenemates:matches-updated"));
      return true;
    } catch (error) {
      setChatState({ loading: false, error: error.message });
      return false;
    }
  }, []);

  const sendMessage = async (chatId, text) => {
    const cleanText = text.trim();
    if (!cleanText) return false;

    try {
      const response = await fetch(`/api/conversations/${chatId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: cleanText }),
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

  return (
    <div className="cl-shell">
      <ClubbersRail view={activeView} onChange={setActiveView} />
      <SwipeDeck active={activeView === "discover"} onSwipeSave={saveSwipe} onUndoSave={undoSwipe} onMessage={openThread} />
      <ChatPanel
        chats={chats}
        activeChatId={activeChatId}
        threadRequest={threadRequest}
        onSelectChat={setActiveChatId}
        onSendMessage={sendMessage}
        isOpen={activeView === "chats"}
        onClose={showDiscover}
        loading={chatState.loading}
        error={chatState.error}
        onRetry={loadChats}
      />
      <MatchesPanel open={activeView === "vibes"} onClose={showDiscover} chats={chats} onOpenChat={openThread} onUnvibe={removeVibe} />
      <ProfilePanel open={activeView === "profile"} onClose={showDiscover} />
    </div>
  );
}
