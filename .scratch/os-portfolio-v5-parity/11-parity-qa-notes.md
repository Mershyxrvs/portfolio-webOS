# 11: Parity QA and manual verification gate

**Date:** 2026-12-18
**Branch:** `v5p/11-tmp` (based on `integration/os-portfolio-v5-parity`)
**Verdict:** PASS. Automated gate and production build are green; the real-browser
desktop/mobile pass matches the design pages' information architecture and design
language, with the differences below either fixed or explicitly documented.

## How the gate was run

```sh
npm test -- --run --maxWorkers=4
npm run build
npm run preview -- --port 4173         # production build
# Playwright (chromium from ~/.cache/ms-playwright) drove real-browser captures
```

The real-browser pass used the production build served by `vite preview` at
1920x1080, 1440x900, 1280x720 and mobile 390x844, in light and dark themes, plus a
`prefers-reduced-motion: reduce` context. It captured the lock screen, home, and
each app (About, Projects, Feeds, Experience, Contact, Terminal) via the deep-link
contract, and measured window rectangles. Captures are working evidence in
`/tmp/opencode/parity-shots` (not committed).

## Automated matrix

| Gate checklist item | Seam / covering tests | Result |
| --- | --- | --- |
| Deep links open only the target app; normal entry opens About | `window-geometry-v5-parity.test.tsx`, `os/deepLink.test.ts`, `deep-link.test.tsx` | PASS |
| Window geometry stays in the work area at 1280x720 / 1440x900 / 1920x1080 | `window-geometry-v5-parity.test.tsx`, `os/windowManager.test.ts`, `apps/windowSizes.test.ts` | PASS |
| About/widget use the 3D avatar and content-derived skill chips/facts | `apps/AboutMeWindow.test.tsx`, `home-composition-v5-parity.test.tsx`, `recruiter-widget.test.tsx`, `content.test.ts` | PASS |
| Projects shows one featured card plus the remaining grid; filters still work | `apps/projects-parity-layout.test.tsx`, `apps/projects-v5.test.tsx`, `apps/ProjectsWindow.test.tsx` | PASS |
| Feeds shows the 16:9 post card, footer actions and next-post peek | `apps/FeedsWindow.test.tsx` | PASS (see risk R1) |
| Experience shows all four sections plus Skills; certifications stay honest | `apps/ExperienceWindow.test.tsx` | PASS |
| Contact shows full shortcut values and stacks on mobile | `apps/ContactWindow.test.tsx`, `mobile-parity-v5.test.tsx` | PASS |
| Desktop icons are uniform squircles; dock is exactly registry apps + GitHub/LinkedIn | `desktop-icons.test.tsx`, `icons.test.tsx`, `dock-socials-v3.test.tsx`, `shell-v5.test.tsx` | PASS |
| Owner-asset fallbacks are honest (no dead link, Case study until live, composed cover) | `content.test.ts`, `apps/projects-v5.test.tsx`, `apps/FeedsWindow.test.tsx`, `release-gate-v5.test.tsx` ("honest content gate") | PASS |
| No mockup-only skills, certs, stats, handles, stack tags or fake dock apps | `content.test.ts`, `release-gate-v5.test.tsx` | PASS |
| 200% zoom proxy | `release-gate-v5.test.tsx` ("200% zoom proxy (viewport halved)") + real-browser 720x450 (no horizontal overflow) | PASS |
| Reduced motion | `accessibility.test.tsx` (`prefers-reduced-motion`), `os/motion.test.ts`, `motion.test.tsx` + real-browser reduced-motion capture (layout identical) | PASS |
| Keyboard focus / traps / Escape | `accessibility.test.tsx` (keyboard-only smoke, names, focus) + real-browser Tab walk | PASS |
| Day/night contrast (body text on glass >= 4.5:1) | `glass-legibility-v5-parity.test.ts` | PASS |
| Full suite | 50 files, 593 tests | PASS |
| Production build | `tsc -b && vite build` | PASS (chunk-size warning only) |

## Real-browser findings vs the design pages

Design language and information architecture match on every page. Concrete
differences, with their disposition:

| # | Surface | Difference | Disposition |
| --- | --- | --- | --- |
| B1 | Home, 1280x720 | About's title bar overlapped the recruiter widget by 24px (and by 1px at 1440x900): the work area was too short for the widget reserve plus About's default height, so clamping slid About upward. | **FIXED** in `homeGeometry`: the primary window now shrinks into the band between the widget reserve and the dock; reserve raised 200 -> 212 so the card widget (bottom 237) clears About at 900. Added `os/windowManager.test.ts` case at 1280x720. Verified in-browser: About top 248 (widget bottom 136/237). |
| B2 | Feeds | At 640px window height the next-post peek sat below the fold (first 16:9 post ~725px vs a 550-594px scroll region). | **FIXED for tall work areas**: the Feeds default height is 960px, clamped by the window manager (956px work area at 1920x1080), so the peek clears the fold there. At 1280x720 the work area is 596px, so a 16:9 cover plus the stream header cannot leave room for the peek above the fold; the peek stays one scroll away (see R1). |
| B3 | About | At default size (640x520) the window scrolls (content ~1071px): Skills and the truthful footer are just at/below the fold. The design page shows them in a taller window. | **DOCUMENTED** (R2). The spec's "About compact" size wins; all content is reachable in-window. |
| B4 | Home, <=1440 wide | Below the side-by-side threshold the cascade puts Projects almost entirely behind About (36px offset), and at 720 the widget covers Projects' traffic lights. Projects stays reachable from the dock and its title bar text. | **DOCUMENTED** (R3). The spec requires the cascade and reachability, not non-overlap. |
| B5 | Any clamped window | Window bottoms can sit 2px under the dock's top edge: `DOCK_CLEARANCE` is 88 while the dock's actual footprint is 90 (78 tall + 12 bottom inset). | **DOCUMENTED** (R4). Cosmetic glass overlap of the window border, not of controls; no test asserts dock pixels. |
| B6 | Lock screen | Ours shows an `M` monogram and the blurred, already-mounted desktop behind the overlay; the design page is a clean wallpaper with no monogram. | **INTENTIONAL** per the v5 spec (identity-text-only, no avatar; desktop stays mounted behind the lock in v4). The monogram is initials, not the 3D avatar. |
| B7 | Menu bar | Ours has brand + search/activities/theme/clock only; the design page also shows nav text links, Wi-Fi/battery/fullscreen. | **INTENTIONAL** per the spec (remove duplicated app links; no fake status chrome). |
| B8 | Projects | design shows a "Live" badge and a product screenshot; ours shows "Case study" and the composed architecture cover. | **INTENTIONAL** owner-asset fallback (no invented URLs/screenshots). |
| B9 | Experience | The full two-column document needs in-window scrolling at the 620px default; the design shows everything at once. | **DOCUMENTED** (R2). Two-column layout and the Skills footer are present and reachable. |
| B10 | Contact | No "Replies within 2 days" copy; real long email/LinkedIn values wrap instead of the mockup's short placeholders. | **INTENTIONAL** (response-time copy only if the owner confirms it; real values are the requirement). |
| B11 | About facts | "1.5 years hands-on experience" instead of the mockup's "1+ Years Experience". | **INTENTIONAL** content truth. |
| B12 | Mobile home | Design shows the home grid with an About card; ours opens About as the single active sheet (identity-first). | **INTENTIONAL** v5 decision; Projects is one dock tap away. |

## Manual-only checklist

These cannot be verified in this environment (headless Chromium on Linux, no iOS
device, no soft keyboard). The proxy/eyeball result is recorded, the final call
needs a human on real hardware.

| Item | Proxy / evidence gathered | Still needs a human |
| --- | --- | --- |
| Real browser 200% zoom | 720x450 CSS viewport: no horizontal overflow on home or Contact; mobile sheet layout. | True browser zoom on a desktop browser (chrome scaling, text reflow). |
| Glass perception / contrast by eye | Light and dark captures at three sizes; dark theme glass and text read clearly over both wallpapers. | Subjective glass/refraction feel on a real display. |
| Animation feel | Reduced-motion capture is layout-identical to normal; suite covers timing gates. | Spring/jello/genie pacing by eye. |
| Device DPR | deviceScaleFactor 1 only. | 2x/3x phone and Retina rendering. |
| iOS safe-area | `env(safe-area-inset-*)` is in the CSS; Chromium reports 0. | Notch/home-indicator spacing on an iPhone. |
| Soft keyboard | Not testable headless. | Terminal prompt and form fields with the keyboard open. |

## Flake investigation (motion / dock / boot under parallel load)

- **Reproduced:** `dock-socials-v3.test.tsx > dock launch bounce gating > bounces on
  a real open transition, not on re-clicking the open app` failed in 3 of 6 full-suite
  runs at default parallelism (16 cores), and passed when the file ran alone.
- **Evidence:** the failure is the `waitFor` after closing Projects: the closed
  window is still in the DOM with `opacity: 0; transform: translateY(16px)
  scale(0.94)` while its AnimatePresence exit beat runs. The `waitFor` used the 1s
  default; the exit fade (~200ms) plus CPU contention and the 560ms bounce timer
  can exceed it. The sibling minimize case in the same file already used a 3s timeout.
- **Fix:** aligned that `waitFor` to `{ timeout: 3000 }`. This is test fragility, not
  an app bug - unmounting immediately would break the designed close fade.
- **After the fix:** 3 consecutive full runs green (one at `--maxWorkers=4`, two at
  default parallelism). No separate boot or motion flake reproduced in any run.

## Remaining risks

- **R1 - Feed peek discoverability at short viewports:** with the 960px Feeds default (clamped to the work area) the peek clears the fold at 1920x1080. At 1280x720 the 596px work area cannot fit the stream header plus one 16:9 post plus the peek; making it fit would mean a shorter cover (violates 16:9) or a narrower stream, both design decisions.
- **R2 - First-paint content depth:** About and Experience scroll at their default sizes. The windows are resizable and the body scrolls, so nothing is unreachable, but a recruiter sees the top of each document first.
- **R3 - Short-viewport cascade:** below the side-by-side threshold Projects is mostly behind About; reachable from the dock/title bar, but visually buried.
- **R4 - 2px dock overlap** on clamped windows (constant vs actual dock footprint).
- **R5 - Manual-only items** (true zoom, glass perception, animation feel, DPR, safe-area, soft keyboard) remain unverified on real hardware.
- Owner-supplied assets (demoexam links/screenshot, résumé PDF binary, final covers/favicon) are still placeholders by design; fallbacks are honest.
