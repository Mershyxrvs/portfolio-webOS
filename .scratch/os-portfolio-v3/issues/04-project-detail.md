# 04: Project detail documents & unavailable-link popover

**What to build:** Clicking a project card (anywhere on it) drills into a document view inside the Projects window with a Back action returning to the list with scroll intact. The document shows: cover banner, Overview, Architecture (content steps rendered as a connected vertical flow of nodes with optional per-step tech chips), Highlights, tech stack, and a sticky footer with View Live and GitHub buttons (lucide icons). Missing/empty detail fields omit their section gracefully. Footer buttons open URLs in new tabs; a missing URL instead shows the "Sorry, this link isn't available yet" popover (from ticket 01's component) anchored to the button — never a dead no-op. All copy/data comes from new per-project detail fields in the content module (overview, highlights, architecture steps), shipped with placeholder content.

**Blocked by:** 01 (dock motion & social popover)

**Status:** ready-for-agent

- [ ] Card click opens the detail view; Back returns to the list with scroll position preserved; detail is fully scrollable including on mobile sheets
- [ ] Overview, Highlights, Architecture flow, and tech stack render from content data; architecture steps show connected nodes in order with optional tech chips
- [ ] View Live / GitHub footer buttons open their URLs in new tabs; buttons are always present in detail view
- [ ] Clicking a button whose URL is missing shows the unavailable popover variant anchored to the button (focus-safe dismiss, Esc/outside close)
- [ ] External links use target=_blank with rel="noopener noreferrer" and accessible names including the project title
- [ ] Content-contract tests cover detail fields (architecture step shapes, unique/required fields where applicable); empty-section cases render without breakage
- [ ] Window-manager behavior (minimize/restore preserving detail state, maximize, focus) works from both list and detail views; all suites green
