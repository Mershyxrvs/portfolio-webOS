# 06: Mobile adaptations for v2 motion and terminal

**What to build:** The touch profile of the v2 additions. The boot log runs faster on mobile (~1s). App sheets use spring slide/fade transitions (disabled under reduced-motion identically). The terminal opens as a full sheet and remains fully usable with the soft keyboard (prompt visible above keyboard as far as the platform allows, output auto-scrolls). Home-grid icons adopt the squircle system. Overview, hot corner, Super key, jello drag, genie travel, continuous magnification, and launch bounce do not apply on touch — no dead affordances presented.

**Blocked by:** 01 (motion system), 02 (boot/power logs), 04 (terminal app)

**Status:** resolved

- [ ] Boot log completes in ~1s at phone widths and remains click/tap-skippable
- [ ] Sheets animate with spring transitions; reduced-motion and low-power paths behave as on desktop
- [ ] Terminal sheet: input reachable, commands run, output visible/auto-scrolling with the soft keyboard open
- [ ] Home grid shows squircle icons; dock shows static tiles with tap feedback only (no magnification/bounce affordances)
- [ ] No overview button, hot corner, or Super-key affordances appear on touch layouts
- [ ] Desktop/mobile breakpoint crossing still preserves each shell's state (mobile About-first sheet, desktop windows untouched)
- [ ] Tests cover fast mobile boot, sheet transition disabling, terminal-in-sheet command execution, and affordance absence; v1/v2 suites stay green

## Comments

- Resolved: implemented in commit `2792b6d`, merged to `integration/os-portfolio` in `7443f6c` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
