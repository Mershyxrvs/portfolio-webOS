# 04: Redesigned lock screen

**What to build:** The lock screen becomes the mockup's recruiter-ready first impression: big live clock and date, Mershy identity, "Open to Junior DevOps roles · Bangkok", the motto "Build anyway.", an Unlock action, and a Skip-to-projects fast path.

Blocked by: 01 (Identity & content truth), 03 (Liquid Glass visual system + shell chrome)

Status: resolved

- [ ] Lock screen shows a large live clock, date, Mershy, role, Bangkok, open-to-roles line, and the motto.
- [ ] Unlock enters the desktop; Skip to projects lands on Projects with demoexam first.
- [ ] Re-locking and unlocking preserves the desktop window state as before.
- [ ] Fully keyboard operable (Enter/Space/Escape as appropriate) with sensible focus after unlock.
- [ ] Reduced motion keeps only a fade; mobile shows a large-tap-target version.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 41258f8). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
