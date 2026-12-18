# Mobile parity checklist (ticket 12)

Mobile is the desktop product responsively: the same registry, content and
features, with only the layout stacked and the wallpaper effect static. This
checklist is the feature-by-feature confirmation; nothing mobile-only was
added.

## How this was verified

- **jsdom, real phone widths** — `src/mobile-parity-v5.test.tsx` runs the full
  shell at **360×640, 390×844 and 430×932** and asserts, per width: the lock
  screen and its actions; the same day/night wallpaper; every registry app
  reachable from the home grid and opening as exactly one sheet with a close
  path; the dock switching apps and returning home; Escape closing a sheet;
  the demoexam detail with overview/architecture/highlights/tech stack and a
  back path; and the full registry + GitHub/LinkedIn dock socials.
- **Headless Chromium, the same three widths** (real layout, not jsdom): every
  app sheet opened in sequence, including the demoexam detail. Result:
  - horizontal page overflow: **none** at any width;
  - interactive controls smaller than 44×44 px in the mobile shell:
    **none** at any width (buttons, links, inputs, text areas);
  - bottom dock: 9 items in **2 rows**, 110 px tall, full available width.
- **Manual-only** (cannot be measured here): glass blur/contrast feel over the
  wallpaper, the aesthetic portrait crop, spring feel, soft-keyboard behavior
  on a physical phone, iOS safe-area insets, and device pixel ratio.

## Parity, surface by surface

| Desktop surface | Mobile layout | Same content / features | Difference |
| --- | --- | --- | --- |
| Lock screen (clock, date, identity, availability, motto, Unlock, Skip) | Same overlay, stacked, 56 px actions | Yes | None |
| Menu bar (brand, app shortcuts, island clock, theme, Spotlight, Activities) | Compact header: identity, island clock pill, theme toggle | App reachability kept via home grid + dock | Pointer-only Activities/hot-corner absent (v2-06, unchanged); Spotlight's app-opening job is covered by the grid, dock and deep links |
| Left/right desktop icon columns | 4-column home grid from the same registry | Yes — exactly `APPS`, no extra entries | Layout only |
| Dock (apps + GitHub/LinkedIn) | Same dock, wraps to two rows, static tiles | Yes | No magnification/bounce on touch (v2-06) |
| Draggable/resizable windows | One full-screen sheet at a time | Yes | No window dragging, resizing, minimizing or maximizing; close/back is the sheet header, Escape, or the dock Home control |
| Recruiter widget beside About | Same widget stacked above About / on the home grid | Yes — View Projects, Download Résumé, Contact, now lines | Layout only |
| About Me | Same component in the sheet | Yes | Layout only |
| Projects (filters, statuses, cards, detail) | Single column, wrapping chips, 44 px controls | Yes | Layout only |
| demoexam detail | Same detail document in the sheet | Yes — overview, architecture, highlights, tech stack, back | Layout only |
| Feeds (filters, scroll, like/share/bookmark, states) | Same window, single column | Yes | Layout only (double-tap to like retained) |
| Experience (merged document + résumé) | Columns stack to one column | Yes | Layout only |
| Contact (shortcuts + form) | Shortcuts and form stack; inputs/actions 44 px | Yes | Layout only |
| Terminal (banner, neofetch, commands) | Same terminal in the sheet; prompt pinned above the soft keyboard | Yes | Layout only |
| Theme toggle | Header button in home and sheet | Yes — same persisted theme | Layout only |
| External-link confirmation | Same popover, viewport-clamped | Yes | Layout only |
| Deep links `?app=…&project=…&post=…` | Same router opens the target sheet | Yes | Layout only |
| Wallpaper | Same day/night asset, portrait center-crop (`background-size: cover`) | Yes | Static image only (no animation) |

## Tap targets and gestures

- Mobile chrome is 44 px minimum: dock tiles, dock Home, theme toggle, island
  clock, sheet close, and the home-grid icons (measured in Chromium).
- App-content controls get `max-md:min-h-11` (44 px) where their desktop
  density is smaller: project/feed filter chips, project card/footer/back
  actions, feed like/share/bookmark, Experience résumé and verify actions,
  Contact inputs and Send, About social pills, recruiter-widget actions,
  terminal input row.
- No interaction requires dragging: mobile renders no window frames
  (`[data-app-id]` is absent), the dock is tap-only, and sheets scroll
  natively.

## Fixes found while verifying

- The dock had no explicit width next to `left-1/2`, so it shrink-to-fit to
  half the viewport and wrapped to **three** rows on phones. `w-max` (clamped
  by the existing max-width) makes it two rows and keeps it off sheet content.
- The next-post peek button is a flex item with `overflow-hidden`; in a long
  feed it was shrunk to **2 px**. `shrink-0` keeps it at its natural height.
- The narrow "All" filter chips were 39–41 px wide; `min-w-11` on mobile makes
  every chip at least 44×44.
