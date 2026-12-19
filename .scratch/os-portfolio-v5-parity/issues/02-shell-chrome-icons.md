# 02: Menu bar, desktop icons, and dock chrome

**What to build:** The shell chrome matches the design page: the menu bar shows only the M menu button and the Mershy OS brand on the left with Spotlight, Activities, theme, and the clock on the right; desktop icons are uniform glass squircles; and the dock is a larger glass tray containing only real apps plus GitHub and LinkedIn.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The app text links and the focused-app title are removed from the menu bar; the brand stays left and the real right-side controls stay right.
- [ ] The clock uses the design page's compact weekday/date/time format through content copy.
- [ ] All registry apps render as uniform glass squircle desktop icons; the pocket-folder desktop presentation is retired and its tests updated.
- [ ] The dock is a larger glass tray with running dots and contains exactly the registry apps plus GitHub and LinkedIn — no Safari, Settings, or other fake entries.
- [ ] Apps still launch from desktop icons, the dock, and Spotlight, with accessible names intact.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
