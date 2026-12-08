"use client";

// The command centre (Command.dc.html): my nights, the deck, and the people I
// have already matched with, side by side.

import Image from "next/image";
import Link from "next/link";
import { chatTime } from "@/lib/deck.mjs";
import { PersonPhoto } from "./ClubberCard";
import CardSlot, { PassVibe } from "./CardSlot";
import { TAB_LABELS } from "./EventHeader";
import Overlays from "./Overlays";
import { EmptyStage, MessageStage } from "./StageStates";
import { moveWithin } from "./keys";
import { useDeck } from "./useDeck";
import { thumbOf } from "@/lib/thumb";

function Nights({ events, selectedId, onSelect }) {
  return (
    <aside className="cl-mine" aria-label="Your nights">
      <h2 className="cl-label">Your nights</h2>
      {events.map((night) => (
        <button key={night.id} type="button" className="cl-night" aria-pressed={night.id === selectedId} onClick={() => night.id !== selectedId && onSelect(night.id)}>
          <span className="cl-nightart"><Image src={thumbOf(night.image)} alt="" fill sizes="48px" unoptimized={night.image.startsWith("/api/")} /></span>
          <span className="cl-nighttext">
            <span>{night.name}</span>
            <span className="cl-num">{night.dateLabel} · {night.time}</span>
          </span>
          <span className={night.status === "going" ? "cl-badge" : "cl-badge-quiet"}>{night.status === "going" ? "Going" : "Interested"}</span>
        </button>
      ))}
      <Link href="/events" className="cl-more">Find more parties</Link>
    </aside>
  );
}

const Face = ({ chat, className }) => <span className={className}>{chat.image && <PersonPhoto thumb src={chat.image} sizes="78px" />}</span>;

// A match with nothing said yet is a new vibe; once someone writes, it is a chat.
function VibesAndChats({ chats, onOpen }) {
  const fresh = chats.filter((chat) => !chat.messages.length);
  const recent = chats
    .filter((chat) => chat.messages.length)
    .sort((a, b) => b.messages.at(-1).createdAt.localeCompare(a.messages.at(-1).createdAt))
    .slice(0, 5);
  return (
    <aside className="cl-social" aria-label="Vibes and chats">
      <section>
        <div className="cl-sociallabel">
          <h2 className="cl-label">New vibes</h2>
          <span className="cl-num">{fresh.length}</span>
        </div>
        {fresh.length ? (
          <ul className="cl-fresh">
            {fresh.slice(0, 3).map((chat) => (
              <li key={chat.id}>
                <button type="button" aria-label={`Open chat with ${chat.name}`} onClick={() => onOpen(chat.id)}>
                  <Face chat={chat} className="cl-freshface" />
                  <span>{chat.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cl-quiet">New matches you haven&apos;t messaged yet show up here.</p>
        )}
      </section>
      <section>
        <h2 className="cl-label">Recent chats</h2>
        {recent.length ? (
          <ul className="cl-recent">
            {recent.map((chat) => {
              const last = chat.messages.at(-1);
              return (
                <li key={chat.id}>
                  <button type="button" onClick={() => onOpen(chat.id)}>
                    <Face chat={chat} className="cl-recentface" />
                    <span className="cl-recenttext">
                      <span><span>{chat.name}</span><span className="cl-num">{chatTime(last.createdAt)}</span></span>
                      <span>{last.from === "me" && "You: "}{last.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="cl-quiet">Nothing here yet.</p>
        )}
      </section>
    </aside>
  );
}

export default function CommandCenter({ active, chats, onMessage, ...deckProps }) {
  const state = useDeck({ active, ...deckProps });
  const { data, status, load, selected, tab, setTab, deck, current, counts, swipe, onKeyDown, setViewing, direction } = state;
  const of = deck.seen.length + deck.queue.length;
  const position = { at: deck.seen.length + 1, of, tab: TAB_LABELS[tab] };

  return (
    <main className="cl-main cl-command" inert={!active} aria-busy={status === "loading"} aria-label="Command centre">
      <Nights events={data?.events || []} selectedId={selected?.id} onSelect={load} />

      <section className="cl-centre" aria-label="Cards. Left arrow to pass, right arrow to vibe." tabIndex={0} onKeyDown={onKeyDown}>
        {status === "failed" ? (
          <MessageStage title="People couldn't be loaded" text="Check your connection and try again." action={{ label: "Try again", run: () => load() }} />
        ) : status === "ready" && !selected ? (
          <MessageStage title="Pick a party first" text="Mark a party as Interested, or get on its guest list, and the people connected to it show up here." action={{ label: "Browse events", href: "/events" }} />
        ) : (
          <>
            <div className="cl-centrehead">
              <div>
                <h1>{selected?.name || "Clubbers"}</h1>
                <span>{TAB_LABELS[tab]}{current && <> · <span className="cl-num">{position.at} / {of}</span></>}</span>
              </div>
              <div role="tablist" aria-label="Who to show" className="cl-tabs" onKeyDown={moveWithin}>
                {Object.entries(TAB_LABELS).map(([id, label]) => (
                  <button key={id} type="button" role="tab" data-option className="cl-tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {status === "loading" ? (
              <div className="cl-solo" aria-label="Loading people">
                <div className="cl-slot"><div className="cl-card"><div className="cl-pulse absolute inset-0 bg-skeleton" /></div></div>
                <PassVibe disabled />
              </div>
            ) : current ? (
              <div className="cl-solo">
                <CardSlot cardKey={`${tab}-${current.id}`} person={current} direction={direction} onSwipe={swipe} onOpen={setViewing} />
                <PassVibe onPass={() => swipe(-1)} onVibe={() => swipe(1)} />
              </div>
            ) : (
              <EmptyStage tab={tab} event={selected} events={data?.events} counts={counts} seen={deck.seen} limit={data?.limit} onTab={setTab} onEvent={(id) => load(id)} onPassed={() => state.setPassedOpen(true)} onResetDemo={data?.demo ? state.resetDemo : null} />
            )}
          </>
        )}
      </section>

      <VibesAndChats chats={chats} onOpen={onMessage} />
      <Overlays state={state} event={selected} viewerImage={data?.viewer.image} position={position} onMessage={onMessage} />
    </main>
  );
}
