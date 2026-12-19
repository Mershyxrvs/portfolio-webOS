# Spec: Lock Screen Parity — Match the Redesign Lock Page

**Status:** ready-for-agent
**Parent spec:** `.scratch/os-portfolio-v5-parity/spec.md`. All shell, content, theme, accessibility, and test decisions remain in force. This spec covers only the lock screen.

---

## Problem Statement

The lock screen does not match the redesign page. It currently overlays a blurred desktop, so windows, the recruiter widget, and the dock are faintly visible; it shows an “M” avatar circle and an “or press Enter or Space” hint that the design does not; it puts Bangkok inside the availability pill instead of the role line; and it lacks the design page's lock-only chrome (the small Mershy OS brand), its typographic hierarchy, and its bottom home indicator. The result reads as a dimmed desktop rather than a deliberate lock screen.

## Solution

Make the lock screen look like the design page:

- While locked, show the wallpaper alone: the desktop stays mounted underneath for state, but nothing of it is visible.
- No menu bar while locked. A small “Mershy OS” brand sits top-left; no fake Wi-Fi/battery icons are added.
- Centered date line above a very large, thin, 24-hour clock.
- Identity block: “Mershy”, then “Junior DevOps / Cloud Engineer · 📍 Bangkok”.
- Glass pill reading only “Open to Junior DevOps roles”.
- Actions: violet gradient Unlock with a lock glyph, and glass “Skip to projects →”.
- Bottom: hairline rule with italic “Build anyway.”, then a decorative home-indicator bar.
- No avatar circle and no keyboard hint; keyboard unlock still works.
- Same content and order on mobile over the portrait wallpaper crop, with full-width tap targets.

## User Stories

1. As a visitor, I want the lock screen to show only the wallpaper and lock UI, so that it looks like a lock screen rather than a dimmed desktop.
2. As a visitor, I want the desktop state preserved but invisible while locked, so that unlocking returns me exactly where I was.
3. As a visitor, I want a small Mershy OS brand top-left, so that the lock screen has the same identity as the design page.
4. As a visitor, I do not want fake Wi-Fi or battery indicators, so that the chrome stays honest.
5. As a visitor, I want a date line above a very large thin 24-hour clock, so that the time is the clear focal point.
6. As a visitor, I want my name and role with a location pin for Bangkok, so that the identity block reads cleanly.
7. As a recruiter, I want the availability pill to say only “Open to Junior DevOps roles”, so that it is short and scannable.
8. As a visitor, I want a violet gradient Unlock button with a lock glyph and a glass Skip-to-projects button, so that the primary and secondary actions are visually distinct.
9. As a visitor, I want the hairline and italic “Build anyway.” motto at the bottom, so that the design's personality is preserved.
10. As a visitor, I want a decorative home-indicator bar, so that the bottom of the screen feels finished like the design page.
11. As a visitor, I do not want an avatar circle or keyboard hint cluttering the lock screen, so that it matches the design.
12. As a keyboard user, I want Enter/Space to unlock and Skip to remain independently focusable, so that removing the hint does not remove the capability.
13. As a mobile visitor, I want the same lock content stacked over the portrait wallpaper, so that mobile matches desktop feature for feature.
14. As a night visitor, I want the lock screen over the night wallpaper in dark theme, so that the day/night pairing stays consistent.
15. As a visitor with reduced motion, I want a fade-only unlock, so that the screen stays comfortable.
16. As a screen-reader user, I want the lock controls labeled and the decorative bar hidden, so that the visual parity does not add noise.

## Implementation Decisions

- **Backdrop:** while the power phase is locked, the desktop subtree remains mounted but is visually hidden (not merely blurred). The lock screen renders the theme wallpaper itself. No desktop window, widget, icon, or dock is visible.
- **Lock chrome:** the menu bar is not shown while locked. The lock screen owns a small brand element top-left. No Wi-Fi/battery indicators are added.
- **Content:** date line, 24-hour clock, name, role line with a location pin and Bangkok, availability pill (roles only), Unlock, Skip to projects, hairline, italic motto, home indicator.
- **Removed:** the avatar circle and the keyboard hint text. Enter/Space unlock and Skip focus behavior are unchanged.
- **Visual:** match the design's hierarchy and spacing; white text with a subtle shadow for contrast over both wallpapers; violet gradient primary button with glow; glass secondary button; thin clock weight with tabular numerals.
- **Mobile:** same order and content, full-width actions, large tap targets, portrait crop.
- **Copy:** all visible strings stay in the content copy module.
- **No new behavior:** no password entry, no notifications, no wallpaper animation.

## Testing Decisions

- **Good test:** asserts externally visible lock behavior through the public UI (desktop not visible while locked, brand present, pill text, no avatar/hint, Unlock and Skip work, keyboard paths, day/night wallpaper, mobile layout), never class names or pixel sizes.
- **Seam:** the existing lock-screen/shell UI seam and the power-phase tests. No new seam is needed.
- **Coverage:** update the lock-screen suites and add cases for desktop invisibility, removed elements, Bangkok placement, brand, home indicator being aria-hidden, Skip focus, and mobile stacking.
- **Manual/visual:** real-browser screenshots at 1920×1080 and 390×844 in day and night compared with the design page; record the comparison in the parity notes.

## Out of Scope

- Wi-Fi/battery status indicators.
- Lock-screen notifications, password/PIN entry, or widgets.
- Wallpaper animation/parallax.
- Changing the unlock transition beyond the existing reduced-motion behavior.
- Redesigning the boot or shutdown screens.

## Further Notes

- The design page's clock uses 24-hour time; the current clock already does.
- The desktop-hiding change is the main structural difference; the rest is typography, copy placement, and chrome.
- The branch for this work stacks on `integration/os-portfolio-v5-parity`, which is not yet merged into `new-features`.
