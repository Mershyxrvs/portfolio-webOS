# 02: Projects and Certifications windows

**What to build:** Two folder apps rendered entirely from the content module. Projects opens as a window of project cards — thumbnail cover, title, short description, technology tags, and GitHub/live-demo links. Certifications opens as a grid of credential cards — issuer, certificate title, date earned, and a verify/detail link. Both windows open/close/minimize/maximize like every other app and handle placeholder data gracefully.

**Blocked by:** 01 (Desktop tracer bullet)

**Status:** resolved

- [ ] Projects window lists every project from the content module as a card with cover, title, description, tech tags, and working GitHub/live links
- [ ] Certifications window lists every certification as a card with issuer, title, date, and verify link
- [ ] Cards are generated from content data only; adding a content entry adds a card with no code change
- [ ] Links open in a new tab with appropriate rel attributes; missing optional links render gracefully (no dead buttons)
- [ ] Content-contract checks cover projects/certifications (unique ids, required fields, well-formed links) and pass
- [ ] Windows participate fully in window-manager behavior (drag, minimize to dock, maximize, focus)

## Comments

- Resolved: implemented in commit `8448c4f`, merged to `integration/os-portfolio` in `0c2ebda` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
