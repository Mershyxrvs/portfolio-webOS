# 05: Window/media verification gate — verification notes

**Branch:** `wm/05-tmp` based on `integration/os-portfolio-window-media` @ `e7ca462` (integration tip unchanged during this pass; no merge needed).
**Method:** full automated suite + production build, content-contract inspection, and a real-browser pass (Playwright/Chromium against `vite preview` of the production build) at 1920×1080 and 390×844 (touch). No code defects were found, so no fixes were made; this commit contains evidence only.
**Note:** the first browser pass was lost when the machine restarted and wiped `/tmp`; the worktree was recreated from `wm/05-tmp` at the same commit and every check below was re-run fresh.

## Criterion results

### 1. Full suite + build green — PASS
- `npm test`: **51 files, 618 tests, all passed.**
- `npm run build`: green (`tsc -b && vite build`). Only the pre-existing >500 kB chunk-size warning.

### 2. Window controls right (order, drag, restore label, keyboard) — PASS
Automated: `src/App.test.tsx` — "window controls sit on the right in minimize/maximize-restore/close order, title centered, drag and double-click preserved" (DOM/tab order, `ml-auto` right placement, red close hover, control press never drags, maximize→restore label swap in order, double-click toggle); "window controls are keyboard-focusable buttons with accessible names"; close/minimize/maximize/restore behaviour test.
Real browser (About Me window): control x-positions 681 / 703 / 725 (strictly increasing, all right of window midpoint); title centre offset **0px**; focused close button (`Close About Me window`) activated with Enter closed the window; title-bar drag moved the window **dx=200, dy=60**; maximize set `data-maximized=true` and swapped the middle control to its **Restore** label, restore returned it to `false`.
Visual: `desktop-01-home.jpg` (yellow/green/red at far right of the title bar, title centred, left side empty).

### 3. Carousels: counter/dots/arrows/swipe/keyboard on Feeds, Projects card, detail; single-photo clean — PASS
Automated: `FeedsWindow.test.tsx` (next/previous+counter+dots, swipe left/right, ArrowLeft/ArrowRight with a carousel control focused, no controls for single-image post); `ProjectsWindow.test.tsx` (shared carousel as card cover, paging does not open detail, no controls on single-photo card); `projects-v5.test.tsx` (detail gallery paging keeps card cover first, single cover without gallery).
Real browser:
- Feeds (desktop): counter `1 / 6` → Next arrow `2 / 6` → ArrowRight (control focused) `3 / 6` → dot `5 / 6` → swipe-left `6 / 6`. Arrows visible on hover.
- Feeds (mobile, touch): next arrow visible without hover, tap paged `1 / 6` → `2 / 6`.
- Projects card (desktop): `1 / 6` → `2 / 6` via Next; mobile card shows `1 / 6` counter and dots.
- Trimly detail gallery: `1 / 6` counter badge visible.
Visual: `desktop-02-feeds-carousel.jpg` (2/6, arrows), `desktop-03-projects-card-carousel.jpg` (slide 2, arrows), `desktop-04-trimly-detail.jpg` (detail gallery 1/6), `mobile-02-feeds-carousel.jpg` (2/6, arrows + dots always visible on touch), `mobile-03-projects-card-carousel.jpg` (1/6).

### 4. Trimly sole URL shortener; photos+stack correct; In progress; no serverless entry/post; stale links fallback — PASS
Automated: `content.test.ts` — project ids are exactly `demoexam, trimly, news-aggregator, askmydoc, portfolio-site`; no `Serverless URL Shortener` project; Trimly `status: in-progress`, no live/GitHub URL; description/stack exactly React/Vite/Supabase/Docker/Caddy/GitHub Actions/GHCR; QR codes, click analytics, row-level security present; no API Gateway/Lambda/DynamoDB/Terraform/floci/Cognito in Trimly text; architecture steps Client / Data & security / Packaging / Delivery; Trimly thumbnail + 5-slide gallery own the `/assets/feeds/trimly/` set; feed ids include `project-trimly` (no serverless post) and the Trimly post shares the project gallery reference; slide sets shared once between feed post and project. Deleted ids confirmed via git history: `serverless-url-shortener`, `project-serverless-url-shortener`.
Real browser: Projects page shows "5 projects", no "Serverless URL Shortener" title anywhere; stale deep links `?app=projects&project=serverless-url-shortener` and `?app=feeds&post=project-serverless-url-shortener` both fall back to the app default view (project list / feed stream) with the dialog open and no crash (also covered by `deepLink.test.ts` stale-id fallbacks).
Visual: `desktop-05-trimly-detail-source-live.jpg` and `mobile-05-trimly-detail-source-live.jpg` (Trimly title, stack line, overview with QR codes/click analytics/row-level security, architecture steps).

### 5. Source/Live brightness matches URL availability (fixtures), confirmation before open; badge agreement — PASS
Automated: `projects-source-live.test.tsx` (both URLs → bright, confirm-then-open in new tab, View project still drills in; no URLs → both dimmed/disabled with unavailable names, never links, badge never Live; mixed availability ↔ badge agreement both ways; malformed URL treated as absent via `safeHref`; every shipped card shows both actions dimmed); `ProjectsWindow.test.tsx` (confirm-gated opens with noopener/noreferrer, missing-live and missing-github variants); `projects-v5.test.tsx` (never Live without a verified live URL).
Real browser (shipped content has no project URLs, so dimmed is the expected/correct state): Trimly detail Source and Live buttons both present, visible, **disabled**, labelled "View source code unavailable for Trimly URL Shortener" / "View live unavailable for Trimly URL Shortener"; page text contains "In progress" and no Live badge claim for Trimly.
Visual: `desktop-04/05` and `mobile-04/05` (dimmed View Live / View source code pair in the detail footer).

## Screenshot inventory

All JPG quality 82; desktop downscaled to 1440px wide, mobile at 390px. Under `screenshots/`:

| File | Shows |
| --- | --- |
| `desktop-01-home.jpg` | Home, About Me window — controls on the right, title centred |
| `desktop-02-feeds-carousel.jpg` | Feeds post carousel at 2/6 with hover arrows |
| `desktop-03-projects-card-carousel.jpg` | Projects featured card carousel, slide 2, arrows |
| `desktop-04-trimly-detail.jpg` | Trimly detail top: gallery 1/6, dimmed Source/Live footer |
| `desktop-05-trimly-detail-source-live.jpg` | Trimly detail scrolled: title, stack, overview, architecture, dimmed pair |
| `mobile-01-home.jpg` | Mobile home / About sheet |
| `mobile-02-feeds-carousel.jpg` | Mobile Feeds carousel 2/6, touch arrows + dots |
| `mobile-03-projects-card-carousel.jpg` | Mobile Projects card carousel 1/6, 5 projects |
| `mobile-04-trimly-detail.jpg` | Mobile Trimly detail top, dimmed pair |
| `mobile-05-trimly-detail-source-live.jpg` | Mobile Trimly detail scrolled: title, stack, overview, dimmed pair |

## Defects fixed vs accepted

- **Defects fixed:** none — no product defects found in the automated or browser pass; no code was changed.
- **Accepted / manual-only:**
  - Bright (URL-present) Source/Live state and confirm-then-open are verified by the fixture-based automated suites only; shipped content intentionally carries no project URLs, so screenshots correctly show the dimmed state. Buttons light up automatically when the owner adds URLs in content.
  - The Trimly slide artwork itself contains legacy "SERVERLESS URL SHORTENER" lettering inside the owner's photos. Renaming/changing the photo set is explicitly out of scope in the spec; the project/post entries are Trimly-only.
  - In `desktop-03`, the card carousel is taller than the window body so the counter badge sits above the visible frame — the counter was verified in the live DOM (1/6 → 2/6) and is clearly visible in `mobile-03` and `desktop-04`. Framing limitation of the screenshot, not a product defect.
  - "In progress" status for Trimly was verified in live page text and the content contract; the badge renders on the project card rather than in the detail frames captured.

## Remaining risk

- None blocking. Residual: bright-state behaviour rests on automated fixture coverage (no shipped URL exists to click through in a browser yet); re-check visually once the owner adds real Source/Live URLs.
