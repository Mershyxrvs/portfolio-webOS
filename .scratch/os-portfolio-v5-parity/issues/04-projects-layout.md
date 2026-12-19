# 04: Projects featured and grid layout

**What to build:** Projects matches its design page: a full-width featured demoexam card first, then a responsive two-column grid of the remaining projects, while keeping the v5 filters, statuses, covers, and detail view.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] demoexam renders first as a full-width featured card with Flagship and Case study badges, its composed cover, description, real stack tags, and a View project action (no live/GitHub action without a real URL).
- [ ] The remaining projects render in a two-column grid on wide screens and one column on narrow/mobile, each with status badge, cover, title, description, tags, and View project.
- [ ] Filter chips still filter correctly with an empty state, and a project deep link still opens its detail.
- [ ] The detail view keeps overview, architecture, highlights, tech stack, and back.
- [ ] No mockup-only stack tags, project counts, or split portfolio card are copied.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
