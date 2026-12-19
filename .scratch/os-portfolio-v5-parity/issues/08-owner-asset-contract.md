# 08: Owner-supplied asset contract

**What to build:** The remaining owner assets have honest, documented drop-in points: demoexam's screenshot and live/GitHub URLs, per-project and per-post cover images, the résumé PDF, and the favicon. Until they are supplied, the flagship stays an honest Case study with a composed cover and no dead link.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Content supports an optional demoexam screenshot, live URL, and GitHub URL; the card shows those actions only when present.
- [ ] demoexam is labeled Case study until a verified live URL exists, and is never labeled Live without one.
- [ ] Projects and feed posts accept an optional real cover image and fall back to the composed cover when absent.
- [ ] The résumé PDF and favicon are read from their fixed asset paths; replacing the files needs no code change.
- [ ] The content contract validates referenced assets without failing on intentionally absent optional ones.
- [ ] A short owner note documents exactly which fields/files to supply and what changes when they do.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
