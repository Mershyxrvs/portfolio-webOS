# 01: Dock cursor physics & social confirmation popover

**What to build:** The dock becomes motion-value driven: continuous cursor-distance magnification with spring smoothing and no per-mousemove re-renders (retiring the repeated measure/setState pattern), launch bounce only on a real open transition (closed/minimized → open, never on re-clicking an open app). GitHub and LinkedIn squircle icons join the dock after a divider; clicking either opens a small anchored glass confirmation popover above the icon ("Visit GitHub?" + destination from the content module, Cancel/Visit) — Visit opens the URL in a new tab, Esc/outside-click dismisses, focus lands on Cancel first and returns to the icon on dismiss. The same component ships its "Sorry, this link isn't available yet" variant for later tickets. All copy comes from the content module; reduced-motion/low-power disable magnification and bounce with identical layout.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Dock magnification is continuous with cursor distance, spring-smoothed, and produces no per-mousemove React re-renders (motion values)
- [x] Launch bounce fires only when an app transitions closed/minimized → open; re-clicking an open app only focuses it
- [x] GitHub and LinkedIn icons sit in the dock after a divider with accessible names; URLs come from the content module's social entries
- [x] Clicking a social icon opens an anchored popover (spring scale-in from the icon) with destination text and Cancel/Visit actions; Visit opens a new tab
- [x] Esc/outside-click dismisses with focus returned to the trigger; initial focus is Cancel
- [x] The popover's unavailable variant exists as a reusable component (title/body/dismiss copy from content module) ready for project dead links
- [x] On mobile the popover anchors above the bottom dock clamped to the viewport; static-tile touch behavior from v2 is preserved
- [x] Tests cover magnification behavior + disabled paths, bounce gating, confirm/cancel/Esc/focus behavior, and Visit URL correctness; v1/v2 suites stay green (superseded assertions updated explicitly)

## Comments

- Resolved: implemented in commit `e4b205d`, merged to `integration/os-portfolio` in `d1d5373` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
