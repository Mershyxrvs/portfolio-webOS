# 02: Lock parity verification gate

**What to build:** A verification pass proving the lock screen matches the design page on desktop and mobile, day and night, with keyboard and reduced-motion behavior intact and no desktop content leaking through.

Blocked by: 01 (Lock screen design parity)

Status: ready-for-human

- [x] Real-browser screenshots at 1920×1080 and 390×844 in day and night are compared with the design page; differences are recorded.
- [x] Automated tests cover desktop invisibility while locked, brand presence, pill text, Bangkok placement, removed avatar/hint, Unlock, Skip focus, day/night wallpaper, and mobile stacking.
- [x] Enter/Space unlock, Escape/focus behavior, and reduced-motion fade all pass.
- [x] Lock text contrast is verified over the brightest day and night wallpaper regions.
- [x] No fake Wi-Fi/battery chrome and no menu bar appear while locked.
- [x] The full suite and production build are green; parity notes are updated.
- [x] Spec: `.scratch/os-portfolio-lock-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-lock-parity`. Verification in `f88168e`. Full suite green (601 tests), production build passing.
- 2026-12-21 (final-fixes 03): Outcome — verification refreshed for the
  button-free lock: fresh desktop/mobile day/night captures in
  `screenshots/`, rewritten `lock-verification-notes.md`, focus outline on
  mount focus. Unlock/Skip-button criteria superseded by the button-free
  decision. Awaiting human review/merge (`ready-for-human`).
