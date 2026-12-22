# Spec: Window Controls, Photo Carousels, Trimly Consolidation, Source/Live Links

**Status:** ready-for-agent
**Parent specs:** `.scratch/os-portfolio-v5-parity/spec.md`, `.scratch/os-portfolio-lock-parity/spec.md`, `.scratch/os-portfolio-final-fixes/spec.md`. Owner decisions from the 2026-12-21 grilling override conflicting lines.

---

## Problem Statement

Three problems. (1) Window controls sit on the left like macOS traffic lights; the owner wants them on the right side of the title bar. (2) In Feeds and Projects photo sections, visitors cannot tell how many photos a post/project has, and there is no clean, familiar way to page through them. (3) The Projects page lists the URL shortener twice — Trimly (the owner's real CV project) and a duplicate Serverless URL Shortener entry carrying the same photos — and projects have no clear way to reach their source code or live deployment, so recruiters cannot tell at a glance what is actually available to open.

## Solution

- Move window controls to the right side of every title bar in Windows order (minimize, maximize/restore, close), keeping drag, double-click maximize, animations, and accessible names.
- Every multi-photo surface — Feeds post, Projects card cover, and Projects detail — uses one shared carousel with a persistent photo counter (`1 / 6`), dots, prev/next arrows (hover on desktop, always visible on touch), swipe gestures, and arrow-key navigation when focused. Single-photo sets show no counter or controls.
- Delete the duplicate Serverless URL Shortener project and its feed post. Trimly URL Shortener becomes the single URL-shortener project (and feed post), owns the url-shortener photo set, and is never labeled Case study — it is Live only with a verified live URL, otherwise In progress.
- Every project card and detail page shows **View source code** (GitHub icon) and **View live** (live/globe icon) actions. An action whose URL exists is bright and clickable (through the existing external-link confirmation); an action without a URL is dimmed and disabled. Status badges follow the same rule.

## User Stories

1. As a visitor, I want window controls on the right side of the title bar, so that closing and maximizing feel familiar.
2. As a visitor, I want the centered title, dragging, and double-click-to-maximize to keep working after moving the controls, so that the rest of the window behavior is unchanged.
3. As a keyboard user, I want the controls in a logical tab order with accessible names, so that moving them does not break keyboard use.
4. As a visitor in Feeds, I want every multi-photo post to show a `1 / 6` counter, so that I know how many photos there are before interacting.
5. As a visitor in Projects, I want project cards and detail pages to show the same counter for multi-photo projects, so that photo sets are discoverable everywhere.
6. As a touch visitor, I want to swipe and tap arrows to page through photos, so that carousels work without a mouse.
7. As a desktop visitor, I want arrows on hover and dots always visible, so that controls stay clean until needed.
8. As a keyboard user, I want arrow keys to page a focused carousel, so that photos are reachable without a pointer.
9. As a screen-reader user, I want the counter, position, and controls announced, so that carousel state is not visual-only.
10. As a recruiter, I want only one URL shortener project (Trimly), so that the project list has no duplicate.
11. As a recruiter, I want Trimly to own the URL-shortener photos in Projects and Feeds, so that its story is complete in both places.
12. As a recruiter, I want Trimly never labeled Case study, so that its status is honest: Live with a live URL, otherwise In progress.
13. As a recruiter, I want a bright View source code button when a GitHub URL exists, so that I can open the code in one click.
14. As a recruiter, I want a bright View live button when a live URL exists, so that I can open the deployment in one click.
15. As a visitor, I want unavailable Source/Live actions dimmed and disabled rather than dead links, so that brightness honestly signals availability.
16. As a visitor, I want available external links to ask for confirmation first, so that I am never redirected by surprise.
17. As the owner, I want to activate a project's Source or Live button later by adding its URL in content, so that no code change is needed when links become available.
18. As a visitor, I want status badges to agree with button brightness, so that a project is never labeled Live while its Live button is dimmed.

## Implementation Decisions

### Window controls
- Controls move to the right end of the title bar in Windows order: minimize, maximize/restore, close. Close keeps its red hover treatment at the far right.
- Title remains centered; the left side of the title bar is empty (or used only by existing leading elements such as a back action inside content, not the frame).
- Dragging from the title bar and double-click maximize are unchanged; pressing a control never starts a drag.
- Accessible names, focus order, disabled states (e.g. resize/maximize affordances), and the fade-close/minimize travel animations are preserved.
- Mobile sheets are unaffected (they have no desktop title-bar controls).

### Carousels
- One shared carousel component serves Feeds posts, Projects card covers, and Projects detail galleries. Slide order and sources come from the single shared per-project slide arrays.
- Multi-photo sets always show: a `1 / 6` counter badge (top-right), dot indicators (bottom-center, clickable), and prev/next arrows. Arrows appear on hover/focus on pointer devices and are always visible on touch/coarse pointers.
- Navigation: click/tap arrows or dots, swipe left/right on touch, and ArrowLeft/ArrowRight while the carousel (or a control inside it) has focus. Bounds clamp; disabled arrows at the ends.
- Single-photo sets render a plain image with no counter, dots, or arrows.
- Aspect stays the stated portrait 4:5 slide contract in Feeds and Projects detail. On Projects cards the carousel is the card cover; the layout adapts (cover on top, text below) without cropping slide content.
- All labels (counter, previous/next, carousel role, slide position) live in content copy.

### Trimly consolidation
- Delete the Serverless URL Shortener project entry and its feed post. Project count returns to five: demoexam, Trimly, News Aggregator, askmydoc, Mershy OS.
- Trimly owns the url-shortener photo set (the slides currently referenced under the shortener assets) in both Projects (card + detail gallery) and its Feeds post carousel.
- Trimly's description, overview, highlights, architecture, and technologies reflect the owner's CV project (React + Vite + Supabase data layer, QR codes and click analytics, Docker, Caddy HTTPS, GitHub Actions to GHCR). The AWS serverless detail text is removed with the deleted entry.
- Trimly is never Case study: status is Live only when a live URL is present, otherwise In progress. No live/GitHub URL is invented; both start absent and activate later through content.
- The Trimly feed post keeps its caption/tags concept from the captions file but now carries the photo carousel instead of a composed topic cover.
- Deep links to the deleted project/post ids fall back gracefully to their app defaults (existing router fallback).

### Source/Live actions
- Every project card and detail page shows **View source code** (GitHub brand icon) and **View live** (globe/external icon) actions.
- Availability is data-driven from the project's existing optional URL fields:
  - URL present and well-formed → bright, solid, clickable; opens through the existing external-link confirmation, then the destination in a new tab.
  - URL absent → dimmed, disabled, not clickable, with an accessible name conveying unavailability.
- Buttons never render as dead links. Brightness and the status badge use the same resolved status, so Live implies a bright View live.
- No project URLs are invented in this pass; the owner supplies them later through content and the buttons light up automatically.
- Existing View project navigation (opening the detail) is preserved alongside the icon pair.

## Testing Decisions

- **Good test:** asserts externally visible behavior (control order/position, counter text, paging by click/swipe/keyboard, deleted project absence, Trimly ownership, button brightness/disabled state) through the public UI and the content contract; never internal class names except where aspect is the stated contract.
- **Seams (existing only):** shell/window-frame public UI, Feeds/Projects public UI, content contract (unique ids, shared galleries, status honesty vs URLs), deep-link fallback. No new seam.
- **Prior art:** existing window-frame, feeds, projects, content, and lock suites.
- **Manual/visual:** real-browser screenshots of the right-side controls, a Feeds carousel, a Projects card carousel, and a Trimly detail page at desktop and mobile widths.

## Out of Scope

- Inventing or guessing any project's GitHub or live URLs.
- Renaming the underlying photo asset files/directories.
- New carousel features (autoplay, zoom/lightbox, video slides).
- A lightbox or full-screen photo viewer.
- Changing the Trimly photo set's content or the captions beyond moving them to Trimly.
- Mobile sheet window controls.
- Pixel-perfect screenshot matching.

## Further Notes

- **Branch:** stacks on `integration/os-portfolio-final-fixes`.
- **Tracker:** local markdown under `.scratch/os-portfolio-window-media/`.
- **Build order:** window controls, carousels, and Trimly consolidation are independent; Source/Live actions build on the consolidated project list; a final verification gate closes the spec.
