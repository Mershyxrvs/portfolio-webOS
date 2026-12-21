# 02: Lock parity verification notes

**Branch:** `ff/03-tmp` (based on `integration/os-portfolio-final-fixes`)
**Method:** production build (`npm run build`) served with
`npm run preview -- --port 4176`; Playwright Chromium captures at 1920x1080
(desktop) and 390x844 (mobile), light (default) and dark (`pf-theme=dark` via
init script). Reduced motion was emulated for the captures so the boot phase
lands deterministically on the lock. Design reference:
`desktop/01-lock-screen.webp` (owner-directed button-free deviation below).
**Date:** 2026-12-21

## Captures

| File | Viewport | Theme / wallpaper |
| --- | --- | --- |
| `screenshots/lock-desktop-light.jpg` | 1920x1080 | Light / day |
| `screenshots/lock-desktop-dark.jpg` | 1920x1080 | Dark / night |
| `screenshots/lock-mobile-light.jpg` | 390x844 | Light / day |
| `screenshots/lock-mobile-dark.jpg` | 390x844 | Dark / night |

## What the shipped lock shows (all four captures)

- Wallpaper only behind the lock; desktop subtree stays mounted for state but
  is invisible/absent from the accessibility tree, and there is no menu bar.
- Top-left glass M monogram + "Mershy OS". No Wi-Fi or battery status icons
  (deliberately no fake chrome).
- Date above a huge thin 24-hour clock in the upper third.
- Lower-third identity block: "Mershy", the role line
  "Junior DevOps / Cloud Engineer · 📍 Bangkok", and below it a dark-glass
  availability pill reading only "Open to Junior DevOps roles" with a green dot.
- Hairline + italic "Build anyway." motto, then an `aria-hidden` home indicator.
- **No action buttons.** There is no Unlock button and no Skip-to-projects
  button in the shipped lock (see accepted differences). The lock surface
  autofocuses on mount; Enter or Space unlocks, and a click anywhere unlocks.
- Same content order on mobile over the portrait crop.

## Focus outline (final-fixes 03)

Programmatic `.focus()` on mount does not match `:focus-visible`, so the lock
surface now keys its outline off plain `:focus` (2px white, `-4px` inset
offset) in both the plain (reduced-motion) and animated paths. Measured in
all four captures: `document.activeElement` is the lock surface and computed
style is `outline: 2px solid rgb(255,255,255)`, offset `-4px`; the inset
white frame is visible at the edge of every screenshot. The lock contains
zero `<button>` elements.

## Accepted differences from the design page

- **No Unlock / Skip buttons (owner decision, overrides the design page):**
  the design shows a violet Unlock button and a glass "Skip to projects"
  button. The shipped lock is button-free: Enter/Space on the autofocused
  surface, or a click anywhere, unlocks. The surface's accessible name still
  describes the unlock action (`lockUnlockLabel` in content copy).
- **No Wi-Fi/battery chrome:** the design page shows status icons top-right;
  the shipped lock omits them rather than faking device status.
- **Availability pill is dark glass** (`bg-black/25`) instead of the design's
  light glass, kept for legibility over the bright grass/clouds; text and
  green dot unchanged.
- **Contrast is handled by shadow, not a scrim:** white type carries a tight
  `0 1px 3px rgba(0,0,0,0.7)` shadow plus a soft `0 2px 14px rgba(0,0,0,0.55)`
  halo (the `textShadow` treatment in `LockScreen.tsx`), so the artwork is
  never darkened. In the fresh captures the type stays legible in day and
  night; the residual worst case is small text over the brightest day cloud
  highlights, which is intrinsic to white-on-artwork and matches the design's
  own treatment. Night captures are comfortably legible throughout.
- **Mobile:** no flashlight/camera buttons or "swipe up" hint from the mobile
  design; the spec keeps one content order across viewports.

## Automated checks

`npm test -- --run --maxWorkers=4` and `npm run build`: see final-fixes 03
commit (full suite green at capture time; counts in the commit/merge report).

| Ticket check | Test |
| --- | --- |
| Desktop invisible while locked (mounted, absent from a11y tree, menu bar gone) | `lock-screen-v5.test.tsx` "hides the desktop chrome and windows..." |
| Brand present, no fake Wi-Fi/battery, home indicator `aria-hidden` | `lock-screen-v5.test.tsx` "shows the Mershy OS brand..." |
| Pill text roles-only; Bangkok in role line, not pill | `lock-screen-v5.test.tsx` "puts Bangkok in the role line..." |
| No avatar, no keyboard hint | `lock-screen-v4.test.tsx` "shows the identity block without an avatar or keyboard hint" |
| No action buttons anywhere on the lock | `lock-screen-v5.test.tsx` "shows the live clock/date..." (`queryByRole('button')` absent) and the focus-outline test |
| Focus outline on initial programmatic focus, both motion paths | `lock-screen-v5.test.tsx` "shows a focus outline on the initial programmatic focus..." + animated-path twin |
| Lock autofocuses on mount; Enter/Space unlock exactly once; click unlocks; non-unlock key does not | `lock-screen-v5.test.tsx` keyboard suite, `lock-screen-v4.test.tsx` unlock triggers |
| Day/night wallpaper follows theme | `lock-screen-v5.test.tsx` "follows the theme wallpaper..." |
| Mobile stacking order | `lock-screen-v5.test.tsx` "stacks the same content in order on mobile" |
| Reduced motion instant fade-only unlock, identical focus | `lock-screen-v4.test.tsx` "reduced motion lands on locked immediately..." |

## Manual-only items

- Real-browser visual parity at the four captured viewports (files above).
- Perceived legibility of white type over the brightest clouds/snow.
- Reduced-motion feel (fade-only, no slide) in a live browser; behavioral
  assertions are covered by the v4 suite.
- Focus-ring visibility over the wallpaper: now covered by the captures
  (inset white outline on mount focus) and the computed-style measurement.
