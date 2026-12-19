# 01: Window geometry, resizing, and work-area fit

**What to build:** Every app window opens at a size and position that fits its content, stays inside the usable desktop area (below the menu bar, above the dock), and can be freely resized like a real desktop window. Content scrolls inside the window instead of being clipped, and a deep link opens only the app it targets.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Each app declares a sensible default size and a per-app minimum size, clamped to the viewport at 1280×720, 1440×900, and 1920×1080.
- [ ] Windows resize from all eight edges and corners, and the minimum size cannot be crossed.
- [ ] Maximize/restore still works alongside free resize, and restored geometry is preserved.
- [ ] Window size and position are remembered for the session only and reset on reload.
- [ ] Window body content scrolls; no window control is ever rendered under the dock or menu bar.
- [ ] A deep link opens only the target app, not the default About window; a normal entry still opens About.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
