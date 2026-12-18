# 11: Terminal + Island v5

**What to build:** The Terminal gains a `demoexam` command that opens the flagship project, `projects` lists the five real projects, and `socials` prints the real links. The Island gains "Currently learning" and "Latest project" rows that open the right app, alongside the existing calendar, weather, and activities.

Blocked by: 01 (Identity & content truth), 06 (Deep-link router)

Status: resolved

- [ ] `demoexam` opens the demoexam project detail; `projects` lists all five real projects; `socials` prints the real GitHub, LinkedIn, and email.
- [ ] Existing commands, the MERSHY ASCII banner, neofetch, and help output still work.
- [ ] The Island shows currently-learning and latest-project rows sourced from content, and each opens the matching app/view.
- [ ] Calendar, weather, and activities continue to work in the Island.
- [ ] Unknown commands and unknown apps still fail gracefully.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 17cc363). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
