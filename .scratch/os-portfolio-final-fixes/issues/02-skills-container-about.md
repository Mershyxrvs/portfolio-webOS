# 02: Résumé skills alignment and container-driven About

**What to build:** Every core skill named in the résumé PDF appears in the grouped skills rendered by About and Experience, and the About window responds entirely to its own width with container queries.

**Blocked by:** None (can start immediately)

Status: ready-for-human

- [x] The skill groups include the PDF's core skills, explicitly FastAPI, React, PostgreSQL, Redis, GHCR and Trivy, without inventing skills beyond the résumé and existing project content.
- [x] About and Experience render the same grouped skills from the single content source.
- [x] No viewport breakpoint layout classes (`sm:`/`md:`/`lg:`) remain in the About window; padding, hero layout, bento columns and the Currently grid use container queries.
- [x] At a narrow About window width the cards stack readably with no horizontal overflow or mid-word spill.
- [x] The content contract asserts the PDF core-skill list is covered.
- [x] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.

## Comments

- Shipped in a0080df: Résumé skills alignment and container-driven About landed: grouped skills cover the PDF core skills (incl. FastAPI, React, PostgreSQL, Redis, GHCR, Trivy) from the single content source in both About and Experience; About padding/hero/bento/Currently use container queries with no viewport `sm:`/`md:`/`lg:` layout classes and no spill at narrow widths; content contract asserts PDF core-skill coverage.
