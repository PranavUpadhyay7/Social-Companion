# SceneMates design system

Direction: **Chrome Night**. Steel and silver on near-black, one wine accent.
Calm and confident, built for scanning events at night on a phone. Not based on
real-site research (UXKIN was not connected); it extends the tokens already in
`app/globals.css`.

## Color (tokens in `app/globals.css`, never raw hex)
| Token | Value | Role |
|---|---|---|
| `bg` | #0a0c0f | page background |
| `surface` | #12161b | cards, inputs, buttons |
| `line` | #232a33 | borders, dividers |
| `ink` | #eceff3 | headings, primary text (contrast 16:1 on bg) |
| `muted` | #8c96a3 | secondary text (6:1 on bg) |
| `silver` | #b8c4d6 | labels, hover borders, active chip |
| `wine` / `wine-hover` | #c2384f / #a92e43 | ONLY the active "Going" state |

## Typography
- Inter: headings and body. Weights 400, 500. Tight tracking on large sizes (-0.045em).
- JetBrains Mono: small uppercase labels only (dates, chips, buttons), 10-11px, tracking 0.14-0.2em.
- Cormorant Garamond: modal headings only.
- Scale: 10 label, 13 small, 14/16 body, 20 card title, 30/40 section, 48-72 page title.

## Spacing and shape
- 4-based scale. Page gutter 20px (phone), 32px (sm), 40px (lg). Max width 1920px.
- Radius (events page): 8px cards and pop-ups, 6px buttons, chips, inputs and inner tiles. Full circles only for avatars and count dots.
- Shadow: none. Depth comes from borders and surface colour.

## Components
- **Chip**: 6px radius, line border, mono 10px uppercase. Selected = silver fill, bg text. Min height 40px.
- **Button (primary)**: 6px radius, silver border, ink text. **Going (active)**: wine fill.
- **Event card**: image 4:3 on top, details below on surface, 1px line border, hover lifts the border to silver.

## Imagery
- Photos keep hard, crisp edges: no zoom or scale on hover, no gradient fading into the card, no backdrop blur on overlays.
- Every photo ends at a 1px `line` border and has a faint inner ring (white at 10%).
- Photos use `object-cover`, quality 90, and a `sizes` value that matches the real column width.
- Overlays on photos (date tile) are solid `bg`, never translucent.
- Icons: lucide-react, 13-16px.

## Clubbers page (`/clubbers`)
This page follows `docs/design/clubbers-visual-reference.md`; where it differs
from the rules above, that file wins here only.
- Fonts: Geist for text, Geist Mono for numbers. Nothing below 12px.
- Extra tokens: `surface-hover` #1a2027, `line-strong` #3a4552, `skeleton`
  #161b21, `tab-hover` #181d23.
- Look (from Dec 2026): minimal and editorial, in the spirit of a premium club
  site. Large uppercase Geist titles with tight tracking (-0.05em), small
  uppercase Geist Mono labels (12px, +0.08em), plain-word controls, and no
  pills, glows or shadows.
- Wine is a 6px dot only: before "Going" / "Going too" labels, and the match
  heart. Vibe is the off-white (`ink`) button; Pass is a hairline outline.
- Corners: photos and cards 4px, buttons 4px, menus 4px. Avatars stay round.
- Tabs are mono words; the chosen one is ink with a 1px underline.
- Every person image is a 3:4 portrait. Event flyers are 4:5.
- The only gradient is the dark fade at the bottom of photos.
- Layout: bottom tabs below 768px; from 768px, a 72px icon rail with no logo
  (88px with mono labels from 1440px). The active item gets a 2px ink bar, and
  unread chats show as a small number.
- Discover: the person's picture is the centre of the page. From 1100px it uses
  three columns. On the left is the party (Going label, title at 40-72px, date
  and venue, tabs stacked). The card with Undo / Pass / Vibe at its width sits
  in the middle. On the right, at the bottom, is why this person is here, the
  shared music, Full profile, and a "01 / 14" count. Below 1100px it is one
  column with the card centred.
- City tab: everyone whose profile is in the party's city, going to an event
  there first, then interested, then "No plans yet". People who turn off
  "Show me in Clubbers" in Settings (on by default) never appear.
- Card caption: a mono label (Going too, area / distance), then the name in
  uppercase. Pictures are thin 2px bars on the right edge.
- Views: Stage (default), Wall, Command and Lineup, picked from the button at
  the foot of the rail (beside the header on phones). Command and Lineup need
  1280px.
- Discover controls: sideways (drag, trackpad, arrow keys, buttons) passes or
  vibes; up and down (drag, wheel, arrow keys, the bars on the card) moves
  through pictures. Z undoes and Enter opens the profile.
- Demo people use drawn stand-ins. Real photos go in
  `public/images/people/<name>/` (up to five, first one is the main picture).
