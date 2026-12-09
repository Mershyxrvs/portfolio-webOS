# Spec: OS Portfolio v3 — Cursor Motion, Social Popovers, Feeds Stream, Project Details, Experience

**Status:** ready-for-agent
**Parent specs:** v1 (`.scratch/os-portfolio/spec.md`), v2 motion round (`.scratch/os-portfolio-v2/spec.md`). This delta amends v1/v2 only where stated; all other decisions (window manager, content module, app registry, mobile shell, accessibility paths, test seams) remain in force.

## Problem Statement

The v2 demo feels alive, but the owner wants a third polish round aimed at everyday usability and depth: the dock and desktop folders should respond to the cursor more responsively and smoothly; GitHub/LinkedIn should be one click away in the dock but with a confirmation step before leaving the site (and the same pattern for dead project links); closing a window should fade out cleanly; the default theme should be light; icons should get a deeper glassmorphism treatment with folder/app-icon types matching what each entry actually is; Feeds should feel like a real Instagram feed (scrollable stream, like, share, room for many posts) with a feeds-style icon instead of a folder; and Projects should go deeper — clean professional cards opening a project document (overview, architecture, links) — alongside a unified professional Experience folder. The owner also asked for a planned pass over the judgement-call residuals left by the v1/v2 code reviews.

## Solution

- **Cursor motion:** Dock magnification becomes spring-physics driven by motion values (continuous with cursor distance, no per-mousemove re-render — this also retires the Dock's repeated measure/setState judgement call), launch bounce retained; desktop entries get hover lift/glow/scale with spring settle and press squash. Reduced-motion/low-power gating unchanged.
- **Dock socials + confirmation popover:** GitHub and LinkedIn squircle icons join the dock after a divider. Clicking either opens a small anchored glass popover ("Visit GitHub?" + destination, Cancel/Visit); Visit opens the content-module URL in a new tab. The same popover component, in a "Sorry, this link isn't available yet" variant, serves missing project links.
- **Window close fade:** Traffic-light close and terminal `close`/`exit` play a smooth fade-out with slight scale-down (~200ms); minimize/restore keep genie travel; state-driven unmounts keep their quick fade.
- **Light by default:** First visit resolves to light regardless of OS preference; a stored explicit choice still wins; the toggle is unchanged.
- **Icons:** Deeper glassmorphism squircle system (layered gradients, inner highlight, glass depth) as registry data. Desktop entry types match content: Projects and Experience are folders; About Me, Feeds, Contact, Terminal are squircle app icons.
- **Experience folder:** Résumé + Certifications merge into one Experience app — sticky header with Download PDF, experience timeline, education, certifications grid, skills — all migrated from existing content. Terminal `open resume`/`open certifications` become aliases.
- **Feeds stream:** Single-column Instagram-style stream inside the Feeds window: profile header, initial batch of 4 posts, sentinel-driven infinite scroll (+4 with shimmer skeleton, end-of-feed line), double-tap/click image ♥ burst plus ♥ button (count = content base likes ± persisted like, localStorage by post id), share via native sheet with copy-link fallback + toast, scroll preserved across minimize/restore. Feeds desktop entry is a camera/IG-glyph squircle, not a folder.
- **Project detail:** Clicking a card drills into a document view inside the Projects window (Back to list): cover banner, Overview, Architecture flow (connected step nodes from content), Highlights, tech stack, sticky footer with View Live / GitHub buttons (lucide icons) — missing URLs trigger the "not available" popover instead of dead buttons.
- **Judgement cleanup:** Targeted extractions only — App-level overview and terminal-seam/travel-close controllers become hooks, shell aria-labels move into content copy, window-manager internals remain `string`-keyed by design (documented, `AppId` enforced at seams).

## User Stories

1. As a visitor, I want the dock magnification to follow my cursor with smooth spring physics, so that the dock feels responsive and premium rather than steppy.
2. As a visitor on a low-powered device, I want dock and hover motion to stay at a smooth frame rate without re-render churn, so that the desktop never janks.
3. As a visitor hovering desktop entries, I want folders and app icons to lift, glow, and settle with a spring (and squash on press), so that the desktop feels tactile.
4. As a visitor with reduced-motion preference, I want all new cursor motion disabled with identical end-state layout, so that accessibility guarantees from v1/v2 are preserved.
5. As a recruiter, I want GitHub and LinkedIn icons permanently in the dock, so that I can reach the owner's profiles from any state of the desktop.
6. As a visitor, I want clicking a dock social to pop a small confirmation ("Visit GitHub?") anchored to its icon, so that I never leave the site by accident.
7. As a visitor, I want the confirmation's Visit action to open the profile in a new tab and Cancel/Esc/outside-click to dismiss without navigating, so that I stay in control.
8. As a keyboard user, I want the confirmation popover to land focus on Cancel by default, dismiss with Esc, and return focus to the dock icon, so that confirming navigation is never a one-keystroke accident.
9. As a mobile visitor, I want the social confirmation popover clamped above the bottom dock within the viewport, so that it is always readable and tappable.
10. As a visitor, I want closing a window (✕ button or terminal `close`/`exit`) to fade out smoothly with a slight scale-down, so that closing feels deliberate rather than abrupt.
11. As a visitor, I want minimize/restore to keep their genie travel toward the dock, so that close and minimize remain distinguishable by feel.
12. As a first-time visitor, I want the site to open in light theme by default, so that the portfolio presents its cleanest face regardless of my OS setting.
13. As a returning visitor who chose dark, I want my stored theme choice to win over the new light default, so that my preference is never overridden.
14. As a visitor, I want every icon to share one deep glassmorphism language (squircle tiles, layered gradients, inner highlights), so that the desktop looks like one designed system.
15. As a visitor, I want Projects and Experience presented as folders and About/Feeds/Contact/Terminal as app icons on the desktop, so that the desktop layout communicates what each entry is.
16. As a visitor, I want Feeds represented by a camera/Instagram-style icon rather than a folder, so that I recognize it as a social feed at a glance.
17. As a recruiter, I want one Experience folder combining work history, education, certifications, and skills with a résumé download, so that I can evaluate the owner's background in one professional document.
18. As a terminal user, I want `open resume` and `open certifications` to still work as aliases to Experience, so that v2 muscle memory keeps working.
19. As a visitor, I want Feeds to open as a scrolling Instagram-style stream (header, posts with image/caption/date), so that recent activities read like a real feed.
20. As a visitor, I want scrolling near the bottom to load more posts automatically with a skeleton shimmer and a friendly end-of-feed line, so that adding many posts later needs no UI change.
21. As a visitor, I want to like a post with the ♥ button (count updates) and by double-tapping its image (heart burst), so that the feed responds like Instagram.
22. As a returning visitor, I want my likes remembered across visits, so that the feed reflects my interaction history.
23. As a visitor, I want to share a post via the native share sheet where available, with copy-link + confirmation toast as fallback, so that sharing works on every device.
24. As a visitor who minimizes and restores Feeds, I want my scroll position preserved, so that I resume reading where I left off.
25. As a portfolio owner, I want to add feed posts by adding content entries (image, caption, date, base likes), so that the stream grows without code changes.
26. As a visitor, I want project cards to be clean and professional and clickable anywhere, opening a document view with overview, architecture, highlights, and tech stack.
27. As a technical reviewer, I want a project's architecture presented as a connected step-by-step flow, so that I can understand the system's shape in seconds.
28. As a visitor, I want View Live and GitHub actions (with recognizable icons) in the project document footer, opening the live site and repository in new tabs.
29. As a visitor, I want a missing live/GitHub link to explain itself with a "sorry, not available" popover instead of a dead button or silent failure.
30. As a visitor, I want a Back action returning from a project document to the card list with scroll/state intact, so that browsing multiple projects is frictionless.
31. As a mobile visitor, I want project documents and the Experience folder fully readable in sheets with sticky action buttons reachable, so that professional content is never mobile-second-class.
32. As a keyboard/assistive-technology user, I want every new surface (social popover, feeds stream, like/share, project detail, experience) reachable and named, so that v3's additions meet the v1/v2 accessibility bar.
33. As the portfolio owner, I want the remaining review judgement calls resolved in a planned, bounded cleanup (dock measurement perf, App controller extraction, aria-copy centralization), so that the codebase carries no known deferred debt into launch.

## Implementation Decisions

- **Theme resolution:** stored explicit choice first, otherwise light — the OS dark preference no longer decides the first visit. Toggle and persistence semantics unchanged.
- **Close paths:** traffic-light close and terminal close/exit use a dedicated fade-out exit (~200ms opacity + slight scale); minimize/restore keep the v1/v2 genie travel; state-driven unmounts (restart/power) keep the quick fade. The terminal travel-close seam re-points to the fade exit instead of dock travel.
- **Dock motion:** magnification and press feedback are driven by motion values with rAF/spring smoothing — no React state updates on pointermove. Launch bounce fires only on a real open transition (closed/minimized → open), never on re-clicking an open app.
- **Desktop hover:** entry hover/press motion (lift, glow, scale, squash) is transform/opacity-only and gated by the existing motion-disabled paths (reduced motion or low power).
- **Social confirmation popover:** one shared anchored-popover component with two variants — confirm-visit (Cancel/Visit) and unavailable ("Sorry, this link isn't available yet", single dismiss action). Anchored above the trigger with spring scale-in from the trigger origin; Cancel-first focus; Esc/outside dismissal returns focus to the trigger; viewport-clamped on mobile. URLs always come from the content module's social entries; no "don't ask again" persistence in v3.
- **App entry types:** the registry gains a per-app desktop presentation kind (folder vs app icon). Projects and Experience render as glass folders; About Me, Feeds, Contact, Terminal render as squircle app icons. Dock/Spotlight/overview/mobile grid keep squircle tiles for every app.
- **Icons:** one squircle system (shared corner radius, layered gradient, sheen highlight, ring/shadow) with the per-app gradient/glyph map as registry data; Terminal keeps its black/green identity. No emoji glyphs.
- **Experience merge:** Résumé and Certifications registry entries are replaced by a single Experience entry whose window renders, in one scrolling document: sticky header with Download PDF (PDF asset unchanged), experience timeline (role, organization, period, highlights), education, certifications grid, skills (single-sourced from profile skills as in v2). Content data migrates additively (résumé + certifications shapes preserved under the Experience umbrella). Terminal `open`/`close` name resolution accepts `resume` and `certifications` as aliases for `experience`; Spotlight/overview/dock render Experience only.
- **Feeds stream:** the window becomes a single-column stream (profile header retained, grid/detail view retired). Pagination is client-side over the content post list: initial batch 4, sentinel loads +4 with skeleton cards, terminal end-of-feed line when exhausted; array order is display order. Like state is a persisted set of post ids (localStorage, versioned key) combined with per-post base like counts from content; double-click/tap on the image likes with a heart-burst animation when not already liked. Share uses the platform share API when present, else copies a `#feeds/<post-id>` link and shows a toast. Scroll position survives minimize/restore via the existing mounted-window lifetime (and is not required to survive close/reopen).
- **Project detail:** cards are whole-card click targets (external buttons move to the detail footer). Detail is a drill-in view inside the Projects window with Back navigation and preserved list scroll. Content gains per-project detail fields: overview text, highlights list, architecture steps (title, description, optional tech per step). Architecture renders as a connected vertical node flow. Footer actions: View Live and GitHub buttons with lucide glyphs; missing URLs render the button but trigger the unavailable popover on click (never a dead no-op, never omitted silently in detail view). Empty detail sections are omitted gracefully.
- **Judgement cleanup (bounded):** Dock center-measurement consolidated to one shared helper feeding motion values; App-level overview control and terminal-seam/travel-close wiring extracted into hooks (App remains the composition layer); shell aria-labels move into content copy; window-manager `string` keying is retained deliberately as the generic OS layer with `AppId` enforced at app-facing seams (documented acceptance, not a fix target); the mobile Dock Home duplication remains an accepted, documented deviation.
- **Copy discipline (unchanged):** every new visible string — popovers, feed chrome, skeleton/end-of-feed lines, toasts, project-detail labels, Experience headings, aria-labels — lives in the single content module.

## Testing Decisions

- **Good-test principle (unchanged):** assert externally visible behavior only — never class names, positioning classes, or test-only attributes (the v2 re-review enforced this; v3 tests must not regress it).
- **Primary seam (unchanged, highest):** public-UI behavior through the window manager — open/close/minimize/maximize/focus, theme flips, terminal dispatches — exercised via the existing Testing Library suites patterns.
- **Secondary seams (unchanged):** content contract (now extended: experience migration integrity, feed post fields incl. base likes + unique ids/dates/assets, project detail fields + architecture step shapes, alias resolution), theme resolution (stored wins / default light), contact fallback.
- **New behavior coverage:** dock motion-value magnification (transform responds to cursor distance without re-render assertions on internals — assert scale behavior + disabled paths), social popover confirm/cancel/Esc/focus-return and Visit URL correctness, unavailable-link popover variant, close fade end-state (window gone, focus restored, minimized state untouched), feed pagination batches + end line, like toggle/persistence/double-tap burst hook, share fallback copy+toast (native share mocked at the seam), project card → detail navigation + Back, architecture flow rendering from data, Experience alias resolution (`open resume` lands on Experience), reduced-motion/low-power disabling of every new effect.
- **Prior art:** v1/v2 suites (window-manager transitions, content contract, power sequences, motion, terminal shell/UI, mobile shell, accessibility keyboard pass) — v3 extends these patterns; superseded assertions (grid feeds, separate résumé/certifications apps, system-default theme, genie-on-close) are updated explicitly and called out.
- **Manual-only (unchanged policy):** animation feel (jello/genie/fade pacing, hover glow), glass rendering, soft-keyboard geometry in the terminal sheet, real-device low-power behavior.

## Out of Scope

- Real URL routing or shareable deep links (project detail and feed anchors are in-app state + copied text only).
- Post comments, multi-image carousel posts, feed publishing/upload UI.
- Project screenshot galleries beyond the existing cover asset; architecture diagram images.
- Spotlight deep-linking into a specific project detail (Spotlight opens the Projects app).
- "Don't ask again" persistence for the social confirmation popover.
- Multi-workspace management, window tiling/snapping, gestures (v3 wishlist from v2, still deferred).
- Any backend, CMS, accounts, or audio.

## Further Notes

- **Status:** ready-for-agent (local tracker label vocabulary per `docs/agents/triage-labels.md`).
- **Test seams:** reused unchanged from v1/v2 (window-manager public-UI behavior as the single primary seam; content contract and theme/contact fallbacks as narrow secondaries) — no new seams requested by v3.
- **Glossary/ADRs:** none exist; spec vocabulary (app registry, window manager, shell, content module) continues.
- **Owner swaps unaffected:** merged Experience reuses the existing résumé PDF asset and cert data; project detail fields ship with placeholder copy in the content module; social URLs remain the existing placeholder GitHub/LinkedIn entries until the owner swaps them.
