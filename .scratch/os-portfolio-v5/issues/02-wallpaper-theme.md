# 02: Day/night wallpaper + unified theme

**What to build:** The supplied alpine landscapes become the final static wallpaper. Light theme shows the day artwork, dark theme shows the night artwork, and one existing theme toggle drives both the glass palette and the wallpaper. Mobile uses the same artwork as a portrait center-crop. Motion-sensitive and low-power devices get the static image.

Blocked by: None (can start immediately)

Status: resolved

- [ ] Light theme renders the day landscape and dark theme renders the night landscape from the supplied assets.
- [ ] One toggle switches glass theme and wallpaper together and persists across reloads.
- [ ] Mobile shows the same wallpaper (portrait crop) with no separate mobile-only artwork.
- [ ] The two wallpapers together stay within roughly the 1.5 MB budget, with no layout shift while they load.
- [ ] Reduced-motion and low-power contexts fall back to the static image without breaking layout.
- [ ] No parallax, video, or WebGL is introduced this round.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 350805d). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
