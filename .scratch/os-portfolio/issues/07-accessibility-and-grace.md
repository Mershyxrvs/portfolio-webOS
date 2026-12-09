# 07: Accessibility, reduced motion, and performance grace

**What to build:** The inclusivity and robustness pass over all built surfaces. All OS chrome (traffic lights, dock, desktop icons, logo menu, Spotlight, theme toggle) is keyboard-focusable with accessible names and visible focus rings; a keyboard-only user can open, minimize, restore, maximize, close, and switch windows and themes. `prefers-reduced-motion` suppresses the boot splash and spring animations. Text contrast holds on glass in both themes, and low-powered devices get reduced-transparency/no-heavy-blur fallbacks without layout change.

**Blocked by:** 02, 03, 04, 05, 06

**Status:** resolved

- [ ] Keyboard-only smoke pass completes: open app → minimize → restore → maximize → close → theme toggle → Spotlight navigation
- [ ] All interactive chrome has accessible names; focus is visible and follows a logical order
- [ ] With reduced-motion preference, boot splash and window animations are disabled/reduced and the site remains fully functional
- [ ] Text contrast on glass surfaces is acceptable in both light and dark themes (verified, surfaces solidified where needed)
- [ ] Reduced-transparency preference (or low-power fallback) renders solid surfaces with identical layout
- [ ] No regressions in existing behavior test suites

## Comments

- Resolved: implemented in commit `1ca2cf9`, merged to `integration/os-portfolio` in `716263e` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
