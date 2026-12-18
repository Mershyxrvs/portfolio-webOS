# 09: Experience app v5

**What to build:** Experience presents one merged, scannable document for Work Experience, Education, Certifications, and Skills, with a Download Résumé action. Certifications distinguish in-progress from earned honestly and never show a fake verify link. All entries and dates come from the content source.

Blocked by: 01 (Identity & content truth), 03 (Liquid Glass visual system + shell chrome)

Status: resolved

- [ ] Work Experience, Education, Certifications, and Skills appear as one coherent document.
- [ ] Download Résumé downloads the current PDF.
- [ ] An in-progress certification shows an in-progress treatment with no verify link; an earned one shows its date and verify action only when a credential URL exists.
- [ ] Dates, institutions, roles, and certifications match the content source exactly; none are copied from the mockups.
- [ ] Readable at mobile width and at 200% zoom.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 52da2dc). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
