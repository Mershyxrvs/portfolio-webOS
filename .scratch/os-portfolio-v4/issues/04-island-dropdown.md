# 04: Island dropdown — calendar, Bangkok weather, activities

**What to build:** The menu-bar clock becomes a Dynamic-Island-style pill; clicking it springs open a glass panel anchored below the menu bar (viewport-clamped, near-full-width sheet on mobile) containing three modules. **Calendar:** mini week strip with today highlighted, expandable to a month grid with prev/next navigation, all computed from the real current date. **Weather:** live current Bangkok weather (temperature, condition, hi/lo) from the keyless Open-Meteo API at fixed coordinates from content/config — skeleton while pending, content placeholder on error/timeout/offline, cached after first success; no geolocation prompt. **Activities:** latest items derived from content (feed posts, experience update, project entries), each row click-through: feed post opens Feeds scrolled to that post (session target), project opens Projects at its card, experience opens Experience. The island closes on Esc/outside-click/pill-toggle with focus returning to the pill; launching an activity closes it. Reduced-motion/low-power: instant appearance, identical content/layout.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Clock pill opens/closes the island (click, Esc, outside click) with spring origin from the pill, aria-expanded, focus moved in on open and returned to the pill on close
- [x] Week strip highlights real today; month expansion navigates prev/next across month/year boundaries correctly (mocked-clock tests)
- [x] Weather fetches live Bangkok data (mocked-fetch tests for success shape), caches it, and falls back to the content placeholder on error/timeout with no unhandled rejection or layout-breaking spinner
- [x] Activities list renders latest content items (posts/experience/projects); row clicks land on the correct window at the correct target (feed post scroll target, project card target) and close the island
- [x] Mobile: island is a near-full-width sheet under the menu bar with all modules touch-usable; desktop/mobile breakpoint crossing does not corrupt island or pill state
- [x] Tests cover open/close/focus, calendar computation vs mocked dates, weather success/failure/cache seams, and each click-through target; all suites green

## Comments

- Resolved: implemented in commit `636d141`, merged to `integration/os-portfolio` in `b76c694` (408/408 tests + clean build on final tip `3db1d43`, including v4 code-review fixes `b41c13a`).
