# 06: Experience two-column document

**What to build:** Experience matches its design page: a header with trophy tile, title, subtitle, and Download Résumé; a two-column body with Work Experience, Education, and Summary on the left and Certifications on the right; and a full-width Skills footer. It collapses to one column on narrow windows without truncating anything.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Header shows the trophy tile, title, subtitle, and a working Download Résumé action.
- [ ] Wide windows show the two-column body plus the Skills footer; narrow windows stack to one column with every section reachable.
- [ ] Certifications keep honest in-progress vs earned treatment and never show a fake verify link.
- [ ] All roles, dates, institutions, and certifications come from content; no mockup-only certs or education years are introduced.
- [ ] Readable at mobile width and 200% zoom with no clipping.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
