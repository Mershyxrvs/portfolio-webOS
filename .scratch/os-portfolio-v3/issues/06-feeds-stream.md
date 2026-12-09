# 06: Feeds stream — infinite scroll, like & share

**What to build:** The Feeds window becomes a single-column Instagram-style stream (profile header retained; grid/detail retired). It renders an initial batch of 4 posts; scrolling near the bottom loads +4 more behind a shimmer skeleton until the content list is exhausted, then shows an end-of-feed line. Each post shows image, caption, date, ♥ like button (count = content base likes, toggling your like updates it and persists in localStorage by post id) and a Share button (native share sheet when available, else copies a `#feeds/<post-id>` link with a "Link copied" toast). Double-click/double-tap on an image fires a heart-burst animation and likes the post if unliked. Scroll position survives minimize/restore. All post data (including base likes) comes from the content module with placeholder posts shipped.

**Blocked by:** 05 (icon system — final Feeds desktop icon)

**Status:** resolved

- [x] Stream renders header + first batch of 4 from content in order; sentinel loads subsequent batches of 4 with skeleton placeholders until exhausted, then the end line
- [x] Like button toggles state/count correctly; double-tap/click image bursts a heart and likes when unliked (no un-like on double-tap)
- [x] Likes persist across reload (localStorage) and are isolated per post id; corrupted/absent stored data degrades to unliked
- [x] Share uses navigator.share when present; fallback copies the post anchor link and shows a toast; share cancel does not error
- [x] Scroll position is preserved across minimize/restore and across mobile sheet close/reopen within the session; long captions/empty captions render without breakage
- [x] Tests cover batching/end line (fake timers/intersection seams as established), like persistence + double-tap, share both paths (mocked seams), and content-contract fields for posts (base likes, ids, dates, assets); all suites green

## Comments

- Resolved: implemented in commit `3a9182c`, merged to `integration/os-portfolio` in `504973d` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
