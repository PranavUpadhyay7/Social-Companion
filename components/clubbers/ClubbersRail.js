import { ChatIcon, CompassIcon, HeartIcon, PersonIcon } from "./icons";

const ITEMS = [
  ["discover", "Discover", CompassIcon],
  ["chats", "Chats", ChatIcon],
  ["vibes", "Vibes", HeartIcon],
  ["profile", "Profile", PersonIcon],
];

// Chats with an unread message from them.
export const unreadChats = (chats) => chats.filter((chat) => chat.messages?.some((message) => message.from === "them" && !message.readAt)).length;

// Left rail on larger screens, bottom tab bar on phones.
export default function ClubbersRail({ view, onChange, unread = 0, viewSwitch }) {
  return (
    <nav aria-label="Clubbers" className="cl-rail">
      <div className="cl-navlist">
        {ITEMS.map(([id, label, ItemIcon]) => {
          const count = id === "chats" ? unread : 0;
          return (
            <button key={id} type="button" className="cl-navitem" aria-current={view === id ? "page" : undefined} title={label} onClick={() => onChange(id)}>
              <span className="cl-navicon">
                <ItemIcon />
                {count > 0 && <span className="cl-unread cl-num" aria-hidden="true">{count}</span>}
              </span>
              <span>{label}{count > 0 && <span className="sr-only">, {count} unread</span>}</span>
            </button>
          );
        })}
      </div>
      {viewSwitch}
    </nav>
  );
}
