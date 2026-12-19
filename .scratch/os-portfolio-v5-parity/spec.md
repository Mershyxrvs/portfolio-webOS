# Spec: OS Portfolio v5 Parity — Design-to-Output Match & Owner-Supplied Assets

**Status:** ready-for-agent
**Parent spec:** `.scratch/os-portfolio-v5/spec.md` (all v5 architecture, content, shell, app, mobile, and test decisions remain in force). This spec covers only the gap between the finished v5 build and the final desktop design pages, plus the owner-supplied asset placeholders documented as remaining by design.

---

## Problem Statement

The v5 build is functionally complete and matches the design pages in structure, but a side-by-side comparison at 1920×1080 shows it is not yet the same product visually. App windows open at small default sizes and clip their own content; overlapping glass windows let text ghost through each other; About and the recruiter widget still show an "M" initials tile instead of the supplied 3D avatar; Projects and Feeds do not use the design pages' featured-card / post-card layouts; Experience and Contact are cramped single columns; and desktop icons use the older pocket-folder presentation instead of the design pages' uniform glass squircles. Separately, a few assets (demoexam screenshot and links, project/feed covers, résumé PDF, favicon) can only be supplied by the owner, and manual visual checks (real-browser zoom, glass perception, animation feel, device DPR) cannot be automated.

This spec closes the first gap with code and makes the second gap explicit, honest, and easy to fill later.

## Solution

A parity pass that makes the built output match the desktop design pages without adding new features:

- App windows get per-app default sizes and positions that fit their content; content scrolls inside a window instead of being clipped by the window or dock.
- Glass keeps its clear refractive look, but window bodies get enough surface opacity/scrim that overlapping windows never ghost text through each other, and body text keeps ≥ 4.5:1 contrast day and night.
- About Me becomes the design page's identity card: supplied 3D avatar, greeting, bio, skill chips, open-to-work, location, Currently block, and truthful footer facts.
- The recruiter widget becomes the design page's minimal quick view: 3D avatar, name, short role label, location + open-to-work, and View Projects. The currently/latest rows live in the About app, not the widget (design-page parity; confirmed in grilling).
- Projects uses the featured demoexam card plus a two-column grid; Feeds uses the design page's post card with a 16:9 cover and footer actions.
- Experience becomes the design page's header + two-column document with a Skills footer; Contact becomes the split profile pane + form.
- Desktop icons use uniform glass squircle app tiles; the dock is larger and closer to the design page while keeping the real app set.
- Menu bar drops the duplicated focused-app label and matches the design page's clock format.
- Owner-supplied assets remain honest placeholders until supplied, with documented drop-in fields; a parity checklist records what is automated and what is manual-only.

No new apps, no fake Safari/Settings entries, no invented content.

## User Stories

1. As a visitor, I want each app window to open large enough to show its main content without clipping, so that I can use Projects, Feeds, Experience, and Contact without fighting the window.
2. As a visitor, I want window content to scroll inside the window and never hide under the dock, so that every control remains reachable.
3. As a visitor opening a shared deep link, I want only the target app open, so that I see that app cleanly instead of stacked over About.
4. As a visitor, I want a normal entry to keep opening About by default, so the recruiter landing behavior from v5 is preserved.
5. As a visitor, I want overlapping glass windows to stay readable, so that text from a window behind never ghosts through the one in front.
6. As a visitor in either theme, I want body text on glass to remain ≥ 4.5:1 contrast, so that the clear glass never costs legibility.
7. As a visitor, I want the About Me app to show my supplied 3D avatar, so that it looks like me rather than an initials tile.
8. As a visitor, I want About to greet me, summarize me, and show my real skill chips, so that I can scan fit quickly.
9. As a recruiter, I want About's footer facts to be truthful (hands-on experience, focus area), so that nothing overclaims.
10. As a recruiter, I want the widget's role and availability to be fully readable, so that truncation never hides the point; currently-learning and latest-project stay in the About app.
11. As a visitor, I want Projects to lead with the flagship demoexam card and then a two-column grid, so that the strongest work gets the strongest placement.
12. As a visitor, I want the Projects card content to match its design page (badges, title, description, tags, actions), so that scanning projects feels intentional.
13. As a visitor, I want Feeds posts to use the design page's card shape with a 16:9 cover and a footer of actions, so that the feed reads like a feed rather than a diagram viewer.
14. As a visitor, I want the next post to peek below the current one, so that infinite scroll is discoverable.
15. As a recruiter, I want Experience in the design page's two-column layout with Skills across the bottom, so that work, education, and certifications are visible together.
16. As a recruiter, I want Contact in the design page's split layout with the profile and full shortcut values on the left and the form on the right, so that reaching out is obvious and complete.
17. As a visitor, I want the dock larger and more legible while containing only real apps, so that it looks like the design page without becoming a fake launcher.
18. As a visitor, I want uniform glass squircle desktop icons, so that the desktop matches the design page's icon language.
19. As a visitor, I want the menu bar to show each app once and a familiar clock format, so that the chrome does not look duplicated or improvised.
20. As the owner, I want demoexam's real screenshot and URLs to drop in through content fields, so that the flagship can become Live without code changes.
21. As the owner, I want the résumé PDF and favicon to drop in at fixed asset paths, so that final branding needs no code changes.
22. As the owner, I want project and feed covers to accept real images while falling back to honest composed covers, so that no card is ever a generic gradient placeholder.
23. As a visitor, I want the Case study badge to remain until demoexam has a verified live URL, so that status is never faked.
24. As a keyboard user, I want the resized windows and new layouts to keep focus order, traps, and Escape behavior, so that parity does not regress accessibility.
25. As a mobile visitor, I want the same layouts stacked as one sheet, so that the parity pass does not fork the mobile product.
26. As a visitor with reduced motion, I want the parity changes to stay static/fade-only, so that the experience remains comfortable.
27. As a release owner, I want a parity matrix plus manual-only checklist, so that "same design" is a documented, verifiable claim rather than impression.

## Implementation Decisions

### Window geometry and stacking
- Give each app a default desktop size chosen from its content: About compact; Projects, Feeds, Experience, and Contact large (roughly the design page's centered window, capped by viewport minus menu bar and dock clearance); Terminal medium.
- Position windows centered with a small cascade offset so two windows remain distinguishable. Clamp to the work area (menu bar top, dock bottom).
- Content scrolls inside the window body. A window must never render its own controls under the dock.
- On a deep link, open only the target app (plus any state it needs), not the default About window. On a normal entry, About still opens by default with the recruiter widget.
- Windows are freely resizable from all eight edges and corners, with per-app minimum sizes, while maximize/restore continues to coexist with free resize.
- Geometry is remembered for the session only and resets on reload, so the designed home layout is always the first impression.
- Keep the existing window-manager actions (open/close/minimize/maximize/focus) and restore geometry unchanged.

### Glass and legibility
- Keep the clear, refractive glass tokens and edge highlights. Raise only the window-body surface opacity/scrim until text from a window behind is not readable through the front window.
- Long body text sits on the stronger scrim; short labels may stay on clearer glass.
- Re-verify ≥ 4.5:1 contrast over the brightest day regions and the night wallpaper in both themes.
- Do not turn the design into opaque flat panels; the wallpaper must remain visible around and through the chrome.

### About Me and widget
- About uses the supplied 3D avatar (content-owned path) instead of initials, a greeting line, the bio, skill chips derived from the content skill groups (not invented skills), the open-to-work pill, location, a Currently block (learning + latest project), and a truthful footer (hands-on experience and focus area from content).
- The widget is the design page's minimal quick view: 3D avatar, name, short role, location + open-to-work, and View Projects. It sits top-left under the menu bar, left-aligned with the About window and clear of the icon column. Résumé and Contact remain reachable from About, Experience, and the Contact app.
- The 3D avatar is used in About, the widget, Feeds, and Contact. The lock screen stays identity-text-only, with no avatar, matching its design page.
- All new copy lives in the content copy module. No mockup-only skills, stats, or certifications are copied.

### Home page composition
- Desktop home opens About (focused, in front) and Projects (open, to the right) together, matching the design page.
- Below the side-by-side threshold the windows cascade; Projects stays focusable and is never hidden behind About with no way to reach it.
- Mobile keeps About as the single active sheet; Projects is reached from the dock.
- Apps are launched from the desktop icon column, the dock, and Spotlight only.

### Projects
- Featured full-width demoexam card first: composed cover, Flagship and Case study badges, title, description, real stack tags, and View project. No live/GitHub action until a real URL exists.
- Remaining projects in a responsive two-column grid (one column on mobile/narrow desktop) with status badge, composed architecture/topic cover, title, description, tags, and View project.
- Filter chips and detail view stay as shipped in v5; deep-link focus still works.

### Feeds
- Post card follows the design page: author row (3D avatar, name, relative or formatted date, type pill), caption, 16:9 cover, tag chips, and a footer with local Like, Share, bookmark, and no fabricated counts.
- Pagination keeps next-post peek, loading, end, and empty states. The demoexam launch post stays first.
- Covers accept a supplied image; otherwise the composed topic cover keeps a 16:9 aspect.

### Experience
- Header row: trophy tile, title, subtitle, and Download Résumé.
- Two-column body: Work Experience + Education + Summary on the left; Certifications on the right; Skills as a full-width footer row.
- Short windows collapse to one column; all sections remain reachable and untruncated.
- Certifications keep honest in-progress/earned treatment and no fake verify link.

### Contact
- Split layout: left profile pane (3D avatar, name, role, open-to-work, location, focus, short pitch, stacked Email/GitHub/LinkedIn rows with full values, availability line); right form (name, email, subject, message, counters, Send, response-time copy only if the owner confirms it).
- Social shortcuts keep the external-link confirmation. The form keeps validation, endpoint-or-mailto fallback, and the restored 5000-character message capacity.
- Stack the two panes on mobile.

### Shell and icons
- Desktop icon column uses uniform glass squircle app tiles for all registry apps; retire the pocket-folder desktop presentation and update its tests.
- Dock uses larger tiles in a glass tray with running dots, containing exactly the registry apps plus GitHub/LinkedIn. No Safari, Settings, or other fake apps; a decorative bin is omitted rather than made clickable-but-dead.
- Menu bar keeps only the M menu button and the Mershy OS brand on the left: the app text links and the focused-app title are removed. The right side keeps Spotlight, Activities, the theme toggle, and the clock, whose compact weekday/date/time format is owned by content copy. Do not add fake Wi-Fi/battery indicators; truthful status chrome is out of scope for this pass.
- Registry glyphs stay: person (About), code brackets (Projects), photo (Feeds), trophy (Experience), paper plane (Contact), prompt (Terminal), plus brand marks for GitHub/LinkedIn.

### Owner-supplied assets
- demoexam: add optional screenshot cover, live URL, and GitHub URL fields. Until supplied, the card stays Case study with the composed architecture cover and no dead link.
- Project/feed covers: accept a real image path per item; fall back to the composed cover.
- Résumé PDF and favicon: fixed asset paths already exist; the owner replaces the files.
- The 3D avatar is now used everywhere identity imagery appears (About, widget, Feeds, Contact, lock screen if it shows an avatar).

### Known mock flaws (must not be copied)
Invented menu items, wrong dates, wrong demoexam stack tags, split portfolio card, wrong project count, inflated experience/project/guide stats, invented certifications, wrong education years, skills not in content (Kubernetes, Nginx, etc.), fake like/comment counts, placeholder email/handles, and fake app entries in the dock.

## Testing Decisions

- **Good test:** asserts externally visible behavior or content truth through the public UI or a pure unit interface; never window pixel sizes, class names, or animation internals, except where a size is a stated contract (e.g. cover aspect ratio helper).
- **Approved seams (same as v5):** shell behavior through the public UI, content contract, window-manager/theme units, and the deep-link router. No new seam is needed; window geometry clamps are window-manager units.
- Coverage to add or extend:
  - Deep link opens only the target app; normal entry opens About.
  - Window default geometry stays inside the work area at 1280×720, 1440×900, and 1920×1080, and every app's primary action is reachable (no dock overlap).
  - About/widget render the 3D avatar path and content-derived skill chips/facts, with no truncated critical labels.
  - Projects renders one featured card plus the remaining grid and filters still work.
  - Feeds cover aspect and footer actions; next-post peek present.
  - Experience shows all four sections plus Skills; certifications stay honest.
  - Contact shows full shortcut values and the split layout stacks on mobile.
  - Desktop icons render squircle tiles for every registry app; dock contains exactly registry apps + GitHub/LinkedIn.
  - Owner-asset fallbacks: no dead link, Case study until a live URL exists, composed cover when no image.
- **Manual-only checklist:** real-browser 200% zoom, glass perception/contrast by eye, animation feel, device DPR, iOS safe-area, soft-keyboard behavior. Record results in the parity notes.

## Out of Scope

- New apps or features (Safari, Settings, functional Trash, comments, shared like counts, backend).
- Parallax/video/WebGL wallpaper.
- Fake Wi-Fi/battery status chrome.
- Copying mockup-only content (skills, certs, stats, dates, stack tags, handles).
- Inventing demoexam links or screenshots; those stay owner-supplied.
- Rebuilding the window manager, shell architecture, or mobile sheet model.
- Pixel-perfect image diffing.

## Further Notes

### Parity matrix (design page → current output)

| Surface | Design page | Current output | Gap |
| --- | --- | --- | --- |
| Lock screen | Full-bleed art, brand top-left, status top-right, clock, identity, pill, Unlock/Skip, motto | Matches composition; no lock-screen brand/status chrome | Minor: brand/status only; do not add fake battery |
| Homepage / About | Large About window, 3D avatar, greeting, skills, stats footer, widget | About opens centered with M tile, long bio, no skills/stats; widget truncates | Avatar, layout, skills, footer, widget |
| Projects | Large window, featured demoexam, 2-column grid | Small window, single cramped column, clipped | Window size + featured/grid layout |
| Feeds | Large window, post card, 16:9 cover, footer, peek | Small window, oversized cover, clipped, next post not visible | Window size + card/cover layout |
| Experience | Two-column document + skills footer | Narrow column, certs clipped | Window size + two-column layout |
| Contact | Split profile pane + form | Small window, 3-column truncated shortcuts, form clipped | Window size + split layout + full values |
| Terminal | Not shown on desktop pages | Works and matches the OS style | None |
| Desktop icons | Uniform glass squircles | Pocket folders for Projects/Experience | Icon presentation |
| Dock | Large tray, many icons | Small tray, real apps only | Size/style only; keep real app set |
| Menu bar | Brand, nav, status, clock | Brand, nav, duplicate app title, search/activities/theme/clock | Remove duplicate; clock format |

### Owner-supplied drop-ins

- demoexam screenshot + live URL + GitHub URL (stays Case study until live).
- Real covers for projects and feed posts.
- Final résumé PDF and favicon.

### Manual-only verification

Real-browser 200% zoom, glass perception/contrast by eye, animation feel, device DPR, iOS safe-area, soft-keyboard behavior. Everything else is covered by the automated seams above.
