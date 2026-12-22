# 04: Final verification gate

**What to build:** A closing verification pass proving the final fixes landed without regressions: full suite, production build, and a real-browser check of the touched surfaces.

**Blocked by:** 01 (Shared galleries at the correct aspect), 02 (Résumé skills alignment and container-driven About), 03 (Lock focus visibility, evidence, and tracker hygiene)

Status: ready-for-human

- [x] Full test suite and production build are green.
- [x] Projects detail galleries show uncropped 4:5 slides matching the feed posts.
- [x] About and Experience skill groups cover the résumé PDF core skills; narrow About windows show no spill.
- [x] The lock screen shows a focus outline on mount, has no action buttons, and unlocks with Enter/Space/click.
- [x] Tracker files use canonical status labels with checked boxes where work is complete.
- [x] Real-browser desktop/mobile screenshots are recorded in the notes for lock, About, Projects detail, and Feeds.
- [x] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.

## Comments

- Shipped in a0bfac9 (verification gate; merged d58c1d0): Final verification gate recorded: full suite (605 tests) and production build green; Projects detail 4:5 uncropped galleries matching feed posts, About/Experience PDF skill coverage with no narrow-width spill, lock outline-on-mount with no buttons and Enter/Space/click unlock, canonical tracker labels/checked boxes — see `04-verification-notes.md` for the evidence table and screenshots.
