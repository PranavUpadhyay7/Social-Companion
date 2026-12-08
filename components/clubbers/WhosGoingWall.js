"use client";

// The who's-going wall (Wall.dc.html): every face at one party, those you share
// the most with first.

import { useEffect, useState } from "react";
import { PersonPhoto } from "./ClubberCard";
import { Flyer } from "./EventHeader";
import Overlays from "./Overlays";
import { MessageStage } from "./StageStates";
import { moveWithin } from "./keys";
import { useLineup } from "./useLineup";

const FILTERS = [["all", "All"], ["going", "Going"], ["interested", "Interested"]];
// Two rows of six, one place being the "more" tile.
const FIRST = 11;

function Tile({ person, onOpen }) {
  const going = person.status === "going";
  const note = person.swiped === "like" ? "Vibe sent" : person.swiped === "pass" ? "Passed" : person.caption;
  const name = [person.name, person.age].filter(Boolean).join(", ");
  return (
    <li>
      <button type="button" className="cl-walltile" aria-haspopup="dialog" aria-label={`${name}, ${going ? "going" : "interested"}. ${note}. Open profile`} onClick={() => onOpen(person)}>
        <PersonPhoto thumb src={person.image} sizes="(min-width: 1200px) 220px, (min-width: 600px) 33vw, 50vw" />
        <span className={going ? "cl-badge cl-tilebadge" : "cl-badge-quiet cl-tilebadge"}>{going ? "Going" : "Interested"}</span>
        <span className="cl-tilefade">
          <span className="cl-tilename">{name}</span>
          {note && <span className="cl-tilenote">{note}</span>}
        </span>
      </button>
    </li>
  );
}

export default function WhosGoingWall({ active, viewSwitch, onMessage, ...props }) {
  const state = useLineup({ active, ...props });
  const { data, status, load, parties, party, select, setViewing, viewing } = state;
  const [filter, setFilter] = useState("all");
  const [everyone, setEveryone] = useState(false);

  useEffect(() => setEveryone(false), [party?.id, filter]);

  const people = (party?.people || []).filter((person) => filter === "all" || person.status === filter);
  const trimmed = !everyone && people.length > FIRST + 1;
  const shown = trimmed ? people.slice(0, FIRST) : people;
  const rest = people.slice(shown.length);
  const counts = party ? { all: party.people.length, going: party.going, interested: party.interested } : null;
  const at = viewing ? people.findIndex((person) => person.id === viewing.id) : -1;

  return (
    <main className="cl-main cl-wall" inert={!active} aria-busy={status === "loading"} aria-label="Who's going">
      {status === "loading" && !data ? (
        <div className="cl-wallbody" aria-label="Loading people">
          <div className="cl-wallhead">
            <span className="cl-pulse h-10 w-64 rounded-xl bg-surface" />
            {viewSwitch}
          </div>
          <ul className="cl-grid">{Array.from({ length: 12 }, (_, index) => <li key={index} className="cl-pulse cl-walltile bg-skeleton" />)}</ul>
        </div>
      ) : status === "failed" ? (
        <>
          <div className="cl-wallhead justify-end">{viewSwitch}</div>
          <MessageStage title="People couldn't be loaded" text="Check your connection and try again." action={{ label: "Try again", run: load }} />
        </>
      ) : !party ? (
        <>
          <div className="cl-wallhead justify-end">{viewSwitch}</div>
          <MessageStage title="Pick a party first" text="Mark a party as Interested, or get on its guest list, and everyone going shows up here." action={{ label: "Browse events", href: "/events" }} />
        </>
      ) : (
        <div className="cl-wallbody">
          <div role="tablist" aria-label={data.isTonight ? "Tonight's parties" : `Parties on ${data.dateLabel}`} className="cl-partychips" onKeyDown={moveWithin}>
            {parties.map((item) => (
              <button key={item.id} type="button" role="tab" data-option aria-selected={item.id === party.id} tabIndex={item.id === party.id ? 0 : -1} className="cl-partychip" onClick={() => select(item.id)}>
                <Flyer src={item.image} />
                <span>
                  <span>{item.name}</span>
                  <span className="cl-num cl-chipcount">{item.going} GOING</span>
                </span>
              </button>
            ))}
          </div>

          <div className="cl-wallhead">
            <div className="cl-walltitle">
              <h1>Who&apos;s going to {party.name}</h1>
              <p><span className="cl-num">{party.dateLabel} · {party.time}</span> · {party.venue} · sorted by what you share</p>
            </div>
            <div className="cl-wallcontrols">
              <div role="tablist" aria-label="Filter" className="cl-tabs" onKeyDown={moveWithin}>
                {FILTERS.map(([id, label]) => (
                  <button key={id} type="button" role="tab" data-option className="cl-tab" aria-selected={filter === id} tabIndex={filter === id ? 0 : -1} onClick={() => setFilter(id)}>
                    {label} <span className="cl-num">{counts[id]}</span>
                  </button>
                ))}
              </div>
              {viewSwitch}
            </div>
          </div>

          {people.length === 0 ? (
            <p className="cl-wallempty">No one is listed {filter === "all" ? "for" : `as ${filter} for`} {party.name} yet.</p>
          ) : (
            <ul className="cl-grid">
              {shown.map((person) => <Tile key={person.id} person={person} onOpen={setViewing} />)}
              {trimmed && (
                <li>
                  <button type="button" className="cl-moretile" onClick={() => setEveryone(true)}>
                    <span className="cl-num">+{rest.length}</span>
                    <span>{rest.every((person) => person.status === "interested") ? "more interested" : "more people"}</span>
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      <Overlays state={state} event={party} viewerImage={data?.viewer.image} position={{ at: at + 1, of: people.length, tab: FILTERS.find(([id]) => id === filter)[1] }} onMessage={onMessage} />
    </main>
  );
}
