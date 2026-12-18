# Spec: OS Portfolio v5 — Mershy OS Redesign (Liquid Glass over Alpine Day/Night)

**Status:** ready-for-agent
**Parent specs:** v1 (`.scratch/os-portfolio/spec.md`), v2 (`.scratch/os-portfolio-v2/spec.md`), v3 (`.scratch/os-portfolio-v3/spec.md`), v4 (`.scratch/os-portfolio-v4/spec.md`). This delta amends prior rounds only where stated; every other decision (window manager, app registry, content module, power phases, mobile sheet reducer, island, test seams, accessibility paths) remains in force.
**Rule zero:** modify and repolish, do not rebuild. Recruiters for Junior DevOps / Cloud roles first, learning-in-public second.

---

## Problem Statement

Mershy OS already works as an OS-style portfolio, but it still reads as a hybrid Linux/macOS demo rather than the final product: the wallpaper is a generated gradient, the glass is milky rather than clear, the shell does not match the finished desktop/mobile design, and the portfolio lacks the recruiter-first surfaces the owner now wants. The owner has produced the final redesign direction (desktop and mobile mockups, a 3D avatar, and day/night alpine wallpapers) plus a locked checklist plan dated 2026-12-18. The site must move to that direction without losing the behaviors already built and tested, and without publishing placeholder identity, fake counts, dead links, or invented content.

## Solution

Repolish Mershy OS into v5: a clear Liquid Glass desktop floating over an original alpine meadow landscape that is bright by day and dusky by night, with one theme toggle driving both glass and wallpaper. The shell keeps its existing OS behaviors (lock screen, island, pocket folders, terminal, window manager, mobile sheets) but is restyled toward the mockups: typographic menu-bar navigation, a left app-icon column, GitHub/LinkedIn on the desktop and dock behind a confirmation, and a bottom dock that never covers window content.

Recruiters get a fast path: a redesigned lock screen with a big clock, Mershy's identity, "Open to Junior DevOps roles · Bangkok", the motto "Build anyway.", an Unlock action and a Skip-to-projects action; a small glass recruiter widget beside the default-open About Me app; deep links that open a specific app, project, or feed post; and Contact shortcuts above the form.

The apps are brought to the mockups' information architecture: Projects gains filter chips, honest status badges, architecture-diagram covers, and demoexam as the flagship first project; Feeds becomes a single-column infinite scroll with filters, like/share/bookmark, and shareable post links; Experience presents one merged Work / Education / Certifications / Skills document; Contact adds direct Email/GitHub/LinkedIn buttons; Terminal gains a demoexam command and real outputs; the island adds "Currently learning / Latest project".

Mobile is the same product responsively: same wallpaper, same content, same features, one full-screen sheet at a time, bottom dock navigation, large tap targets. The only allowed mobile difference is a static wallpaper instead of animated effects.

Identity is real and centralized: displayed name **Mershy**, email **soymershy101@gmail.com**, GitHub **github.com/Mershyxrvs**, LinkedIn **linkedin.com/in/kaung-khant-thaw-694134339**. The full legal name is not displayed. demoexam ships this round as a flagship **Case study** with an architecture cover and no invented links; its live/GitHub URLs and screenshot are supplied later through the content module.

## User Stories

1. As a recruiter landing on the site, I want to see Mershy's name, role, and Bangkok location within seconds, so that I immediately know who this is and whether the profile is relevant.
2. As a recruiter, I want a redesigned lock screen with a large live clock and date, so that the first impression feels like a polished machine waking up rather than a static page.
3. As a recruiter, I want an Unlock action and a Skip-to-projects action on the lock screen, so that I can reach the work in one click without hunting.
4. As a visitor, I want the lock screen to show "Open to Junior DevOps roles · Bangkok" and the motto "Build anyway.", so that availability and personality are clear before I enter.
5. As a visitor, I want a clear liquid-glass desktop over an alpine day landscape, so that the site feels distinctive and alive rather than like a generic dashboard.
6. As a night-time visitor, I want the same landscape at dusk with stars and a desk-lamp glow when I switch to dark mode, so that the theme change feels like time passing on the same world.
7. As a visitor, I want one theme toggle to switch both glass colors and day/night wallpaper, so that the interface never mixes a day background with night chrome.
8. As a visitor on a phone, I want the same wallpaper and the same content as desktop, just laid out for a small screen, so that nothing is missing on mobile.
9. As a recruiter, I want a small glass recruiter widget showing name, role, location, a one-line pitch, View Projects, Download Résumé, and Contact, so that the essentials are always one click away.
10. As a recruiter, I want the widget to also show what I am currently learning and my latest project, so that I can sense momentum without opening every app.
11. As a visitor, I want the About Me app to open by default after unlock with the widget beside it (never replacing it), so that identity and actions are both visible on arrival.
12. As a visitor, I want a menu bar with Mershy OS branding and typographic shortcuts to About, Projects, Feeds, Experience, and Contact, so that I can jump between sections like a real desktop menu.
13. As a visitor, I want the menu bar to keep its clock/island, theme control, Spotlight search, and Activities overview, so that the redesign adds navigation without removing what already worked.
14. As a visitor, I want the island to surface "Currently learning" and "Latest project" in addition to calendar, weather, and activities, so that the widget reflects my actual work.
15. As a visitor, I want a desktop icon column for About Me, Projects, Feeds, Experience, Contact, and Terminal, so that the desktop remains the primary map of the site.
16. As a visitor, I want GitHub and LinkedIn visible on the desktop and in the dock, so that following my work is one click away.
17. As a visitor, I want a clear confirmation before any external link opens ("Open GitHub? …"), with Cancel and Open link, so that I never get redirected by surprise.
18. As a visitor, I want Cancel in that confirmation to keep me exactly where I was, and Open link to go to Mershy's real profile, so that the choice is honest both ways.
19. As a visitor, I want windows with consistent corner radius, shadows, traffic lights, and running dots, so that the desktop feels like one coherent product rather than mixed components.
20. As a visitor, I want the dock to never overlap window content, so that the Contact Send button and a maximized Projects window are fully usable.
21. As a visitor, I want Projects with All / AWS / DevOps / AI filter chips, so that I can narrow the list by the kind of work.
22. As a recruiter, I want demoexam shown first as the flagship project with a real-looking cover and an honest status badge, so that the strongest recent work leads.
23. As a recruiter, I want every project to carry an honest status (Live / In progress / Case study) rather than a dead "Link unavailable", so that I can trust what I am shown.
24. As a recruiter, I want architecture-diagram covers for projects without screenshots, so that the cards communicate what the system does instead of showing a generic gradient.
25. As a visitor, I want a project detail view with overview, architecture, highlights, tech stack, and a back action, so that I can go deeper without leaving the OS.
26. As a visitor, I want demoexam's detail to describe timed AWS mock exams, shuffled questions, autosave/resume, category breakdown, and an admin question-bank UI, tagged Vanilla JS · Express · PostgreSQL · Docker · GitHub Actions · Caddy, so that the flagship is represented accurately.
27. As a visitor, I want demoexam's missing live/GitHub links handled as an honest case study (no invented URL, no dead link), so that the card is complete even before deployment.
28. As a visitor, I want Feeds as a single-column infinite scroll with All / Activities / Guides / Projects filters, so that I can browse updates naturally on any screen.
29. As a visitor, I want each feed post to show the 3D avatar, a real cover, caption, tags, date, Like, Share, and bookmark, so that posts feel like real updates rather than placeholder tiles.
30. As a visitor, I want Like state to persist locally and be labeled honestly (no fabricated global count), so that the interaction is real within what a static site can do.
31. As a visitor, I want Share to copy a link to that exact post and show a "Link copied" toast, so that I can send someone straight to it.
32. As a visitor, I want loading-more, next-post-peeking, end-of-feed, and empty-filter states, so that the feed never looks broken or stuck.
33. As a visitor, I want a demoexam launch post at the top of Feeds, so that the flagship has a story as well as a card.
34. As a recruiter, I want Experience to merge work, education, certifications, and skills into one scannable document with a Download Résumé action, so that I can evaluate fit in one window.
35. As a recruiter, I want certifications to be honest (in progress vs earned, no fake verify links), so that credentials are credible.
36. As a visitor, I want Contact to show direct Email, GitHub, and LinkedIn buttons above the form, so that reaching out takes one click.
37. As a visitor, I want the contact form to keep working as a backup (with validation and mail-client fallback), so that a message is never silently lost.
38. As a technical visitor, I want a Terminal with the MERSHY ASCII banner, neofetch output, a demoexam command, and updated projects/socials output, so that exploring the OS rewards curiosity.
39. As a visitor sharing a link, I want deep links like `?app=projects&project=demoexam` and `?app=feeds&post=demoexam-launch` to open straight to that view, so that a shared reference lands exactly where intended.
40. As a visitor following an invalid or stale deep link, I want a graceful fallback to the app's default view, so that a bad URL never produces a blank window.
41. As a keyboard user, I want visible focus, trapped focus in dialogs, Escape to close, and sensible focus return, so that the OS metaphor does not lock me out.
42. As a screen-reader user, I want labeled dock/desktop apps, windows, controls, covers, and posts, so that every surface is announced meaningfully.
43. As a visitor with reduced-motion preference, I want parallax/animations removed and only fades kept, so that the experience stays comfortable.
44. As a visitor at 200% zoom, I want no clipped headings or covered buttons, so that the layout survives real accessibility settings.
45. As a visitor on a low-powered device, I want the glass and wallpaper to degrade gracefully without jank, so that the site stays responsive.
46. As the owner, I want every editable value (identity, projects, posts, copy, statuses) in the single content module, so that updating the portfolio never requires touching component code.
47. As the owner, I want the wallpaper, avatar, and résumé to be swappable at fixed asset paths, so that future redesign assets drop in without code changes.
48. As the owner, I want the mockups' known mistakes excluded from the build (invented menu items, wrong dates, wrong demoexam stack tags, split portfolio card, inflated project/year/guide stats, invented certifications), so that the finished site is truthful.

## Implementation Decisions

### Keep vs change
- **Keep** the existing shell architecture: app registry, window manager, power phases (boot → locked → desktop → shutdown/off), mobile sheet reducer, island, Spotlight, Activities overview, terminal seams, content module, and test seams. This round modifies and restyles them.
- The mockups are the visual and information-architecture target; existing behaviors win wherever the mockups do not show them. Nothing already working is removed to match a mock.

### Visual system
- Adopt a clear, refractive **Liquid Glass** look: bright edge highlights, inner glow, subtle iridescent accents, glossy pill buttons and toggles. Replace the milky frost where it obscures the landscape.
- Apply a stronger frost/scrim only behind long body text. Verify text contrast ≥ 4.5:1 over the brightest wallpaper regions in both day and night.
- Carry subtle demoexam neo-brutalist hard-shadow accents on cards and buttons so the portfolio and demoexam feel like one family; do not soften demoexam's own style.
- Define one depth strategy and one corner-radius/shadow scale across menu bar, windows, dock, icons, and popovers. Fix the known overlaps: Contact Send button under the dock, maximized Projects clipped behind the island.
- Icons: Lucide glyphs inside glass tiles (one set, no mixing), plus Simple Icons brand marks only for GitHub and LinkedIn linking to Mershy's profiles. Feeds uses an original photo/feed-style glyph (Instagram-*like* feeling, not Instagram's logo/gradient camera); Contact uses an original paper-plane/speech-bubble; Experience a trophy; Projects code brackets; Terminal a dark prompt; About a person.

### Wallpaper and theme
- Use the supplied day and night alpine landscape images as the **final static wallpaper**: light theme = day, dark theme = night. One toggle drives both.
- **This supersedes plan §3's layered parallax for this round.** No layered parallax, video, or WebGL is built; the wallpaper is static on desktop and mobile. Motion-sensitive and low-power devices simply get the static image.
- Mobile uses a portrait center-crop of the same asset. Same artwork, same day/night pairing.
- Compress both wallpapers to a total budget of roughly 1.5 MB, prefer modern formats, and keep a low-power/static fallback. No wallpaper text.
- Keep the existing persisted theme preference and light default; extend the theme resolution so the wallpaper follows the resolved theme.

### Identity and content
- Display name is **Mershy** everywhere (menu bar, lock screen, About, terminal). The full legal name is **not** displayed.
- Real contact values: email `soymershy101@gmail.com`, GitHub `https://github.com/Mershyxrvs`, LinkedIn `https://www.linkedin.com/in/kaung-khant-thaw-694134339`. Remove the placeholder Twitter/X social since no real handle was supplied.
- The content module remains the single source of truth. No component hard-codes identity, URLs, statuses, counts, or copy.
- Do **not** copy the mockups' known flaws into the build: invented Finder/File/Edit menu items, the wrong date, Next.js/Tailwind tags on demoexam, the split "Portfolio & DevOps Practice Site" card, "6 projects", inflated stats ("12+ projects", "5+ years experience", "20+ guides"), or certifications/education years not in the content source.
- Real counts only, derived from content where a count is shown.

### Projects
- Project order: **demoexam first**, then Serverless URL Shortener, News Aggregator, askmydoc, Portfolio & DevOps Practice Site last. Five total.
- demoexam is the flagship and ships as **Case study** this round: architecture-diagram cover, no invented live/GitHub URL, no dead "Link unavailable" as its final state. Its real URLs and screenshot are supplied later through content fields.
- Filter chips: All / AWS / DevOps / AI. Each project declares its categories in content; the chips filter that declaration.
- Status badges: Live / In progress / Case study, declared per project in content. Projects without a verified live URL are not labeled Live.
- Covers: prefer real screenshots when supplied; otherwise render architecture/topic covers from each project's architecture data, never a generic gradient "Project" placeholder. Feed covers follow the same honesty rule: a composed topic/architecture card or supplied image, never a "Feed" placeholder.
- Keep the existing detail view (overview, highlights, architecture, tech stack) and the existing external-link confirmation for links that exist.

### Feeds
- Single-column infinite scroll inside the window, with All / Activities / Guides / Projects filters and a post-type tag per post.
- Post card: 3D avatar, cover, caption, tags, date, Like, Share, bookmark.
- Likes are per-visitor and localStorage-only. Do **not** display fabricated global counts; label the state honestly. A backend for shared counts is out of scope.
- Share copies the post's deep link and shows a "Link copied" toast. Every post has a stable shareable link.
- Provide loading-more, next-post peek, end-of-feed, and empty-filter states, all keyboard/screen-reader reachable.
- demoexam launch post is first.

### Deep links
- URL query contract: `?app=<app-id>` optionally with `&project=<project-id>` or `&post=<post-id>`.
- On load, a valid deep link opens the target app and focuses the target item. In-app navigation keeps the URL in sync without full reloads.
- Invalid or stale ids fall back to the app's default view; an unknown app falls back to the normal lock-screen entry.
- A deep link is a recruiter fast path and opens the target directly rather than requiring the lock screen; a plain visit still shows the lock screen.
- The router is pure parse/serialize logic plus a thin shell integration, so it is unit-testable in isolation.

### Shell and desktop
- Lock screen: big clock/date, Mershy identity, "Open to Junior DevOps roles · Bangkok", motto "Build anyway.", Unlock, Skip to projects.
- Recruiter widget: small glass card with name/role/location, one-line pitch, View Projects / Download Résumé / Contact, and currently-learning/latest-project lines. About Me opens by default after unlock; the widget sits beside it.
- Menu bar: Mershy OS branding plus typographic app shortcuts, retaining the logo menu, island clock, theme toggle, Spotlight, and Activities controls. On mobile the navigation collapses into the existing mobile structure.
- Desktop: left app-icon column and right GitHub/LinkedIn icons, rendered from the same registry/content. Dock: existing apps plus GitHub/LinkedIn; no new Settings app or functional Trash is built (a decorative bin may remain if already present).

### Apps
- **Projects:** filters, statuses, flagship ordering, architecture covers, detail view.
- **Feeds:** infinite scroll, filters, post interactions, deep links.
- **Experience:** one merged document for Work Experience, Education, Certifications, and Skills, with Download Résumé. Use the content source's real dates and entries; do not copy the mock's years or extra certs.
- **Contact:** direct Email / GitHub / LinkedIn buttons above the form; keep the form, validation, optional endpoint, and mailto fallback. Match the mock's field set (name, email, subject, message) where it adds value without breaking the fallback.
- **Terminal:** add `demoexam`; update `projects` and `socials` output to real data; keep ASCII banner and neofetch.
- **Island:** add currently-learning and latest-project rows; keep calendar, weather, activities.
- **About Me:** identity-first layout per the mock (avatar, name, role, open-to-work, location, bio, skills, currently, links), truthful stats/counts only.

### Mobile
- Mobile is the desktop product responsively: same wallpaper, content, and features; only layout stacks. One full-screen app sheet at a time, bottom dock navigation, large tap targets.
- Every desktop surface gets a mobile layout: lock screen, home/widget/About, Projects, demoexam detail, Feeds, Experience, Contact, Terminal.
- The only allowed mobile difference is the static wallpaper fallback (same image, no animation).
- Verify at real phone widths; the current fixed-size windows/dock behavior on mobile must be checked, not assumed.

### Accessibility and states
- Focus visible on glass; dialog focus trap; Escape closes; aria labels on icon-only controls; alt text on covers and feed images.
- Every interactive element has hover, focus, active, and disabled states. Windows support open, close, minimize, and maximize without dock overlap.
- Reduced motion: no parallax or unlock/window animation beyond fades. At 200% zoom, no clipped headings or covered buttons.
- Contrast and reduced-motion checks are part of the release gate.

## Testing Decisions

- **Good test:** asserts externally visible behavior (a window is open/frontmost, a deep link lands on a project, theme switch selects the night wallpaper, a filter hides non-matching projects, likes persist) through the public UI or a pure unit interface. Never assert internal component structure, class names, or animation internals.
- **Approved seam strategy (confirmed with owner):** use the existing high seams rather than adding new ones. Concretely:
  1. **Shell behavior through the public UI** (existing component-test style): lock/unlock, dock/desktop open, window focus/minimize/maximize, day↔night toggle, mobile sheet parity, external-link confirmation.
  2. **Content contract** (existing content tests): every project/post/social has either a real URL or an explicit honest status; all ids unique; every referenced asset exists; no placeholder identity or dead-link final states.
  3. **Window-manager and theme units in isolation** (existing `src/os` unit tests), extended for day/night wallpaper resolution.
  4. **One new seam:** the deep-link router as pure parse/serialize/fallback logic, plus a thin integration test that a deep link opens the target app/item.
- Modules covered: shell/App, lock screen, menu bar + island, dock/desktop icons, Projects (filters/status/detail), Feeds (scroll/filter/like/share), Experience, Contact (form fallback), Terminal (demoexam/projects/socials), mobile shell, theme/wallpaper resolution, deep-link router, content contract.
- Prior art: the existing v2–v4 test suites in `src/` and `src/os/`.
- Manual/visual verification for glass, wallpaper, dock feel, and device widths; the final QA gate is a desktop + mobile smoke pass plus the 30-second recruiter test.

## Out of Scope

- Rebuilding the shell, window manager, or app registry from scratch.
- Layered parallax wallpaper, video wallpaper, or WebGL (deferred; static day/night chosen this round).
- A backend for feed likes, shared counts, or comments.
- Real Instagram/Meta API integration.
- Any CMS or admin panel for editing content.
- A Settings app or a functional Trash recycle bin.
- User accounts, authentication, or persisted visitor state beyond theme and feed likes.
- Custom wallpaper upload UI (asset swap at a fixed path only).
- Boot/click/UI audio.
- Multi-language/i18n.
- Inventing demoexam links, screenshots, project covers, or résumé content that the owner has not supplied.
- Displaying the full legal name.
- Shipping copyrighted third-party wallpaper or brand artwork; the supplied landscape and avatar are the owner's assets.

## Further Notes

- **Build order** (from the locked plan): (1) identity/content + deep-link routing; (2) wallpaper/theme + glass tokens; (3) desktop shell (lock screen, widget, icons, external-link confirm, About default); (4) apps (Projects/demoexam, Feeds, Experience, Contact, Terminal, Island); (5) mobile parity pass; (6) accessibility/states/performance QA and final recruiter gate.
- **Final QA gate:** 30-second recruiter test (name, role, best project, résumé, contact); fresh visit lock → Unlock → widget + About; Skip to projects lands on Projects with demoexam first; every external link asks confirmation; feed scrolls infinitely with local likes and shareable links; mobile feature list matches desktop; no placeholder identity, covers, or dead links; contrast, reduced motion, and wallpaper budget pass.
- **Owner-supplied later:** demoexam live/GitHub URLs and screenshot; real covers for remaining projects and feed posts; refreshed résumé PDF; final favicon. All drop in through the content module or fixed asset paths.
- **Triage label:** `ready-for-agent`.
- **Issue tracker:** local markdown under `.scratch/os-portfolio-v5/`.
