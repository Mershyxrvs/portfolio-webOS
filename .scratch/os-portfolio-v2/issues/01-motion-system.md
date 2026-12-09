# 01: Motion system — jello drag, genie-lite transitions, dock physics

**What to build:** The v2 motion layer. While a window is dragged it wobbles with KWin-style velocity-driven skew/scale spring physics and settles with a jelly bounce on release. Open/close/minimize/restore use springy overshoot transitions with origin-aware transforms (windows appear to grow from their desktop icon; minimize/restore travels toward/away from the dock icon, genie-lite scale+translate — not a literal warp). The dock gets true continuous magnification (scale follows cursor distance smoothly) and a launch bounce when an app opens. All animation is transform-only; reduced-motion and low-power paths disable wobble, genie travel, magnification, and bounce exactly as they disable v1 effects.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] Dragging a window applies velocity-proportional skew/scale wobble that springs back with visible-but-subtle overshoot on release; a stationary hold does not wobble
- [ ] Open animates from the originating icon position with spring overshoot; close reverses into its icon
- [ ] Minimize travels toward its dock icon and restore travels back, springy and transform-only
- [ ] Dock magnification is continuous with cursor distance (multiple neighbours scale smoothly) and settles on mouse-leave
- [ ] Opening an app from the dock plays a launch bounce on its dock icon
- [ ] Maximize/restore, drag bounds clamping, and resize re-clamping behave exactly as v1
- [ ] Under reduced-motion or low-power, all new effects are disabled with identical end-state layout
- [ ] Behavior tests cover wobble-on-drag-and-settle, origin transitions, continuous magnification, and the disabled paths; all v1 suites stay green (superseded-behavior assertions updated explicitly)

## Comments

- Resolved: implemented in commit `5551ebe`, merged to `integration/os-portfolio` in `47d8c60` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
