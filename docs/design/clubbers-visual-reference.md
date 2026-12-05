# SceneMates · Clubbers: visual reference

Use this together with `clubbers-spec.md`. The spec says **what** to build; this file says **exactly how it looks**. The original design source for every screen is in `clubbers-reference/`. Those files hold the exact inline styles, so when this file and your guess disagree, copy the values from them.

- `clubbers-reference/*.dc.html` is design-tool markup, not app code. Read it for layout, sizes, colors and copy.
  - Template syntax: `{{ x }}` is a value, `<sc-for>` a loop, `<sc-if>` a condition. The data sits in the `<script>` at the bottom of each file.
  - Ignore `support.js`, `<x-dc>`, `<helmet>` and `DCLogic`. They belong to the design tool.
- `clubbers-reference/img/` holds the placeholder images:
  - `p1–p12.svg` are 3:4 portrait placeholders. `p6` is "you".
  - `f1–f5.svg` are 4:5 flyers: Saturday Tribe, Boiler Room 3.0, Deep Hours, Desi Bass, Sunset Sessions.
  - Copy them to `public/images/placeholders/` for mock data.

| Screen | Reference file |
|---|---|
| Event stage, 1440 (interactive) | `Main.dc.html` |
| Profile spread | `Profile.dc.html` |
| Who's-going wall | `Wall.dc.html` |
| Command center | `Command.dc.html` |
| City lineup | `Lineup.dc.html` |
| Match overlay | `Match.dc.html` |
| Empty state | `Empty.dc.html` |
| Loading | `Loading.dc.html` |
| Button states sheet | `Buttons.dc.html` |
| Event stage, 1280 | `Stage13.dc.html` |
| Event stage, 390 mobile | `Mobile.dc.html` |
| Profile, 390 mobile | `MobileProfile.dc.html` |

---

## 1. Overall feel

Cinematic, quiet and premium. Think of a dark venue with one spotlit person in the middle. There is a lot of near-black space, and the photo is always the brightest thing on screen. Chrome comes from silver text and hairlines, not from effects. Exactly one warm colour (wine) marks "yes, I'm in". Nothing glows, blurs or bounces.

## 2. Tokens

```css
:root{
  --bg:#0a0c0f; --surface:#12161b; --surface-hover:#1a2027; --skeleton:#161b21;
  --line:#232a33; --line-strong:#3a4552;
  --text:#eceff3; --muted:#8c96a3; --silver:#b8c4d6;
  --wine:#C2384F; --wine-hover:#A92E43; --on-wine:#FFFFFF;
  --photo-fade:linear-gradient(to top,rgba(10,12,15,.92),rgba(10,12,15,0));
  --font-sans:'Geist',ui-sans-serif,system-ui,sans-serif;
  --font-mono:'Geist Mono',ui-monospace,monospace;
}
```

**Type scale** (Geist; weight 500 for headings, 400 for everything else)

| Use | Size | Tracking | Colour |
|---|---|---|---|
| Match title | 72px | -0.05em, line-height 1 | text |
| Profile name (laptop) | 44px | -0.04em, line-height 1 | text |
| Page titles (wall, lineup) | 40–44px | -0.04em | text |
| Empty-state title | 36px | -0.04em | text |
| Card name, stage | 30px (28 in other views, 26 at 1280, 24 on mobile) | -0.03em | text |
| Event name in header chip | 24px (20 at 1280, 17 on mobile) | -0.03em, line-height 1 | text |
| Body / bio | 15px, line-height 1.6 | 0 | text |
| Reason line on card | 14px, line-height 1.4 | 0 | text |
| Meta (area · km) | 13px | 0 | silver |
| Section labels ("Your nights", "Music") | 13px, weight 500 | 0 | muted |
| Badges, rail labels, hints | 12px | 0 | — |
| Eyebrow ("TONIGHT · SAT 05 DEC") | 12px uppercase | 0.14–0.16em | muted |

Mono is used only for numbers: `SAT 05 DEC · 22:00`, `2.1 km`, tab counts, `3 / 8`, `0:08`, chat times (`21:14`, `FRI`). Dates are uppercase, the day number has two digits, times use the 24h clock, separators are ` · `.

**Radius:** cards and large photos 22px; peek cards and wall tiles 16–18px; small cards 14px; thumbnails 12px (90×120), 8px (≤48px wide), 6–7px (tiny); everything clickable that isn't a card is `999px`.

**Borders:** always 1px. `--line` by default, `--line-strong` for hover, active tab and shared tags, wine only for the selected event.

## 3. Shared components

### Left rail (laptop)
- Width 88px, full height, `border-right: 1px solid var(--line)`, padding 24px 0, items centred, gap 6px.
- Logo: a 40×40 box with radius 12px, a 1px line border and the text "SM" (13px, weight 600, -0.03em), followed by 28px of space.
- Nav items: 68px wide, padding 10px 0, radius 14px, stacked as a 20px stroke icon over a 12px label with a 6px gap.
  - Active: bg surface, 1px line border, text colour.
  - Inactive: muted, no background, turning text colour on hover.
- Icons are stroked 1.6px with no fill:
  - Discover: a circle with a compass needle
  - Chats: a speech box
  - Vibes: a heart
  - Profile: a head and shoulders
- At 1280: width 72px, logo 36×36, items are 48×48 icon-only squares with aria-labels.

### Bottom tab bar (mobile)
- Height 72px, `border-top` line, 4 equal grid columns, padding 8px 8px 12px.
- Each item is a 20px icon over a 12px label, gap 4px. The active item uses text colour, the others muted.

### Selected-event chip (stage header)
- Container: padding 6px 16px 6px 6px, radius 14px, bg surface, **1px wine border**, gap 12px.
- Contents, left to right:
  - flyer 44×55, radius 8px, object-fit cover
  - a column (gap 4px) with the event name (24px/500) and a 12px muted meta line: mono silver date/time, then ` · The Vault, Rajpur Road`
  - a wine **Going** badge, 8px from the column

### Segmented tabs
- Track: padding 4px, gap 6px, radius 999, bg surface, 1px line border.
- Each tab: padding 8px 16px, radius 999, 13px, with a mono count 8px after the label.
  - Active: bg `#232a33`, border `--line-strong`, text colour; the count stays muted.
  - Inactive: transparent background and border, muted text.
  - Hover (inactive): bg `#181d23`, text colour.

### Badges
- **Going / Going too:** bg wine, `#fff`, 12px/500, padding 4px 10px (3px 9px on small tiles), radius 999.
- **Interested:** bg `rgba(10,12,15,.78)` (when on a photo) or transparent, 1px `--line-strong` border, silver, 12px, padding 3px 9px.

### Buttons

| Button | Size | Background | Border | Text |
|---|---|---|---|---|
| Vibe | height 56, padding 0 32px (52 tall at 1280; 54×128 on mobile) | wine, hover `#A92E43` | none | `#fff`, 15px/500, 18px heart icon, gap 10 |
| Pass | height 56, padding 0 28px | surface, hover `#1a2027` | line, hover line-strong | text, 15px, 18px ✕ icon |
| Undo | 48×48 circle (44 at 1280) | transparent | line | silver, 18px curved-arrow icon |
| Primary (Send a message, Switch to Interests) | height 48–54, padding 0 24–30px | `#eceff3`, hover `#fff` | none | `#0a0c0f`, 15px/500 |
| Ghost secondary (Keep swiping) | height 48–54 | transparent or surface | line | text, 15px |

- Spacing: Undo, Pass and Vibe sit in a row with a 16px gap, centred.
- Focus: `outline: 2px solid var(--silver); outline-offset: 3px` on `:focus-visible` only.
- Disabled: `opacity:.38; cursor:not-allowed`, and hover does nothing.

### Keyboard hint row
- Sits 14px under the buttons, centred, 18px gap, 12px muted.
- Each key is a mono chip: 1px line border, radius 6px, padding 1px 6px, silver text (`←`, `→`, `Esc`), followed by its word.

### Person card (the hero element)
- Box: 3:4, radius 22px, 1px line border, bg surface (shown while the image loads), `overflow:hidden`. The image is `object-fit:cover; object-position:center`.
- **Story bars:** at top/left/right 12px, in a flex row with a 4px gap. Each bar is 3px tall with radius 2px. The active bar is `#eceff3`; the others are `rgba(236,239,243,.32)`. There is one bar per upload.
- **Tap zones:** invisible buttons covering the left and right 40% of the width, from 24px down to 60% of the height. Labels: "Previous photo" / "Next photo".
- **Bottom overlay:** anchored to the bottom, padding 96px 24px 22px (the top padding is room for the fade), background `--photo-fade`, a column with an 8px gap, `pointer-events:none`. It contains:
  1. A row (gap 10): the name `Ananya, 24` at 30px/500/-0.03em, then the wine **Going too** badge.
  2. `Rajpur Road · ` with `2.1 km` in mono, 13px silver.
  3. The reason line, 14px text: `Both going to Saturday Tribe · both like techno`.
- **Peek cards:** 258×344 (210×280 at 1280), radius 18px (16px at 1280), opacity .32, the same border. They show just the image with no overlay. The gap from the centre card is 44px (32px at 1280).

## 4. Screen by screen

### 4.1 Event stage, 1440 (`Main.dc.html`)
- Page: flex row with the rail, then main (padding 28px 40px 32px, column).
- Header row: space-between with the event chip on the left and the tabs on the right, wrapping on narrow screens.
- Stage: `flex:1`, centred, padding 28px 0 20px, laid out as peek | card 432×576 | peek.
- Buttons row, then the hint row.
- Match overlay, mounted over the whole page:
  - `position:absolute; inset:0; background:rgba(10,12,15,.96)`, a centred column with a 28px gap.
  - Content: eyebrow, title (56px here / 72px in the standalone screen), two 240–270px-wide 3:4 photos with a 20–22px gap, a 15px silver line, then the two buttons.

### 4.2 Profile spread (`Profile.dc.html`)
- Main padding 28px 48px 36px.
- Top bar: `← Back to Saturday Tribe` on the left (13px silver link with a chevron) and `3 / 8 in Same party` on the right (mono count).
- Body: a wrapping row with a 40px gap.
  - Photo group (gap 14):
    - hero 480×640, radius 22, with a 120px fade at the bottom and `1 / 5` in mono at bottom-left
    - a column of 5 thumbnails, 90×120 each, radius 12, gap 10
      - selected: silver border, opacity 1; others: line border, opacity .7
      - the video thumbnail has a pill at bottom-left with a play icon and mono `0:08`
  - Info column (max-width 520, min-height 640, column, gap 22):
    - name row: 44px name plus the Going too badge
    - meta: area · km in silver, then `she/her` in muted, gap 14
    - bio: 15px with line-height 1.6
    - **Why box:** surface bg, 1px line, radius 16, padding 18px 20px. Title at 13px/500 silver. List gap 10, 14px, each item starting with a 6px dot. The first dot (shared event) is wine; the rest are silver.
    - **Music:** label, then pills (13px, padding 6px 12px). Shared tags use a line-strong border and text colour; others use a line border and silver. Underneath, the 12px muted note "Silver outline = you share it".
    - **Her nights:** chips with a 32×40 flyer, name and either a mono date or "Interested".
    - **Split bar:** `margin-top:auto`, height 60, radius 999, 1px line border, overflow hidden, two `flex:1` halves (Pass on surface, Vibe on wine).

### 4.3 Who's-going wall (`Wall.dc.html`)
- Main padding 28px 40px 40px, column, gap 24.
- Event chips row (gap 10): each chip is a 32×40 flyer + name + mono `8 GOING` (12px muted). Selected: wine border; others: line border.
- Title row:
  - 40px title "Who's going to Saturday Tribe" with a meta line under it
  - filter tabs on the right: `All 22 / Going 8 / Interested 14`
- Grid: `repeat(6, minmax(0,1fr))`, gap 16.
- Tiles: 3:4, radius 16.
  - Badge at top-left, inset 10px.
  - Bottom fade (padding 48px 14px 12px) with `Name, age` at 16px/500 and a 12px silver reason ("Both like techno", "2 mutual vibes").
  - Hover: border goes to line-strong and the image scales to 1.03 over .3s.
- Last tile: a dashed line-strong 3:4 box with mono `+11` (28px) and "more interested".

### 4.4 Command center (`Command.dc.html`)
Three columns: 300px left (`border-right`) | flexible centre | 320px right (`border-left`).
- **Left column:** "Your nights" label, then rows of padding 8, radius 14, gap 12. Each row has a 48×60 flyer, then the name (14/500) over a mono date (12 muted), then a badge. The selected row has a wine border and surface bg. Ends with a "Find more parties" link.
- **Centre:** a header with the event title (26px) and a `Same party · 3 / 8` meta line, small tabs on the right; then the 420×560 card and Pass / Vibe.
- **Right column:**
  - "New vibes": label plus a mono count, then three 78×104 thumbnails (radius 12) with names under them.
  - "Recent chats": rows with a 39×52 photo (radius 8), name and mono time on one line, then a 13px muted last message (ellipsis). Row hover uses bg `#161b21`.

### 4.5 City lineup (`Lineup.dc.html`)
- Left section (flex 1, padding 32px 40px):
  - eyebrow `TONIGHT · SAT 05 DEC`
  - 44px title "Dehradun lineup"
  - 14px muted line ending with mono `42`
- Party rows (gap 8):
  - row: padding 10px 18px 10px 10px, radius 16, gap 18, 1px line border; the selected row has a wine border and surface bg
  - contents: 56×70 flyer; name (17/500) over a meta line (mono time + venue); an avatar stack of 27×36 3:4 tiles, radius 7, 2px bg-coloured border, -8px overlap; `8 going` with a mono number; a wine Going badge only on the user's own night
- Right aside (500px, `border-left`, padding 32px 40px):
  - "Going to {party}" with a mono `1 / N`
  - the 420×560 card, then Pass / Vibe
  - selecting a row swaps the card

### 4.6 Match overlay (`Match.dc.html`)
- Full-screen bg, centred column with a 30px gap.
- Close pill at top-right: ✕ plus mono `Esc`, ghost style.
- Eyebrow `SATURDAY TRIBE · THE VAULT · 22:00`, then the 72px title.
- Two 270×360 3:4 photos, each with a 13px muted caption ("You", "Ananya, 24"). Between them sits a 44px wine circle holding a white heart.
- A 16px silver line (max-width 460), then **Send a message** (primary) and **Keep swiping** (ghost).

### 4.7 Empty state (`Empty.dc.html`)
- The same header, with the Same party count at `0`.
- A centred column (gap 18) containing:
  - three 72×96 3:4 tiles: two faded photos at .35 opacity and one dashed empty tile
  - a 36px title, "You've seen everyone going to Saturday Tribe"
  - a 15px muted paragraph with mono counts
  - **Switch to Interests** (primary) and **Switch to City** (ghost)
  - an "Undo last pass" link

### 4.8 Loading (`Loading.dc.html`)
- The header stays real.
- Tabs become three pill skeletons: 130 / 108 / 80 wide, 34 tall.
- Card skeleton: 432×576, bg `#161b21`. Its story bars are `#232a33`, with three text bars at the bottom (55%×26, 38%×14, 80%×14).
- The peeks are surface boxes at .5 opacity.
- Pulse: opacity 1 → .55 → 1 over 1.6s ease-in-out, switched off under reduced motion.
- All buttons are disabled.
- Status line: "Finding people going to Saturday Tribe".

### 4.9 Collapse, 1280 (`Stage13.dc.html`)
- 72px icon rail.
- Main padding 22px 32px 24px.
- Chip flyer 36×45, event name 20px; the venue is shortened to "The Vault".
- Tabs padding 7px 14px.
- Card 390×520, peeks 210×280, gap 32.
- Undo 44px, Pass and Vibe 52px tall.
- No keyboard hint row.

### 4.10 Mobile, 390 (`Mobile.dc.html`, `MobileProfile.dc.html`)
- **Stage:**
  - Header padding 20px 16px 0, column, gap 12.
  - Event chip: full width, 34×42 flyer, 17px name, Going badge on the right.
  - Tabs: full-width track, each tab `flex:1`, 36px tall.
  - Card: 342×456 with radius 20. Name 24px, overlay padding 72px 18px 16px, story bars inset 10px.
  - No peeks.
  - Buttons: Undo 48, Pass 54×128, Vibe 54×128, gap 12.
  - Bottom tab bar.
- **Profile:**
  - Hero 390×520 (3:4) pinned to the top, with story bars, a 44px round back button at top-left (bg `rgba(10,12,15,.72)`, line border) and a mono `1 / 5` pill at top-right.
  - A sheet starts at y=480: bg `--bg`, `border-top` line, radius 22px 22px 0 0, padding 18px 18px 0, column, gap 12. It contains:
    - name (28px) plus badge
    - meta
    - a compact Why box (radius 14, padding 12px 14px, one 13px line)
    - tag pills (12px, padding 5px 10px)
    - a one-line bio with an ellipsis
  - Split Pass | Vibe bar fixed 16px from the sides and 18px from the bottom, 56px tall.

## 5. Copy and data used in the designs

- **People** (name, age, area, km): Ananya 24 Rajpur Road 2.1 · Kabir 26 Jakhan 3.4 · Ishita 23 Dalanwala 1.2 · Rohan 25 Vasant Vihar 5.8 · Meher 22 Sahastradhara Road 6.5 · Tanvi 24 Race Course 2.9 · Vihaan 25 Clement Town 9.1 · Naina 23 Hathibarkala 3.0 · Zoya 26 Prem Nagar 7.2 · Sanya 24 Kishan Nagar 4.4 · Dev 28 Mussoorie Road 5.1.
- **Events:**
  - Saturday Tribe: The Vault, Rajpur Road, 22:00 (the user is going)
  - Boiler Room 3.0: Hangar 9, Sahastradhara Road, 23:00
  - Desi Bass: Basement Social, Dalanwala, 22:30
  - Deep Hours: Loft 33, Jakhan, 22:30
  - Sunset Sessions: Terrace 21, Malsi, 17:00
- **Reason patterns:**
  - "Both going to {event} · both like {genre}"
  - "Both going · {n} mutual vibes"
  - "Both interested in {event} · both like {genre}"
  - "Going to {other event} at {venue} tonight · both like {genre}"
  - Keep reasons to one line and join parts with ` · `.

## 6. Do / don't checklist

- ✅ Person images are 3:4 everywhere. ❌ No circle avatars.
- ✅ Wine appears only on Vibe, Going and Going too badges, the selected event's border, and the first why-dot and match heart.
- ✅ Text never goes below 12px. Numbers are mono.
- ✅ The photo fade is the only gradient.
- ❌ No purple, glow, blur, glass, neon, emoji or compatibility %.
