# 02: Lock parity verification gate

**What to build:** A verification pass proving the lock screen matches the design page on desktop and mobile, day and night, with keyboard and reduced-motion behavior intact and no desktop content leaking through.

**Blocked by:** 01 (Lock screen design parity)

**Status:** ready-for-agent

- [ ] Real-browser screenshots at 1920×1080 and 390×844 in day and night are compared with the design page; differences are recorded.
- [ ] Automated tests cover desktop invisibility while locked, brand presence, pill text, Bangkok placement, removed avatar/hint, Unlock, Skip focus, day/night wallpaper, and mobile stacking.
- [ ] Enter/Space unlock, Escape/focus behavior, and reduced-motion fade all pass.
- [ ] Lock text contrast is verified over the brightest day and night wallpaper regions.
- [ ] No fake Wi-Fi/battery chrome and no menu bar appear while locked.
- [ ] The full suite and production build are green; parity notes are updated.
- [ ] Spec: `.scratch/os-portfolio-lock-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-lock-parity`. Verification in `f88168e`. Full suite green (601 tests), production build passing.
