# 02: Lock screen

**What to build:** A mac-style lock screen in the power flow. After boot completes (including skip), instead of landing directly on the desktop, the session enters a locked phase: the desktop is already mounted behind a heavily blurred/darkened backdrop (fresh-boot state underneath), and the lock page shows a huge thin live clock, the date above it, an initials avatar, the owner's name + role from identity content, and a "click to unlock" pill. Clicking anywhere, Enter, or Space unlocks with a slide-up reveal and blur clear (~350ms spring; instant under reduced-motion/low-power), landing focus deterministically inside the desktop (same landing spot as post-boot focus today). The logo menu gains a Lock item that re-locks instantly preserving all window/sheet state; unlock returns to exactly that state. Restart/power-on cycles boot → lock → desktop. Mobile renders the identical full-screen lock. Boot-skip key handling must not leak into unlock handling (phase-scoped), and shutdown/off phases are unchanged.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Boot (complete or skipped) lands on the lock screen with desktop mounted blurred behind; clock shows live time and updates per minute; date uses real current date
- [x] Click anywhere / Enter / Space unlocks with slide-up + deblur reveal; focus lands on the same deterministic desktop control as post-boot today; unlock is impossible to trigger accidentally from boot-skip keys (phase-scoped handlers)
- [x] Logo menu Lock item locks instantly; unlocking restores exact prior window/sheet/terminal state; Lock is unavailable during boot/shutdown/off phases
- [x] Restart and power-on both pass through boot → lock; shutdown screen behavior unchanged
- [x] Reduced-motion/low-power: unlock is instant with identical end state and focus
- [x] Tests cover phase sequence (boot→lock→desktop), unlock by click and keyboard, re-lock state preservation, clock/date rendering with mocked time, and disabled-motion paths; superseded boot→desktop assertions updated explicitly; all suites green

## Comments

- Resolved: implemented in commit `053ca98`, merged to `integration/os-portfolio` in `be3ae15` (408/408 tests + clean build on final tip `3db1d43`, including v4 code-review fixes `b41c13a`).
