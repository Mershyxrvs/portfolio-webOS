# 02: Résumé skills alignment and container-driven About

**What to build:** Every core skill named in the résumé PDF appears in the grouped skills rendered by About and Experience, and the About window responds entirely to its own width with container queries.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The skill groups include the PDF's core skills, explicitly FastAPI, React, PostgreSQL, Redis, GHCR and Trivy, without inventing skills beyond the résumé and existing project content.
- [ ] About and Experience render the same grouped skills from the single content source.
- [ ] No viewport breakpoint layout classes (`sm:`/`md:`/`lg:`) remain in the About window; padding, hero layout, bento columns and the Currently grid use container queries.
- [ ] At a narrow About window width the cards stack readably with no horizontal overflow or mid-word spill.
- [ ] The content contract asserts the PDF core-skill list is covered.
- [ ] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.
