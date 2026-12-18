# 01: Identity & content truth

**What to build:** The portfolio presents Mershy truthfully on every surface. Real identity (display name Mershy, email, GitHub, LinkedIn) replaces all placeholders, the placeholder Twitter social is removed, demoexam joins as the flagship Case study, projects declare honest statuses and filter categories, feed posts declare types, likes stop pretending to be global counts, and copy is updated. The content contract fails loudly if placeholders or dishonest states return.

Blocked by: None (can start immediately)

Status: resolved

- [ ] Menu bar, lock screen, About, Contact, Terminal, and résumé surfaces show "Mershy" with the real role and Bangkok location; no alex-morgan, AM avatar, or iforgetmyemail001 placeholders remain.
- [ ] Socials are GitHub, LinkedIn, and Email pointing at the real URLs; no Twitter/X entry.
- [ ] Content exposes five projects with demoexam first and an explicit Case study status; filter categories are declared per project.
- [ ] Feed posts declare a type/tag and no fabricated global like counts are displayed.
- [ ] The content contract test fails on placeholder identity, duplicate ids, missing referenced assets, or a project with neither a real URL nor an explicit honest status.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit a64a4d3). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
