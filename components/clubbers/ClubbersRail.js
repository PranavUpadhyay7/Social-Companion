import Link from "next/link";
import { ChatIcon, CompassIcon, HeartIcon, PersonIcon } from "./icons";

const ITEMS = [
  ["discover", "Discover", CompassIcon],
  ["chats", "Chats", ChatIcon],
  ["vibes", "Vibes", HeartIcon],
  ["profile", "Profile", PersonIcon],
];

// Left rail on larger screens, bottom tab bar on phones.
export default function ClubbersRail({ view, onChange, viewSwitch }) {
  return (
    <nav aria-label="Clubbers" className="cl-rail">
      <Link href="/" aria-label="SceneMates home" className="cl-logo">SM</Link>
      {ITEMS.map(([id, label, ItemIcon]) => (
        <button key={id} type="button" className="cl-navitem" aria-current={view === id ? "page" : undefined} title={label} onClick={() => onChange(id)}>
          <ItemIcon />
          <span>{label}</span>
        </button>
      ))}
      {viewSwitch}
    </nav>
  );
}
