# 08: Feeds app v5

**What to build:** Feeds becomes a single-column infinite scroll with All / Activities / Guides / Projects filters. Each post shows the 3D avatar, a real cover, caption, tags, date, Like, Share, and bookmark. Likes persist locally and are labeled honestly; Share copies the post's deep link and shows a toast. Loading-more, next-post peek, end-of-feed, and empty-filter states are all present, with the demoexam launch post first.

Blocked by: 01 (Identity & content truth), 06 (Deep-link router)

Status: resolved

- [ ] The feed loads in pages as the visitor scrolls, with the next post peeking, a loading state, an end state, and an empty-filter state.
- [ ] All / Activities / Guides / Projects filters show only matching posts.
- [ ] Like toggles and survives reload via localStorage, with no fabricated global count; bookmark toggles.
- [ ] Share copies a link that reopens that exact post, and a "Link copied" toast confirms it.
- [ ] The demoexam launch post is first, posts use the 3D avatar, and no cover is a generic "Feed" placeholder.
- [ ] Posts and controls are keyboard and screen-reader reachable.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit e175269). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
