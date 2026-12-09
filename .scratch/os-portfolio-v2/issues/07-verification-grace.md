# 07: Verification, accessibility, and performance grace for v2

**What to build:** The v2 release gate. Re-runs the expanded smoke pass (load → boot log → About Me → open each app incl. Terminal → jello-drag a window → minimize/restore genie travel → maximize → overview open/select → themed terminal commands → shutdown/power-on cycle → theme toggle → mobile pass), confirms every suite green and the build clean, and audits the new surfaces for accessibility (overview keyboard flow, terminal input/screen-reader behavior, focus return everywhere) and performance (all new animation transform-only; reduced-motion and low-power disable every v2 effect with identical end states). Updates the README: new v2 features, terminal command list, accepted deviations, refreshed manual-verification list.

**Blocked by:** 01, 02, 03, 04, 05, 06

**Status:** resolved

- [ ] Expanded smoke pass evidenced per step (named test files or explicit manual-only notes — no pixel/animation-feel claims from jsdom)
- [ ] Keyboard-only pass completes including overview open/select/Esc and terminal command entry; focus returns correctly after overview, terminal close, shutdown/power-on
- [ ] Reduced-motion and low-power paths verified to disable jello, genie, magnification, bounce, log pacing, and overview animation with identical layouts
- [ ] All suites green; production build clean; preview smoke fetch covers `/` and assets
- [ ] README updated: v2 features, terminal commands, known limitations/manual checks, owner swap notes unchanged and still accurate
- [ ] Spec-delta audit: every v2 ticket acceptance item implemented or explicitly reported as a gap; no silent drops

## Comments

- Resolved: implemented in commit `999107f`, merged to `integration/os-portfolio` in `18d0347dfa1b5cdc2247515db9dfb9884f04edd6` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
