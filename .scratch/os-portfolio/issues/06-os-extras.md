# 06: OS extras — logo menu and Spotlight

**What to build:** The delightful chrome on top of the shell. The menu-bar logo opens a menu with About This Portfolio (dialog with owner name/version/from-content info), Restart (replays the boot splash), and Shutdown (shows a fake shutdown screen with a way back). Cmd/Ctrl+K opens a Spotlight-style search that filters apps (and content shortcuts), keyboard-navigable, and opening a result focuses/opens the corresponding window. No audio anywhere.

**Blocked by:** 01 (Desktop tracer bullet)

**Status:** resolved

- [ ] Logo menu opens with About / Restart / Shutdown items and closes on selection or outside click
- [ ] About dialog shows owner identity and version info sourced from the content module
- [ ] Shutdown shows a fake shutdown screen with a restart affordance; Restart replays the boot splash and returns to the desktop with About Me behavior consistent with first load
- [ ] Cmd/Ctrl+K opens Spotlight search, filters apps by name, supports full keyboard navigation (arrows + Enter + Esc)
- [ ] Selecting a result opens/focuses the correct window and closes search
- [ ] No audio is played by any interaction

## Comments

- Resolved: implemented in commit `112db76`, merged to `integration/os-portfolio` in `4107be4` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
