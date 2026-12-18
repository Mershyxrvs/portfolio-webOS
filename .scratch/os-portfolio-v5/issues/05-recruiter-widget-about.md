# 05: Recruiter widget + About default-open

**What to build:** After unlock, the About Me app opens by default and a small glass recruiter widget sits beside it (never replacing it). The widget carries name/role/location, a one-line pitch, View Projects / Download Résumé / Contact actions, and currently-learning plus latest-project lines.

Blocked by: 01 (Identity & content truth), 03 (Liquid Glass visual system + shell chrome)

Status: resolved

- [ ] About Me opens by default after unlock, with the widget visible beside it on desktop.
- [ ] Widget shows name, role, location, one-line pitch, and the three actions.
- [ ] View Projects, Download Résumé, and Contact each perform their real action.
- [ ] Widget shows currently-learning and latest-project lines sourced from content.
- [ ] On mobile the widget and About stack without losing any action.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 828e32b). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
