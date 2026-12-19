# 11: Parity QA and manual verification gate

**What to build:** The release gate for the parity pass: automated coverage of the new seams, a real-browser desktop/mobile smoke pass, and a written parity checklist covering what is automated and what remains manual-only.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10

**Status:** ready-for-agent

- [ ] Deep links open only the target app; normal entry opens About; window geometry stays in the work area at 1280×720, 1440×900, and 1920×1080.
- [ ] About/widget use the 3D avatar and real skill chips; Projects shows featured + grid; Feeds shows the 16:9 post card and peek; Experience shows all sections plus Skills; Contact shows full shortcut values and stacks on mobile.
- [ ] Desktop icons are uniform squircles and the dock contains exactly the registry apps plus GitHub/LinkedIn.
- [ ] Owner-asset fallbacks are honest: no dead link, Case study until a live URL exists, composed cover when no image.
- [ ] No mockup-only skills, certs, stats, handles, stack tags, or fake dock apps exist anywhere.
- [ ] 200% zoom, reduced motion, keyboard focus/traps, and day/night contrast pass.
- [ ] The real-browser desktop and mobile smoke pass is recorded, including the manual-only items (zoom, glass perception, animation feel, DPR, safe-area, soft keyboard).
- [ ] Full test suite and production build are green; parity notes and README are updated.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
