# SceneMates · Clubbers page: design spec

Source: the "SceneMates · Clubbers" design canvas (Dec 2026). It covers 5 laptop layouts, the Event stage states, and 1280 / 390 collapses.

**For the exact look, see `clubbers-visual-reference.md` (every size, colour and spacing) and `clubbers-reference/` (the original design source for each screen, plus the placeholder images). Match them closely.**

This spec redesigns `/clubbers`. Rework the existing files rather than starting over:
`app/clubbers/page.js`, `components/clubbers/ClubbersExperience.js`, `SwipeDeck.js`, `ClubberCard.js`,
`ClubberProfileModal.js`, `MatchModal.js`, `MatchesPanel.js`, `ChatPanel.js`, `ProfilePanel.js`, `components/layout/Navbar.js`.
Keep the current API routes (`app/api/clubbers`, `app/api/matches`) and models (Swipe, Match, Profile, Event, GuestEntry).
Update `DESIGN.md` and `app/globals.css` with the tokens below.

## 1. Visual style: "Chrome Night + Wine"

| Token | Value |
|---|---|
| bg | `#0a0c0f` |
| surface | `#12161b` |
| surface-hover | `#1a2027` |
| line | `#232a33` |
| line-strong | `#3a4552` |
| text | `#eceff3` |
| muted | `#8c96a3` |
| silver | `#b8c4d6` |
| wine | `#C2384F` (hover `#A92E43`, text on it `#FFFFFF`) |

- **Wine is used ONLY on:** the Vibe button, "Going" / "Going too" badges, and the selected event (1px wine border on its chip or row). It is never a large background or body text.
- **Font:** Geist Sans via `next/font` (the `geist` package or `next/font/google` "Geist"). Use Geist Mono only for numbers (dates, times, counts, km). Headlines are weight 500 with letter-spacing -0.03em to -0.04em. Minimum text size is 12px.
- **Surfaces:** flat and dark, with 1px hairline borders. Cards use radius 16–22px; tabs and buttons are pills.
- **Not allowed:** purple, glassmorphism, neon, emoji. The only gradient is the dark fade at the bottom of photos: `linear-gradient(to top, rgba(10,12,15,.92), transparent)`.
- **States:**
  - Hover: wine goes to `#A92E43`. Ghost buttons go to bg `#1a2027` with border `#3a4552`.
  - Focus-visible: 2px solid `#b8c4d6` outline, 3px offset.
  - Disabled: opacity .38, no hover.
- Respect `prefers-reduced-motion`.

## 2. Photo rule (most important)

- Every person image is a **3:4 portrait** box: `aspect-ratio: 3/4`, `object-fit: cover`, `object-position: center`. That includes cards, tiles, thumbnails, avatar stacks and chat avatars. Never use circles, squares or landscape boxes for people.
- A profile has up to 5 uploads, with at most 2 short vertical videos. On a card, show them as thin story-style progress bars at the top. Tapping the left or right 40% of the photo goes to the previous or next upload. Never scroll inside a card.
- Event flyers are **4:5**.

## 3. App shell

- **Laptop (≥1440):** 88px left rail with the "SM" logo mark and Discover, Chats, Vibes (matches), Profile, each as icon + label.
- **1280–1439:** the rail shrinks to 72px with icons only (each link keeps an aria-label).
- **Mobile (<768):** the rail becomes a bottom tab bar, 4 equal columns, 72px tall.

## 4. Event stage (default `/clubbers`)

**Header**
- Selected event chip with a wine 1px border. It holds:
  - 4:5 flyer thumbnail, 44×55
  - event name
  - `SAT 05 DEC · 22:00` in mono
  - venue
  - wine "Going" badge
- Segmented pill tabs: `Same party · 8`, `Interests · 14`, `City · 42`.
  - Counts come from the API and are set in mono.
  - Active tab: bg `#232a33`, border `#3a4552`.

**Deck order**
1. Same party: people going to the same event.
2. Interests: people interested in the same events.
3. City: people going to other parties in the city tonight.

**Card**
- One large 3:4 card in the center:
  - 432×576 at 1440
  - 390×520 at 1280
  - full width minus 48px on mobile
- The previous and next cards peek at the sides at 258×344, opacity .32. Hide the peeks on mobile.
- Overlay at the bottom of the card:
  - name and age
  - wine "Going too" badge when both users are going
  - area · distance in km (mono)
  - a one-line **reason** built from real shared data, e.g. "Both going to Saturday Tribe · both like techno"
- **Never show a "% compatible" score.**

**Actions**
- Undo: 48px round ghost icon button, disabled when there's no history.
- Pass: ghost pill.
- Vibe: wine pill.
- Hint row underneath: `← Pass  → Vibe  Esc Close`.

**Keyboard**
- ← pass, → vibe, Esc closes the profile or match overlay.
- Scope the handler to the stage. Don't capture keys while the user is typing in chat inputs.

**Match moment** (on a mutual like)
- Full-screen "You both vibed" overlay with role=dialog and a focus trap.
- Content, top to bottom:
  - event line
  - both 3:4 photos (270×360) side by side, with a small wine heart between them
  - "You're both going tonight…"
- Buttons:
  - **Send a message**: silver `#eceff3` bg with dark text; opens the chat for that match.
  - **Keep swiping**: ghost.
- Esc closes it.

**Empty state** (one per tab)
- Example title: "You've seen everyone going to Saturday Tribe".
- Buttons to switch to the other tabs, plus an "Undo last pass" link.

**Loading**
- 3:4 skeleton cards with a soft pulse, skeleton tabs, Pass and Vibe disabled, `aria-busy`.

**Behaviour**
- Swipes are optimistic and roll back on an API error.
- Undo deletes the last Swipe.

## 5. Profile spread (`ClubberProfileModal`)

**Laptop**
- Left side:
  - large 3:4 photo, 480×640
  - beside it, a column of five 3:4 thumbnails (90×120); videos get a play icon and a mono duration
- Right column:
  - name and age, plus the "Going too" badge
  - area · km, pronouns
  - bio
  - **Why you're seeing her/him/them** box (surface bg, hairline border) listing shared events, shared music and mutual vibes
  - music tags as pills: shared tags get a `#3a4552` border, the rest `#232a33`
  - "Her nights": flyer chips showing Going or Interested
  - split **Pass | Vibe** bar pinned at the bottom (one pill: left half surface, right half wine)

**Mobile**
- Full-width 3:4 hero with story bars and a back button.
- A sheet rises over the bottom of the photo and holds the same content.
- The Pass | Vibe bar is pinned to the bottom.

## 6. Extra views (build after the stage works, behind a view switch)

- **Who's-going wall:**
  - Event chips at the top; the selected one has a wine border.
  - Filter pills: All / Going / Interested.
  - Grid of 3:4 tiles, 6 columns at 1440. Each tile shows a wine "Going" badge or an outlined "Interested" label.
  - Clicking a tile opens the profile spread.
- **Command center:**
  - Left column: the user's nights (4:5 flyer, name, date, Going/Interested).
  - Center: the swipe card.
  - Right column: "New vibes" (78×104 3:4 thumbnails) and recent chats (39×52 3:4 avatars, last message, mono time).
- **City lineup:**
  - List of tonight's parties: 4:5 flyer, name, mono time, venue, an overlapping stack of 27×36 3:4 avatars, "N going".
  - Selecting a party drives the 3:4 swipe card on the right.

## 7. Data

Add these to the clubbers API response if they're missing:
- `reasons[]`, computed server-side from shared events, genres and mutual matches
- per-event `status` (`going` | `interested`)
- `uploads[]` with `{ type: 'photo' | 'video', url, duration }`
- `area` and `distanceKm`
- per-tab counts

Also:
- Keep the access, rate-limit and block rules in `lib/` intact.
- Use `data/clubbers.js` and `data/events.js` as mock fallback, with Dehradun areas (Rajpur Road, Dalanwala, Jakhan…).

## 8. Done means

- At widths 1440, 1280 and 390 the page matches this spec, and no person image is square or landscape anywhere.
- The only wine elements are Vibe, Going badges and the selected event.
- Keyboard and focus work.
- `npm run lint` and the existing tests pass.
- There are new tests for the deck order (same party → interests → city) and for reason generation.
