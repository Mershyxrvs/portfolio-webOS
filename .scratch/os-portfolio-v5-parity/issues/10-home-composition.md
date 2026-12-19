# 10: Home page composition

**What to build:** The desktop home page matches the design page: the minimal recruiter widget top-left, About focused in front, and Projects open to the right. Narrow widths cascade without hiding Projects, mobile keeps About as its single sheet, and the 3D avatar appears in the identity surfaces.

**Blocked by:** 01 (Window geometry, resizing, and work-area fit), 02 (Menu bar, desktop icons, and dock chrome), 03 (About Me identity layout), 09 (Glass legibility over overlapping windows)

**Status:** ready-for-agent

- [ ] Desktop home opens About (focused) and Projects (open, right) together; the arrangement matches the design page's proportions.
- [ ] The widget sits top-left under the menu bar, left-aligned with About and clear of the icon column.
- [ ] The widget is minimal: 3D avatar, name, short role with no ellipsis, Bangkok + open-to-work, View Projects.
- [ ] Below the side-by-side threshold, windows cascade and Projects remains focusable.
- [ ] Mobile keeps About as the single active sheet; Projects is reachable from the dock.
- [ ] The 3D avatar is used in About, widget, Feeds, and Contact; the lock screen remains identity-text-only.
- [ ] Apps launch only from desktop icons, the dock, and Spotlight.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
