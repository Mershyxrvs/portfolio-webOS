# 04: Feeds window (Instagram-style)

**What to build:** A Feeds folder app styled like an Instagram profile, driven entirely by content-module feed entries. It shows a profile header (avatar, name/title, stats line), a grid of post cards (image area, caption preview, date), and clicking a post opens a detail view with the full image, complete caption, and date. Adding a post later means adding one image asset and one content entry — no code changes.

**Blocked by:** 01 (Desktop tracer bullet)

**Status:** ready-for-agent

- [ ] Feeds window shows a profile header (avatar, identity, stats) sourced from the content module
- [ ] Post grid renders every feed entry from the content module with image area, caption preview, and date
- [ ] Clicking a post opens a detail view with full caption and date; detail can be dismissed back to the grid
- [ ] Placeholder post images render as self-generated gradient/pattern cards (no external stock photos)
- [ ] Empty/long-caption edge cases render without layout breakage
- [ ] Content-contract checks cover feed entries (unique ids, dates, asset references exist) and pass
