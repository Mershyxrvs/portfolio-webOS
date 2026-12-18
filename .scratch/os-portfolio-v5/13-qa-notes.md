# Release QA notes (ticket 13)

The v5 release gate: accessibility, states, performance, and the recruiter
test. This records what was verified, what was fixed, and what is deferred.

## Automated gate

- `npm test`: **44 files / 522 tests passing**, run three times (once with
  `--sequence.shuffle`) with no flakes observed.
- `npm run build`: TypeScript project build + Vite production build pass.
- New `src/release-gate-v5.test.tsx` pins the gate itself:
  - fresh visit: lock → Unlock → recruiter widget **and** About; Skip →
    Projects with **demoexam first**;
  - the 30-second recruiter test: name, role, location, pitch, View
    Projects (→ demoexam first), Download Résumé, Contact, all from the
    widget, with About still open behind;
  - the 200% zoom presentation proxy: 640px wide → phone shell with no
    desktop window frames or icon columns; 960px wide → the About window
    stays inside the work area and the widget stacks inside it;
  - widget placement: floats beside About at 1280px, renders as a separate
    compact desktop bar (never inside the About window body) at 1024px, and
    is rendered exactly once at both;
  - alt text on every image, an accessible name on every composed
    `role="img"` cover, and a non-empty accessible name on every
    button/link/input/textarea with every app open;
  - honest content: no placeholder identity, every social is a real
    `https:`/`mailto:` URL, no `#` links, Live is never claimed without a
    live URL, and demoexam leads the project list.

## Fixed during QA

- **Recruiter widget overlapped the About corner below ~1280px.** It now
  only floats beside About when the viewport can hold the centered 640px
  window plus the 288px card (`RECRUITER_WIDGET_BESIDE_MIN_WIDTH`); below
  that it is a separate compact bar in the desktop area above the dock,
  never injected into the About window body (review fix).
- **The widget covered the right-hand GitHub/LinkedIn desktop icons** at
  every width (both were anchored top-right). The floating widget now sits
  below the social column.
- **Lock-screen text contrast over the day wallpaper.** Measured against
  the real wallpaper pixels: the brightest regions are sRGB 1.0 (white
  cloud). White text over a 10–45% black scrim was ~1.1–1.8:1 there. The
  lock scrim is now 60–70% black (5.7:1 for full white over pure white),
  small copy uses full-opacity white instead of /60–/85, the availability
  and avatar pills are dark rather than light, Unlock uses a darker violet
  gradient (5.7:1 at rest, darker on hover), and Skip is a light button with
  dark text and a visible dark focus ring.
- **Small white labels on the wallpaper** (desktop app labels, desktop
  social labels, mobile identity/clock pills, home-grid labels) moved from
  `bg-black/45` to `bg-black/60` (5.7:1 over pure white).
- **Unused legacy covers removed**: `project-1..4.svg` and `feed-1..9.svg`
  are no longer referenced by content (composed covers replaced them);
  test fixtures were repointed to existing assets and the README asset
  table was updated.

## Documented / deferred

- **Reduced-motion unlock stays an instant unmount** rather than a literal
  fade. The spec allows fades but does not require one ("no animation
  beyond fades"), and the no-animation end state is within that. It is also
  pinned by the v4 test "reduced motion ... unlock is instant with
  identical focus", and low-power synchronous unmount is pinned by
  `verification-v4`. A literal fade would break both for no accessibility
  gain.
- **Occasional flakes in timing-sensitive motion/boot tests** were not
  reproduced in three full runs (one shuffled). Nothing was changed. If CI
  flakes, isolate with `npx vitest run --sequence.shuffle` or
  `src/motion.test.tsx`; the tests already use `waitFor` with generous
  timeouts.
- **200% zoom** is covered by the presentation proxy above (viewport
  halved → mobile shell at 640, desktop at 960). Real-browser zoom clipping
  of headings and covered buttons cannot be measured in jsdom and no
  headless browser is available here — manual-only.
- **Contrast** was computed offline from the wallpaper pixels for the
  worst case. Glass `backdrop-filter` compositing, hover states and the
  actual rendered pixels in both themes remain a manual browser check.
- **Reduced transparency / low power** fallbacks are CSS-only (solid
  surfaces, same layout) and covered by existing tests (`lowPower.test.ts`,
  `verification-v4`); the visual fallback is manual.

## Owner-supplied later (not blockers)

demoexam live/GitHub URLs and screenshot; per-project GitHub/live URLs;
refreshed `resume.pdf`; avatar photo; certificate verify links; real feed
photos.
