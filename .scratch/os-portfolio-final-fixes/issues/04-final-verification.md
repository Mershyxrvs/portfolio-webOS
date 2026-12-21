# 04: Final verification gate

**What to build:** A closing verification pass proving the final fixes landed without regressions: full suite, production build, and a real-browser check of the touched surfaces.

**Blocked by:** 01 (Shared galleries at the correct aspect), 02 (Résumé skills alignment and container-driven About), 03 (Lock focus visibility, evidence, and tracker hygiene)

**Status:** ready-for-agent

- [ ] Full test suite and production build are green.
- [ ] Projects detail galleries show uncropped 4:5 slides matching the feed posts.
- [ ] About and Experience skill groups cover the résumé PDF core skills; narrow About windows show no spill.
- [ ] The lock screen shows a focus outline on mount, has no action buttons, and unlocks with Enter/Space/click.
- [ ] Tracker files use canonical status labels with checked boxes where work is complete.
- [ ] Real-browser desktop/mobile screenshots are recorded in the notes for lock, About, Projects detail, and Feeds.
- [ ] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.
