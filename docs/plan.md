# Implementation Plan: OS-Style Portfolio Website

**Companion to:** [spec.md](./spec.md) · **Label:** ready-for-agent
**Source of truth for requirements:** the spec. This plan only sequences the work; if the two disagree, the spec wins.

---

## Seams (proposed — confirm before implementation)

One primary seam, two narrow secondary seams. Ideal is a single seam; the secondaries exist because their behavior is invisible through the primary one.

1. **Primary — window-manager behavior through the public UI.** Clicking desktop icons, dock items, and traffic-light controls, asserting visible outcomes (window open/minimized/maximized/frontmost). Backed by unit tests of the window-manager state transitions (open / close / minimize / restore / maximize / focus / z-order / restore geometry) behind its action interface.
2. **Content contract.** Automated validation of the single content source: unique ids, required fields, well-formed links, referenced asset files exist.
3. **Theme + contact fallback (narrow).** System-default vs. persisted theme resolution; form endpoint configured vs. mailto fallback composition.

Visual qualities (glass, wallpaper, magnification feel, mobile sheets) are verified manually at the smoke gate, not by pixel tests.

---

## Phase 0 — Scaffold

- Vite + React + TypeScript + Tailwind CSS + Framer Motion project skeleton.
- Strict TypeScript; lint/format config; development and production build scripts working.
- Minimal test runner wired (unit + component tests) with one passing smoke test.
- Static-deployable output (Vercel-ready).

**Gate:** `build` succeeds and the empty app shell renders.

## Phase 1 — Content module & placeholders

- Typed content source: identity (name, title, tagline, bio, avatar initials, socials, email), skills/tools, projects, certifications, feed posts, optional form endpoint.
- Self-generated placeholder assets at fixed paths: avatar, project-cover gradients, feed-image cards, a real placeholder résumé PDF, favicon. No external stock imagery.
- Page title and favicon derived from the content source.

**Gate:** content-contract checks pass; swapping a placeholder asset file changes the site with zero code edits.

## Phase 2 — Desktop shell & visual system

- Glass design tokens (translucency, blur/saturation, specular edges, shadows, radii) for light and dark themes.
- Generated mac-style CSS/SVG wallpaper.
- Menu bar: logo menu (About dialog, Restart, Shutdown easter egg), live clock/date, dark-mode toggle (system default, persisted choice).
- Bottom glass dock: magnification on hover, running-app indicator dots.
- Boot splash (< ~1.2s, click-to-skip, once per load, skipped under reduced-motion).

**Gate:** shell renders in both themes; toggle persists across reload; contrast acceptable on glass.

## Phase 3 — Window manager & desktop

- App registry (six apps: About Me, Projects, Feeds, Certifications, Resume, Contact) driving desktop icons, dock, and (later) mobile grid + Spotlight.
- Window-manager state: open/minimized/maximized/z-order/focus with restore geometry; traffic-light controls; drag by title bar; spring open/close animations; bring-to-front on interaction.
- Desktop icon column (top-left), single-click to open, selection highlight.
- About Me opens centered on load; all else closed.

**Gate:** primary-seam tests pass — every open/minimize/restore/maximize/close/focus transition behaves; multiple windows stack correctly.

## Phase 4 — App windows (in dependency order)

1. **About Me** — avatar, name, title, tagline, bio, skills/tools grid, social links.
2. **Projects** — cards: thumbnail, title, description, tech tags, GitHub/live-demo links.
3. **Certifications** — cards: issuer, title, date, verify link.
4. **Resume** — document-style view + working PDF download button.
5. **Feeds** — Instagram-style profile header, post grid, post detail (image, caption, date).
6. **Contact** — social/email shortcuts + validated form (endpoint-configured POST, else mailto fallback).

**Gate:** each window renders entirely from the content module (no hard-coded copy in components); content-contract checks still pass with realistic placeholder data.

## Phase 5 — Mobile shell

- Below ~768px: home-screen icon grid from the same app registry; apps open as full-screen sheets; dock becomes bottom navigation; no drag/resize.
- Verify every app window is fully usable and scrollable as a sheet.

**Gate:** manual pass on a phone-sized viewport — no horizontal overflow, no clipped windows, back/close affordance always reachable.

## Phase 6 — Extras & accessibility

- Cmd/Ctrl+K Spotlight search over apps (and content shortcuts), keyboard navigable (stretch: drops only if it destabilizes earlier phases).
- Accessible names + keyboard focus for traffic lights, dock, icons, windows; visible focus rings.
- `prefers-reduced-motion`: boot splash and spring animations reduced/removed.
- Low-powered-device grace: reduced-transparency fallback if blur janks.

**Gate:** keyboard-only smoke pass (open app → minimize → switch theme → search) completes; reduced-motion verified.

## Phase 7 — Verification & release

- Full primary-seam + content-contract + theme/contact test suites green; production build clean.
- Smoke gate: load → boot splash → About Me open → open each of the six apps → minimize/restore one → maximize/restore one → dark toggle → mobile viewport pass → résumé download works → contact form fallback composes a correct mailto.
- README: run/deploy locally, Vercel deploy steps, how to swap in real content/assets/wallpaper, how to activate Formspree, v2 wishlist.
- Owner handoff checklist: real name/photo/résumé/projects/certs/feed photos/socials/email, optional Formspree signup, optional custom domain.

**Gate (definition of done):** smoke gate passes on desktop and phone viewports in both themes; owner can update any visible content by editing the single content source or swapping an asset file.

---

## Risks & mitigations

| Risk | Mitigation |
|---|---|
| Glass blur janks on low-powered devices | Cap blur areas; reduced-transparency fallback (Phase 6) |
| Drag interactions fight touch scrolling | Separate mobile shell — no dragging on touch (Phase 5) |
| Spotlight scope creep destabilizes core | Marked stretch; droppable without affecting any other phase |
| Placeholder → real content swap breaks layout | Content-contract checks + fixed asset paths (Phase 1) |
| Contrast failures on translucent glass | Verify both themes at Phase 2 gate; solidify surfaces if needed |

## Out of scope reminders (from spec)

Real Instagram API · CMS/admin · blog/routing · accounts · Trash simulation · wallpaper-upload UI · audio · i18n · any backend · Apple's actual wallpaper imagery. All deferred items live in the spec's Further Notes / v2 wishlist.
