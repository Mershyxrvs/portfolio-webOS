# 03: Activities overview

**What to build:** A GNOME-style overview showing every open window as a stylized preview card (app icon, title, mini titlebar, glass tint — not live window clones). It opens from a menu-bar Activities button, the Super/Meta key, or a top-left hot corner, dims the desktop behind a grid of previews, and clicking a preview restores/focuses that window (minimized windows restore too). Esc or clicking the backdrop closes the overview back to the untouched desktop state.

**Blocked by:** 01 (motion system)

**Status:** resolved

- [ ] Overview opens via menu-bar Activities button, Super/Meta key, and top-left hot corner; Esc/backdrop closes it without changing window state
- [ ] Every open (including minimized) window appears exactly once as a preview card with correct icon/title; closed apps do not appear
- [ ] Clicking (or Enter on) a preview restores/focuses that window per the motion system's transitions and closes the overview
- [ ] Overview can be opened when only About Me is open, and handles the zero-window case gracefully (empty state, no crash)
- [ ] Opening/closing the overview is keyboard accessible (focus lands sensibly, focus returns to opener on Esc)
- [ ] Under reduced-motion, overview transitions are instant with identical behavior
- [ ] Tests cover all three open triggers, preview correctness, focus-on-select, and Esc close; v1 suites stay green

## Comments

- Resolved: implemented in commit `a1a9d1b`, merged to `integration/os-portfolio` in `9e3f2bd` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
