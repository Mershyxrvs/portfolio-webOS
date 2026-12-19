# 05: Feeds post-card layout

**What to build:** Feeds uses the design page's post-card shape: author row with the 3D avatar and type pill, caption, a 16:9 cover, tag chips, and a footer with local Like, Share, and bookmark. Pagination keeps the next-post peek, loading, end, and empty states.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Each post shows the 3D avatar, name, date, type pill, caption, 16:9 cover, tags, and the footer actions.
- [ ] Like is local and honest (no fabricated global count); Share copies the post deep link with a toast; bookmark toggles.
- [ ] The next post peeks below, with loading-more, end-of-feed, and empty-filter states.
- [ ] Supplied cover images render; otherwise the composed topic cover keeps the 16:9 aspect and is never a generic “Feed” placeholder.
- [ ] The demoexam launch post stays first and the feed remains keyboard/screen-reader reachable.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
