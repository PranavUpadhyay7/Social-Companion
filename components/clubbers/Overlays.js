"use client";

import ClubberProfileModal from "./ClubberProfileModal";
import MatchModal from "./MatchModal";
import PassedPanel from "./PassedPanel";

// The profile spread, the match moment, the Passed list and the error note,
// shared by every view.
export default function Overlays({ state, event, viewerImage, position, onMessage }) {
  const { viewing, setViewing, match, setMatch, block, swipe, error, status, passedOpen, vibePassed, closePassed } = state;
  return (
    <>
      {error && status === "ready" && <p role="alert" className="cl-toast">{error}</p>}
      <ClubberProfileModal person={viewing} event={event} position={position} onClose={() => setViewing(null)} onBlock={block} onSwipe={(way) => swipe(way, viewing)} />
      <PassedPanel
        open={Boolean(passedOpen)}
        onClose={closePassed || (() => {})}
        onVibe={vibePassed}
        onMessage={(conversationId) => {
          closePassed(true);
          onMessage(conversationId);
        }}
      />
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
