# 01: Desktop tracer bullet — shell, window manager, About Me

**What to build:** The walking skeleton of the portfolio OS. The app loads through a brief skippable boot splash onto a mac-style Liquid Glass desktop (generated wallpaper, translucent menu bar with live clock, glass dock with magnification and running indicators, light/dark theme toggle defaulting to system preference). A single app registry and typed content module (with realistic placeholder identity data) drive everything. Windows support open/close/drag/minimize-to-dock/maximize-restore/focus with spring animations, multiple open at once with correct frontmost ordering. Clicking the About Me desktop icon (or dock icon) opens its window; About Me also opens automatically, centered, on first load, showing name, role, tagline, initials avatar, bio, skills/tools, and social links.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] Boot splash shows briefly (< ~1.2s), is click-to-skip, and appears once per page load
- [ ] Desktop renders generated mac-style wallpaper, menu bar with live clock/date, glass dock with hover magnification and running-app dots
- [ ] Theme toggle switches light/dark glass, defaults to system preference, persists explicit choice
- [ ] About Me window opens automatically centered on load; all other apps start closed
- [ ] Windows can be opened (single-click icon/dock), closed, dragged, minimized/restored, maximized/restored, and brought to front; multiple windows stack correctly
- [ ] Traffic-light controls work and are keyboard-focusable with accessible names
- [ ] About Me content (identity, bio, skills/tools, socials) renders entirely from the content module, no hard-coded copy in components
- [ ] Page title and favicon derive from the content module
- [ ] Window-manager behavior tests (transitions, z-order, restore geometry) and content-contract checks pass; production build succeeds

## Comments

- Resolved: implemented in commit `54fd907`, merged to `integration/os-portfolio` in `1f8192a` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
