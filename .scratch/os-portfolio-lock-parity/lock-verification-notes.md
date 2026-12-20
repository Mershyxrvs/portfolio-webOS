# 02: Lock parity verification notes

**Branch:** `lock/02-tmp` (based on `integration/os-portfolio-lock-parity`)
**Method:** production build (`npm run build`) served with `npm run preview -- --port 4174`;
Playwright chromium captures at 1920x1080 and 390x844, light (default theme) and dark
(`localStorage pf-theme=dark` loaded through a storage-state file). Design references:
`desktop/01-lock-screen.webp`, `mobile/01-lock-home.webp`.

## Screenshot comparison

| Area | Design page | Implementation | Verdict |
| --- | --- | --- | --- |
| Backdrop | Wallpaper only | Wallpaper only; desktop subtree mounted but `invisible`/`inert`/`aria-hidden` | Match |
| Top chrome | M brand + "Mershy OS"; Wi-Fi/battery right | Glass M monogram + "Mershy OS" left; no status icons, no menu bar | Match on brand; status icons deliberately omitted (spec: honest chrome) |
| Date / clock | Date above a huge thin 24-hour clock, upper third | Same, `h23` time, thin weight, tabular numerals, upper third | Match |
| Clock placement | Block centered around the top quarter | `pt-[7vh]` / `sm:pt-[6vh]` above the identity zone | Match (fixed this pass) |
| Identity | "Mershy" then role / pin / Bangkok | Same, from the content module | Match |
| Availability pill | Light glass, green dot, roles only | Dark glass (`bg-black/25`), green dot, roles only | Text match; darker glass kept for legibility over bright grass (deliberate) |
| Primary action | Violet gradient Unlock + lock glyph | Same, with violet glow | Match |
| Secondary action | Glass "Skip to projects →" | Same | Match |
| Bottom | Hairline + italic "Build anyway.", home indicator | Same; indicator widened to 208px on desktop; `aria-hidden` | Match (indicator width fixed) |
| Identity placement | Lower third (~70% height) | `justify-end pb-[5vh]` inside the remaining zone → lower third | Match (fixed this pass) |
| Mobile | Time near top, brand, portrait crop | Same content order stacked, full-width actions, portrait crop | Match within spec (spec keeps the desktop content order; the design's flashlight/camera/swipe chrome is out of scope) |

### Differences fixed
1. **Vertical hierarchy:** the date/clock and identity/actions were one centered stack;
   the design puts the clock in the top quarter and the identity/actions in the lower third.
   Reworked into a top clock zone plus a bottom-anchored identity zone.
2. **Brand mark:** the lock used a generic sparkle; it now uses the app's own M monogram
   (inline SVG, so the "no avatar initials" assertion stays meaningful).
3. **Home indicator:** 128px → 208px on desktop to match the design's bar.
4. **Text shadow:** added a tight `0 1px 3px` shadow under the existing soft halo for
   legibility over the bright day clouds.

### Differences accepted (deliberate)
- No Wi-Fi/battery indicators (spec out of scope; design page has them).
- Dark glass availability pill instead of the design's light glass: better contrast over
  the bright meadow; text and dot are unchanged.
- No lock glyph above the time on mobile, no flashlight/camera buttons, no "swipe up"
  hint: the spec keeps one content order and the keyboard/tap affordances.
- Brand stays top-left on mobile (the mobile design puts it near the bottom); spec says
  the lock owns the top-left brand.

## Automated checks

`npm test -- --run --maxWorkers=4`: **50 files / 601 tests passed** (601st test added
this pass). `npm run build`: green.

| Ticket check | Test |
| --- | --- |
| Desktop invisible while locked (mounted, absent from a11y tree, menu bar gone) | `lock-screen-v5.test.tsx` "hides the desktop chrome and windows..." |
| Brand present, no fake Wi-Fi/battery, home indicator `aria-hidden` | `lock-screen-v5.test.tsx` "shows the Mershy OS brand..." |
| Pill text roles-only | `lock-screen-v5.test.tsx` first content test + "puts Bangkok in the role line..." |
| Bangkok in the role line, not the pill | `lock-screen-v5.test.tsx` "puts Bangkok in the role line, never in the availability pill" (added) |
| No avatar, no keyboard hint | `lock-screen-v4.test.tsx` "shows the identity block without an avatar or keyboard hint" |
| Unlock enters desktop | `lock-screen-v5.test.tsx` "Unlock enters the desktop..." |
| Skip focusable and opens Projects (demoexam first) | `lock-screen-v5.test.tsx` "Skip to projects is independently focusable", Skip tests |
| Day/night wallpaper follows theme | `lock-screen-v5.test.tsx` "follows the theme wallpaper..." |
| Mobile stacking order + actions | `lock-screen-v5.test.tsx` "stacks the same content in order on mobile" |
| Enter/Space unlock, Space on Skip, Escape refocuses Unlock | `lock-screen-v5.test.tsx` keyboard suite, `lock-screen-v4.test.tsx` unlock triggers |
| Reduced motion instant fade-only unlock, identical focus | `lock-screen-v4.test.tsx` "reduced motion lands on locked immediately..." |

## Contrast over the wallpaper

Measured from the rendered captures: background luminance under each text region
(glyph pixels excluded), converted to WCAG contrast for white text.

| Region | Day median / p95 | Night median / p95 |
| --- | --- | --- |
| Date | 3.8:1 / 2.2:1 | 14.7:1 / 4.0:1 |
| Clock (large text) | 2.9:1 / 2.1:1 | 11.5:1 / 8.1:1 |
| Identity + actions | 4.0:1 / 1.6:1 | 10.3:1 / 4.7:1 |
| Motto | 13.5:1 / 2.3:1 | 18.3:1 / 3.1:1 |
| Brand | 5.2:1 / 2.2:1 | 17.2:1 / 4.0:1 |

Night is comfortably above 3:1 for large text at the median and mostly at p95. Day
cloud highlights are intrinsically near-white, so the worst-case background is ~1:1
against white text even with perfect positioning; the design uses the same
white-on-artwork treatment. The two-layer drop shadow provides the local separation
(no scrim, per the spec), and the text is legible in the captures. Worst case is the
small role line over cloud edges; the pill was deliberately kept darker for this.

## Manual-only items
- Real-browser visual parity at four viewports (captures above).
- Perceived legibility of white type over the brightest clouds/snow.
- Reduced-motion feel (fade-only, no slide) in a live browser; the behavioral
  assertions are covered by the v4 suite.
- Unlock/Skip focus ring visibility over the wallpaper.
