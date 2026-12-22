# 01: Lock screen design parity

**What to build:** The lock screen matches the redesign page: wallpaper-only backdrop with the desktop invisible but preserved, Mershy OS brand top-left, no menu bar or fake status icons, date over a large thin 24-hour clock, Mershy plus the role line with a Bangkok pin, a roles-only availability pill, button-free unlock (Enter/Space or click on the autofocused surface — the original violet Unlock / glass Skip buttons were superseded by owner decision), the hairline + “Build anyway.” motto, a decorative home indicator, and no avatar circle or keyboard hint. Mobile stacks the same content (no action buttons to widen).

Blocked by: None (can start immediately)

Status: ready-for-human

- [x] While locked, no desktop window, widget, icon, or dock is visible; unlocking restores the exact prior desktop state.
- [x] The menu bar is absent while locked; a small Mershy OS brand appears top-left; no Wi-Fi/battery icons are added.
- [x] The date and a large thin 24-hour clock are centered, with white text and a subtle shadow readable over day and night wallpapers.
- [x] “Mershy” is followed by “Junior DevOps / Cloud Engineer · 📍 Bangkok”, and the pill reads only “Open to Junior DevOps roles”.
- [x] The avatar circle and the “or press Enter or Space” hint are gone, while Enter/Space unlock ~~and Skip focus still work~~ — superseded: no Skip button under the button-free lock (owner decision).
- [x] ~~Unlock is a violet gradient button with a lock glyph; Skip to projects is a glass button that opens Projects with demoexam first.~~ — superseded: button-free lock, Enter/Space or click unlocks (owner decision); no violet Unlock or glass Skip button.
- [x] The hairline + italic motto and an aria-hidden home indicator appear at the bottom.
- [x] Day theme shows the day wallpaper and dark theme the night wallpaper; reduced motion stays fade-only.
- [x] ~~Mobile shows the same content order with full-width tap targets over the portrait crop.~~ — superseded (full-width actions): button-free lock, Enter/Space unlocks (owner decision); no action buttons to widen — mobile stacks the same content over the portrait crop.
- [x] Spec: `.scratch/os-portfolio-lock-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-lock-parity`. Verification in `f88168e`. Full suite green (601 tests), production build passing.
- 2026-12-21 (final-fixes 03): Outcome — lock implemented and verified; the
  Unlock/Skip button criteria above were superseded by the owner-directed
  button-free lock (Enter/Space or click on the autofocused surface unlocks,
  outline visible on mount focus). Acceptance boxes checked at ticket
  close-out; awaiting human review/merge (`ready-for-human`).
