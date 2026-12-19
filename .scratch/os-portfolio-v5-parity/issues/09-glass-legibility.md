# 09: Glass legibility over overlapping windows

**What to build:** The clear refractive glass stays, but window bodies become opaque enough that text from a window behind never ghosts through the window in front. Body text keeps at least 4.5:1 contrast over the brightest day wallpaper and the night wallpaper.

**Blocked by:** 01 (Window geometry, resizing, and work-area fit), 02 (Menu bar, desktop icons, and dock chrome)

**Status:** ready-for-agent

- [ ] With two windows overlapping, text from the back window is not readable through the front one.
- [ ] The wallpaper remains visible through chrome and around windows; the result is not flat opaque panels.
- [ ] Long body text sits on the stronger scrim and passes ≥ 4.5:1 contrast in both themes.
- [ ] Reduced-transparency and low-power fallbacks keep the same layout.
- [ ] The visual change is verified in a real browser screenshot as well as the automated checks.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
