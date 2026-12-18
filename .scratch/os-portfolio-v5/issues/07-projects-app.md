# 07: Projects app v5

**What to build:** Projects matches the mockup's information architecture: All / AWS / DevOps / AI filter chips, honest Live / In progress / Case study badges, demoexam first as the flagship with an architecture-diagram cover and no dead link, and architecture/topic covers for projects without screenshots. The existing project detail view stays, now deep-linkable.

Blocked by: 01 (Identity & content truth), 06 (Deep-link router)

Status: resolved

- [ ] Filter chips narrow the list correctly, with a helpful empty state when nothing matches.
- [ ] demoexam appears first with flagship styling, an architecture cover, a Case study badge, and no invented or dead live/GitHub link.
- [ ] Every project shows an honest status badge; no project is labeled Live without a verified live URL.
- [ ] Covers are a supplied image or a composed architecture/topic card, never a generic gradient "Project" placeholder.
- [ ] The detail view shows overview, architecture, highlights, and tech stack, with a working back action.
- [ ] A project deep link opens and focuses the matching card/detail.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit ee78e2f). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
