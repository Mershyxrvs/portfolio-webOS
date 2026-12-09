# 04: Project detail documents & unavailable-link popover

**What to build:** Clicking a project card (anywhere on it) drills into a document view inside the Projects window with a Back action returning to the list with scroll intact. The document shows: cover banner, Overview, Architecture (content steps rendered as a connected vertical flow of nodes with optional per-step tech chips), Highlights, tech stack, and a sticky footer with View Live and GitHub buttons (lucide icons). Missing/empty detail fields omit their section gracefully. Footer buttons open URLs in new tabs; a missing URL instead shows the "Sorry, this link isn't available yet" popover (from ticket 01's component) anchored to the button — never a dead no-op. All copy/data comes from new per-project detail fields in the content module (overview, highlights, architecture steps), shipped with placeholder content.

**Blocked by:** 01 (dock motion & social popover)

**Status:** resolved

- [x] Card click opens the detail view; Back returns to the list with scroll position preserved; detail is fully scrollable including on mobile sheets
- [x] Overview, Highlights, Architecture flow, and tech stack render from content data; architecture steps show connected nodes in order with optional tech chips
- [x] View Live / GitHub footer buttons open their URLs in new tabs; buttons are always present in detail view
- [x] Clicking a button whose URL is missing shows the unavailable popover variant anchored to the button (focus-safe dismiss, Esc/outside close)
- [x] External links use target=_blank with rel="noopener noreferrer" and accessible names including the project title
- [x] Content-contract tests cover detail fields (architecture step shapes, unique/required fields where applicable); empty-section cases render without breakage
- [x] Window-manager behavior (minimize/restore preserving detail state, maximize, focus) works from both list and detail views; all suites green

## Comments

- Resolved: implemented in commit `72b067f`, merged to `integration/os-portfolio` in `3961c7c` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
