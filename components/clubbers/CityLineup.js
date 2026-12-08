"use client";

// The city lineup (Lineup.dc.html): that night's parties on the left, the people
// going to the picked one on the right.

import Image from "next/image";
import { PersonPhoto } from "./ClubberCard";
import CardSlot, { PassVibe } from "./CardSlot";
import Overlays from "./Overlays";
import { MessageStage } from "./StageStates";
import { moveWithin } from "./keys";
import { useLineup } from "./useLineup";
import { thumbOf } from "@/lib/thumb";

function PartyRow({ party, selected, onPick }) {
  return (
    <button type="button" role="option" data-option aria-selected={selected} tabIndex={selected ? 0 : -1} className="cl-party" onClick={onPick}>
      <span className="cl-partyflyer"><Image src={thumbOf(party.image)} alt="" fill sizes="56px" unoptimized={party.image.startsWith("/api/")} /></span>
      <span className="cl-partytext">
        <span>{party.name}</span>
        <span><span className="cl-num">{party.time}</span> · {party.venue}</span>
      </span>
      <span className="cl-stack" aria-hidden="true">
        {party.people.filter((person) => person.status === "going").slice(0, 4).map((person) => (
          <span key={person.id}><PersonPhoto thumb src={person.image} sizes="27px" /></span>
        ))}
      </span>
      <span className="cl-partycount"><span className="cl-num">{party.going}</span> going</span>
      <span className="cl-partymine">{party.myStatus === "going" && <span className="cl-badge">Going</span>}</span>
    </button>
  );
}

export default function CityLineup({ active, onMessage, onShowWall, ...props }) {
  const state = useLineup({ active, ...props });
  const { data, status, load, parties, party, total, select, swipe, setViewing, direction, viewing, match } = state;

  const going = party?.people.filter((person) => person.status === "going") || [];
  const queue = going.filter((person) => !person.swiped);
  const current = queue[0];
  const position = { at: going.length - queue.length + 1, of: going.length, tab: "Going" };
  const when = data?.isTonight ? "tonight" : "that night";

  const onKeyDown = (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || viewing || match) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    swipe(event.key === "ArrowRight" ? 1 : -1, current);
  };

  return (
    <main className="cl-main cl-lineup" inert={!active} aria-busy={status === "loading"} aria-label="City lineup">
      {status === "loading" && !data ? (
        <section className="cl-parties" aria-label="Loading parties">
          <span className="cl-pulse h-11 w-72 rounded-xl bg-surface" />
          {Array.from({ length: 5 }, (_, index) => <span key={index} className="cl-pulse h-[92px] rounded-2xl bg-skeleton" />)}
        </section>
      ) : status === "failed" ? (
        <MessageStage title="The lineup couldn't be loaded" text="Check your connection and try again." action={{ label: "Try again", run: load }} />
      ) : !party ? (
        <MessageStage title="Pick a party first" text="Mark a party as Interested, or get on its guest list, to see that night's lineup." action={{ label: "Browse events", href: "/events" }} />
      ) : (
        <>
          <section className="cl-parties" aria-label={`${data.isTonight ? "Tonight" : data.dateLabel} in ${data.city}`}>
            <div className="cl-lineuphead">
              <div className="cl-eyebrow">{data.isTonight && "Tonight · "}<span className="cl-num">{data.dateLabel}</span></div>
              <h1>{data.city} lineup</h1>
              <p>Pick a party to see who&apos;s going. <span className="cl-num">{total}</span> {total === 1 ? "person is" : "people are"} out {when}.</p>
            </div>
            <div role="listbox" aria-label="Parties" className="cl-partylist" onKeyDown={(event) => moveWithin(event, { vertical: true })}>
              {parties.map((item) => <PartyRow key={item.id} party={item} selected={item.id === party.id} onPick={() => select(item.id)} />)}
            </div>
          </section>

          <aside className="cl-side" aria-label="Who's going" tabIndex={0} onKeyDown={onKeyDown}>
            <div className="cl-sidehead">
              <span>Going to <strong>{party.name}</strong></span>
              {current && <span className="cl-num">{position.at} / {position.of}</span>}
            </div>
            {current ? (
              <div className="cl-solo">
                <CardSlot cardKey={`${party.id}-${current.id}`} person={current} direction={direction} onSwipe={(way) => swipe(way, current)} onOpen={setViewing} />
                <PassVibe onPass={() => swipe(-1, current)} onVibe={() => swipe(1, current)} />
              </div>
            ) : (
              <div className="cl-empty">
                <h2>{going.length ? "You've seen everyone going" : "No one's listed yet"}</h2>
                <p>{going.length ? "Pick another party, or look back over everyone on the wall." : "People appear here when they join the guest list."}</p>
                <button type="button" className="cl-ghost" onClick={onShowWall}>See the wall</button>
              </div>
            )}
          </aside>
        </>
      )}

      <Overlays state={state} event={party} viewerImage={data?.viewer.image} position={position} onMessage={onMessage} />
    </main>
  );
}
