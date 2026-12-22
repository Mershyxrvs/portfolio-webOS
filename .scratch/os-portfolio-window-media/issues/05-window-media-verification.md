# 05: Window/media verification gate

**What to build:** A closing verification pass over the moved controls, carousels, Trimly consolidation, and Source/Live brightness, with real-browser evidence.

**Blocked by:** 01 (Window controls on the right), 02 (Carousel photo counts and controls everywhere), 03 (Trimly consolidation (delete duplicate shortener)), 04 (Brightness-driven Source/Live actions)

**Status:** ready-for-human

- [x] Full test suite and production build are green.
- [x] Right-side controls verified (order, drag, maximize/restore, keyboard names) at desktop widths.
- [x] Carousels verified with counter/dots/arrows/swipe/keyboard on Feeds, a Projects card, and a detail gallery; single-photo sets show no controls.
- [x] Trimly is the only URL shortener; its photos, stack text, and In-progress status are correct; stale deep links fall back gracefully.
- [x] Source/Live brightness matches URL availability in fixtures, with confirmation before opening.
- [x] Real-browser screenshots (desktop + mobile) recorded in the notes.
- [x] Spec: `.scratch/os-portfolio-window-media/spec.md`.

## Comments

Verification summary (moved here from the former root `05-verification-notes.md`, which is deleted; screenshots stay under `screenshots/`). Method: full automated suite + production build, content-contract inspection, and real-browser passes (Chromium against `vite preview` of the production build) at desktop and mobile widths, plus a review-fix re-verification of the Projects card counter (below).

### Criterion results

1. **Full suite + build green — PASS.** `npm test`: 51 files, 628 tests, all passed (review-fix pass; +10 tests over the pre-fix 618). `npm run build`: green (`tsc -b && vite build`); only the pre-existing >500 kB chunk-size warning.
2. **Window controls right — PASS.** Automated shell/window-frame tests cover right placement in minimize/maximize-restore/close order, centred title, drag and double-click preservation, control press never drags, Restore label swap, and keyboard-focusable accessible names. Real browser: controls strictly increasing in x on the right of the title bar, title centred (0px offset), Enter on the focused Close button closes the window, title-bar drag moved the window, maximize/restore toggled state and label. Visual: `desktop-01-home.jpg`.
3. **Carousels — PASS.** Automated Feeds/Projects/detail suites cover next/previous + counter + dots, swipe, ArrowLeft/ArrowRight with a control focused and (review-fix) with the carousel group itself focused, and no controls on single-photo sets. Real browser: Feeds counter paged by arrow, dot, swipe, and keys; touch arrows visible without hover on mobile; Projects card and Trimly detail counters paged correctly. Visual: `desktop-02`, `desktop-03`, `desktop-04`, `mobile-02`, `mobile-03`. Review-fix counter check: on the desktop Projects featured card the `2 / 6` counter pill was measured fully inside both the card rect and the window rect, rendered complete (not clipped by the card's `overflow-hidden`/`rounded-2xl` corner), and `desktop-03-projects-card-carousel.jpg` was re-captured from a parked-at-card-top view showing it. A legibility ring was added to the counter pill in the same pass.
4. **Trimly consolidation — PASS.** Content contract: project ids are exactly `demoexam, trimly, news-aggregator, askmydoc, portfolio-site`; no Serverless URL Shortener project/post remains (deleted ids confirmed via git history); Trimly stack/copy, photo ownership, and shared slide sets verified. Real browser: "5 projects", no Serverless title; stale deep links for the deleted project/post fall back to the app defaults with no crash (also covered by `deepLink.test.ts`). Visual: `desktop-05`, `mobile-05`.
5. **Source/Live brightness — PASS (automated fixtures; shipped state is dimmed by design).** Fixture suites cover bright + confirm-then-open in a new tab (noopener/noreferrer), dimmed/disabled never-links, badge/button agreement in both directions — including (review-fix) a well-formed liveUrl promoting a declared in-progress project to a Live badge with a bright View live, and a declared Live without a URL demoting to In progress — malformed URLs treated as absent, source-before-live order on cards and detail, and every shipped card showing both dimmed actions. Real browser (shipped content has no project URLs, so dimmed is the correct state): Trimly detail buttons present, disabled, with unavailable accessible names, and an In progress badge. Visual: `desktop-04/05`, `mobile-04/05`.

### Screenshot inventory

All JPG quality 82; desktop at 1440px wide, mobile at 390px. Under `screenshots/`:

| File | Shows |
| --- | --- |
| `desktop-01-home.jpg` | Home, About Me window — controls on the right, title centred |
| `desktop-02-feeds-carousel.jpg` | Feeds post carousel at 2/6 with hover arrows |
| `desktop-03-projects-card-carousel.jpg` | Projects featured card carousel at 2/6, counter pill visible inside the card's top-right corner (re-captured in the review-fix pass) |
| `desktop-04-trimly-detail.jpg` | Trimly detail top: gallery 1/6, dimmed Source/Live footer |
| `desktop-05-trimly-detail-source-live.jpg` | Trimly detail scrolled: title, stack, overview, architecture, dimmed pair |
| `mobile-01-home.jpg` | Mobile home / About sheet |
| `mobile-02-feeds-carousel.jpg` | Mobile Feeds carousel 2/6, touch arrows + dots always visible |
| `mobile-03-projects-card-carousel.jpg` | Mobile Projects card carousel 1/6, 5 projects |
| `mobile-04-trimly-detail.jpg` | Mobile Trimly detail top, dimmed pair |
| `mobile-05-trimly-detail-source-live.jpg` | Mobile Trimly detail scrolled: title, stack, overview, dimmed pair |

### Defects, accepted limits, remaining risk

- **Review-fix defects addressed:** status resolution (`resolveProjectStatus`) now promotes on a well-formed liveUrl and demotes declared-Live-without-URL to In progress (was Case study); Source/Live order is source-then-live everywhere; the carousel group is focusable for arrow-key paging; the card counter's evidence screenshot was re-captured with the counter in frame (it was cropped out of the earlier desktop-03 by scroll framing, not by CSS clipping — rects measured inside card and window) and the pill gained a legibility ring.
- **Accepted / manual-only:** bright (URL-present) Source/Live state is verified by automated fixtures only; shipped content carries no project URLs, so screenshots correctly show dimmed. Re-check visually once the owner adds real URLs. The Trimly slide artwork contains legacy “SERVERLESS URL SHORTENER” lettering inside the owner's photos; renaming the photo set is out of scope in the spec.
- **Remaining risk:** none blocking. The featured Projects card carousel is tall (4:5 at full card width), so its lower content sits below the window fold until scrolled — this is the stated cover-on-top layout, and the counter at the card top is visible without scrolling.
