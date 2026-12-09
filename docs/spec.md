# Spec: OS-Style Portfolio Website

**Status:** ready-for-agent
**Source:** Grilling session synthesis (Rounds 1–2). No new requirements were introduced during spec writing; open points are listed under Further Notes.

---

## Problem Statement

The portfolio owner wants a personal portfolio website that stands out from conventional scrolling-template portfolios and is fun to explore. A standard résumé-style page would undersell their personality and recent activity, and a static page gives visitors no reason to linger or click through to projects, certifications, and feeds. The owner has no existing site, assets, or codebase — everything is greenfield — and they want even first-time visitors (e.g. recruiters) to understand who they are within seconds of landing, while having a memorable, playful desktop metaphor that invites interaction.

Inspiration references combine two aesthetics: a retro grid-paper desktop with folders and a bottom dock, and a modern flat desktop with macOS-style windows. The owner asked for something inspired by both but more modern and better, in a macOS style — ultimately specifying macOS colors with a glassmorphism / Liquid Glass treatment and a mac-style wallpaper (custom wallpaper to be added later).

## Solution

Build a single-page portfolio that behaves like a miniature macOS-style desktop operating system in the browser:

- A glass desktop with a mac-style generated wallpaper, a translucent menu bar with a live clock, and a bottom glass dock.
- Folder-style desktop icons for **About Me, Projects, Feeds, Certifications, Resume, and Contact**. Single-click opens the corresponding window.
- The **About Me window opens automatically, centered**, on load — so the visitor sees the owner's identity immediately.
- Windows are real: draggable, minimizable to the dock, maximizable, closable, focusable, multiple open at once, with spring animations.
- On mobile widths the desktop metaphor converts to a phone-style home screen: icon grid, full-screen app sheets, dock as bottom navigation — no dragging on touchscreens.
- All content (name, title, projects, certifications, feed posts, socials) is placeholder-driven from a single editable content source, so the owner can later swap in real content and photos without touching code.
- Light and dark glass themes, defaulting to the visitor's system preference, switchable from the menu bar.

## User Stories

1. As a portfolio owner, I want my About Me window to open automatically on load, so that visitors immediately know who I am without hunting for information.
2. As a visitor, I want to click a desktop folder icon once to open its window, so that exploring the site feels like using a familiar computer desktop.
3. As a visitor, I want windows I can drag around the screen, so that the site feels like a real operating system rather than a static mockup.
4. As a visitor, I want to minimize a window to the dock and restore it later, so that I can explore other sections without losing my place.
5. As a visitor, I want to maximize a window to fill the screen and restore it to its previous size, so that I can read dense content comfortably.
6. As a visitor, I want to close windows and reopen them from the desktop or dock, so that I can tidy the workspace.
7. As a visitor, I want multiple windows open at once with the active one clearly in front, so that I can compare a project and the résumé side by side.
8. As a visitor, I want the dock to show which apps are running, so that I always know what is open.
9. As a visitor, I want the dock icons to magnify on hover like macOS, so that the desktop feels alive and polished.
10. As a visitor, I want a brief boot/startup splash that I can skip with a click, so that the OS illusion starts usably without delaying recruiters.
11. As a visitor, I want a live clock and date in the menu bar, so that the top bar reinforces the operating-system illusion.
12. As a visitor, I want an Apple-style logo menu with About, Restart, and Shutdown items, so that I can discover delightful easter eggs (About dialog shows owner/version info; Shutdown shows a fake shutdown screen; Restart replays the boot).
13. As a keyboard user, I want Cmd/Ctrl+K Spotlight search that jumps to any app or content item, so that I can navigate without hunting through icons.
14. As a visitor, I want a dark mode toggled from the menu bar, so that the site is comfortable at night and demonstrates design range; I want it to default to my system setting and remember my choice.
15. As a mobile visitor, I want a home-screen icon grid with full-screen app sheets instead of a draggable desktop, so that the site remains fully usable on a phone.
16. As a recruiter, I want the About Me window to show the owner's name, role, tagline, photo/avatar, short bio, skills/tools, and social links, so that I can evaluate fit in under a minute.
17. As a visitor, I want to browse projects as cards with a thumbnail, title, description, technology tags, and GitHub/live-demo links, so that I can judge the owner's work quickly.
18. As a visitor, I want to browse certifications as cards showing issuer, title, date, and a verify/credential link, so that I can trust the owner's credentials.
19. As a visitor, I want to view the résumé as a document-style window and download it as a PDF, so that I can take it offline or forward it.
20. As a visitor, I want a Feeds window styled like an Instagram profile — header, avatar, post grid — so that I can see the owner's recent activities at a glance.
21. As a visitor, I want to click a feed post to see its full image, caption, and date, so that activities have context beyond a thumbnail.
22. As a visitor, I want a Contact window with social/email shortcuts and a message form (name, email, message with validation), so that reaching out takes seconds.
23. As a visitor, I want the contact form to work even before a form backend is configured, so that submissions are never silently lost (mail-client fallback addressed to the owner).
24. As a portfolio owner, I want all editable content — identity, bio, skills, projects, certifications, feed posts, socials, contact address — defined in one place, so that updating my portfolio requires editing data, not code.
25. As a portfolio owner, I want placeholder content that looks realistic now and can be replaced with my real name, photo, résumé, and project assets later by swapping files at fixed locations, so that I am not blocked on gathering assets before launching.
26. As a portfolio owner, I want to add new feed posts by adding an image and one content entry, so that showing off recent activities stays effortless.
27. As a portfolio owner, I want to replace the generated wallpaper with my own image later through the same fixed-path mechanism, so that the desktop can become truly personal.
28. As a visitor using assistive technology, I want windows, traffic-light controls, dock, and icons to be properly labelled and keyboard-focusable, so that the OS metaphor does not lock anyone out.
29. As a visitor with reduced-motion preference, I want window and boot animations reduced or removed, so that the site is comfortable to use.
30. As a visitor on a low-powered device, I want glass effects and animations to degrade gracefully without jank, so that the site stays responsive.
31. As a visitor sharing or bookmarking the site, I want the page title and favicon to reflect the owner's identity from the content source, so that links and tabs look intentional.
32. As a portfolio owner deploying the site, I want it to be a fully static build deployable to free static hosting (e.g. Vercel) with documented steps, so that going live needs no server or database.

## Implementation Decisions

- **Form factor:** A single-page application that renders a desktop operating-system shell. There is no server-side routing, database, authentication, or backend of any kind.
- **Stack:** Vite + React + TypeScript + Tailwind CSS + Framer Motion (accepted in grilling Round 1). Framer Motion provides the spring window open/close/drag physics that sell the OS illusion.
- **Visual identity (owner's Q8 override):** macOS-style colors with glassmorphism / Liquid Glass treatment — translucent frosted surfaces (blur + saturation), specular edge highlights, soft deep shadows, rounded corners throughout. The previously discussed cream grid-paper / olive palette is superseded. Folder icons shift accordingly from sage-tinted to mac-style blue glass folders.
- **Wallpaper:** A macOS-style abstract gradient wallpaper generated in CSS/SVG (Sonoma/Sequoia-like flowing shapes) — no external image dependency, so the site works offline and loads instantly. The wallpaper is swappable later via the fixed-path asset mechanism.
- **Typography:** System font stack (SF Pro on Apple devices, Inter elsewhere) for UI/body; monospace for menu bar and window titles (e.g. `~/about-me`) to reinforce the OS feel.
- **App registry:** The six sections (About Me, Projects, Feeds, Certifications, Resume, Contact) are entries in a single app registry carrying id, title, icon, and window content. The desktop icons, dock, mobile home screen, and Spotlight search all render from this one registry, so adding a section later touches one place.
- **Window manager state:** A single source of truth tracks, per app: open/closed, minimized, maximized, minimized/maximized restore geometry, and z-order/focus. Actions are open, close, minimize, restore, maximize, unmaximize, and focus/bring-to-front. About Me starts open and centered; all other apps start closed with running indicators only while open.
- **Window chrome:** macOS traffic-light controls (close / minimize / maximize), centered mono title, frosted-glass body, spring scale+fade entrance. Single-click (not double-click) opens apps from desktop/dock — a deliberate web-usability deviation from desktop purism.
- **Desktop shell components:** Boot splash (under ~1.2s, click-to-skip, shown once per page load), translucent menu bar (logo menu with About/Restart/Shutdown easter eggs, live clock/date, theme toggle), desktop icon column, bottom glass dock with hover magnification and running-app indicator dots, and Cmd/Ctrl+K Spotlight search (stretch item: include if it lands cleanly).
- **No audio:** Boot/click sounds are out — autoplay audio is blocked by browsers and universally considered annoying. The OS illusion is purely visual.
- **Responsive behavior:** Below the mobile breakpoint (~768px) the desktop shell is replaced by a phone shell: home-screen icon grid rendered from the same app registry, each app opening as a full-screen sheet, bottom dock acting as navigation. Dragging/resizing never applies to touch.
- **Theming:** Class-based light/dark with hand-tuned glass palettes for both (dark = deep charcoal glass, not pure black). Default follows the visitor's `prefers-color-scheme`; an explicit menu-bar toggle overrides and persists the choice locally.
- **Content module:** One typed content source is the single source of truth for identity, bio, skills/tools, projects, certifications, feed posts, social links, email, and the optional form endpoint. Ships with realistic placeholder content. Page title and favicon derive from it.
- **Asset strategy:** Avatar (initials), project thumbnails (gradient + icon/initials), feed images (gradient/pattern cards), and résumé PDF (generated placeholder PDF so the download button works) are self-generated placeholders. Real assets later replace files at fixed paths with zero code changes. No stock photography of strangers.
- **Feeds:** A mock Instagram-style window (profile header, post grid, post detail view with caption/date) driven entirely by the content module. No Meta/Instagram API integration in v1.
- **Contact:** Form with client-side validation. If a form-service endpoint is configured in the content module, submissions post to it (Formspree free tier planned; activation is a one-line owner config after a free signup). If unconfigured, the form composes a pre-addressed mailto message so submissions are never lost. No custom backend is built.
- **Hosting:** Fully static build, deployable to free static hosting (Vercel recommended). Deploy and form-activation steps documented in the README during implementation.
- **Accessibility:** Traffic-light controls, dock, icons, and windows carry accessible names and are keyboard-focusable; `prefers-reduced-motion` disables/reduces animations including the boot splash; glass translucency must keep text contrast within accepted bounds in both themes.

## Testing Decisions

- **Good-test principle:** Tests assert externally visible behavior (a window is open/frontmost/minimized, a post detail shows its caption, the form falls back to mailto) — never internal component structure, class names, or animation internals.
- **Primary seam (proposed, highest preferred):** The window-manager behavior, exercised through the app's public UI surface — clicking icons/dock/traffic lights and asserting visible outcomes. The window-manager state logic is also unit-testable in isolation behind its action interface (open/close/minimize/maximize/focus transitions, restore geometry), which is the single most valuable seam in the system.
- **Content-contract seam:** Automated checks that the content data is well-formed — unique app/project/post ids, required fields present, links well-formed, referenced asset files exist — so placeholder-to-real swaps fail loudly instead of rendering broken windows.
- **Secondary seams (narrow):** Theme resolution (system default vs. persisted explicit choice) and contact-form fallback behavior (endpoint configured vs. mailto composition).
- **Visual/manual verification:** Glass appearance, wallpaper, dark mode, dock magnification feel, and mobile sheets are verified by manual/device-size checks rather than pixel-diff tests, which would be brittle for this aesthetic. A desktop + mobile smoke pass (load → About open → open each app → minimize/restore → switch theme) is the release gate.
- **Prior art:** None — greenfield project with no existing test suite or conventions. The plan therefore establishes a minimal test setup (component tests for behavior, unit tests for the window manager and content checks) rather than matching existing patterns.
- **Seam confirmation:** Per the spec process, these seams are proposed here for owner confirmation; they match where behavior is observable without coupling tests to implementation details.

## Out of Scope

- Real Instagram/Meta API integration (feeds are a content-driven mock in v1).
- Any CMS or admin panel for editing content without code.
- Blog, portfolio case-study pages, or any server-side routing.
- User accounts, login, or persisted visitor state beyond the theme preference.
- A working Trash/recycle-bin simulation (a decorative bin icon may appear in v2).
- Custom user-supplied wallpaper upload UI (later file swap at a fixed path only).
- Boot/click/UI audio.
- Multi-language/i18n.
- Backend services of any kind, including a custom contact-form server.
- Shipping Apple's actual copyrighted macOS wallpaper imagery (the v1 wallpaper is an original generated approximation in the same style).

## Further Notes

- **Triage label:** `ready-for-agent`.
- **Issue tracker:** Not configured for this project (no repository/issue-tracker setup exists yet). Run `/setup-matt-pocock-skills` to wire one up; until then this file is the canonical spec and `docs/plan.md` is the implementation plan.
- **Glossary/ADRs:** None exist yet; the plan may introduce a short glossary (app registry, window manager, shell) if terms proliferate during implementation.
- **Owner-supplied assets (post-launch swaps):** real name/title/tagline/bio, portrait photo, résumé PDF, project screenshots/links, certification details/links, feed photos, social URLs, email address, custom wallpaper, and (optionally) a Formspree endpoint after signup.
- **V2 wishlist (documented, not dropped):** real Instagram API, CMS-driven editing, Trash simulation, additional desktop widgets, custom wallpaper picker.
- **Known risks:** glass blur performance on low-powered devices (mitigate with reduced-transparency fallbacks); drag interactions conflicting with touch scrolling (mitigated by the separate mobile shell); bundle size from animation libraries (acceptable for a portfolio, monitor at build).
