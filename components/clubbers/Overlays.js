"use client";

import ClubberProfileModal from "./ClubberProfileModal";
import MatchModal from "./MatchModal";

// The profile spread, the match moment and the error note, shared by every view.
export default function Overlays({ state, event, viewerImage, position, onMessage }) {
  const { viewing, setViewing, match, setMatch, block, swipe, error, status } = state;
  return (
    <>
      {error && status === "ready" && <p role="alert" className="cl-toast">{error}</p>}
      <ClubberProfileModal person={viewing} event={event} position={position} onClose={() => setViewing(null)} onBlock={block} onSwipe={(way) => swipe(way, viewing)} />
      {match && (
        <MatchModal
          person={match.person}
          event={event}
          viewerImage={viewerImage}
          onClose={() => setMatch(null)}
          onMessage={() => {
            setMatch(null);
            onMessage(match.conversation.id);
          }}
        />
      )}
    </>
  );
}
