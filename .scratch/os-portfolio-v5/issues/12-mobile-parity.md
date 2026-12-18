# 12: Mobile parity pass

**What to build:** Mobile is the same product responsively: same wallpaper, content, and features as desktop, with layout stacked into one full-screen app sheet at a time, bottom dock navigation, and large tap targets. Every desktop surface gets a mobile layout, and the only allowed difference is the static wallpaper fallback.

Blocked by: 03, 04, 05, 07, 08, 09, 10, 11

Status: resolved

- [ ] Every app is reachable from the mobile home/dock and opens as one full-screen sheet at a time with a clear close/back path.
- [ ] Lock screen, home/About + widget, Projects, demoexam detail, Feeds, Experience, Contact, and Terminal all have mobile layouts.
- [ ] A written parity checklist confirms the mobile feature list matches desktop feature by feature.
- [ ] The same wallpaper appears as a portrait crop; no mobile-only content or features are added.
- [ ] Tap targets are at least 44px and no interaction requires dragging.
- [ ] Verified at real phone widths, not only in jsdom.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 6c706c3). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
