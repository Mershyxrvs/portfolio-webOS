# Mershy — Portfolio OS

**Junior DevOps / Cloud Engineer · Bangkok** — a portfolio that boots like a real operating system.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-12-0055FF?logo=framer&logoColor=white)
![Tests](https://img.shields.io/badge/tests-593%20passing-brightgreen)

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and apps for About Me, Projects, Experience, Feeds, Contact, and Terminal. The boot log resolves into a **lock screen** (live clock, owner's name/role) over the already-mounted desktop; clicking anywhere or pressing Enter/Space unlocks into it, with About Me open. On phones (below ~768px) it becomes a home-screen-and-full-screen-sheets experience with the identical lock screen. The site opens in the **light** theme on a first visit (a stored explicit choice always wins) and can be toggled from the menu bar. The menu-bar clock is a Dynamic-Island-style pill opening calendar/weather/activities, GitHub/LinkedIn icons sit in the dock behind a confirmation popover, and Cmd/Ctrl+K opens Spotlight search. There is no server, database, or login — the built site is fully static (the island weather widget fetches keyless Open-Meteo data at runtime; see v4 below).

Status: release-ready v5 (v1 tickets 01–08, the v2 motion round v2-01–v2-07, the v3 round v3-01–v3-08, the v4 round v4-01–v4-06, the v5 redesign v5-01–v5-13 including the accessibility/states/performance QA gate, and the v5 parity pass). All six apps are fully wired to the content module, and identity content is the owner's real data (Mershy). Remaining owner swaps are outbound project URLs, the résumé PDF binary, and final cover artwork (see the handoff checklist below). Release QA findings are recorded in [`.scratch/os-portfolio-v5/13-qa-notes.md`](.scratch/os-portfolio-v5/13-qa-notes.md); the v5-parity gate and its manual-only checklist are in [`.scratch/os-portfolio-v5-parity/11-parity-qa-notes.md`](.scratch/os-portfolio-v5-parity/11-parity-qa-notes.md).

## Quick start

```sh
git clone https://github.com/Mershyxrvs/portfolio-webOS.git
cd portfolio-webOS
npm install
npm run dev        # open the printed URL — boot log → lock screen → click to unlock
```

## At a glance

- **Boot → lock → desktop** — Linux-style `[ OK ]` boot log, mac-style lock screen (live clock, click/Enter/Space to unlock), then a Liquid Glass desktop with About Me already open; shutdown/re-lock cycle included
- **Real draggable windows** — jello wobble while dragging, genie minimize to the dock, fade-out close, maximize, Activities overview (button / Super key / hot corner)
- **Island dropdown** — click the menu-bar clock: mini calendar (week → month), **live Bangkok weather** (keyless Open-Meteo), and clickable recent activities
- **Terminal** — works like a mini-shell: `open projects`, `theme dark`, `neofetch` (ASCII **MERSHY** + live session uptime), Tab completion, history; prompt `mershy@bangkok:~$`
- **Pocket-folder desktop** — frosted glass folders with documents peeking out (hover to peek), Instagram-style Feeds icon, person-glyph About icon, trophy certification chips
- **Feeds** — Instagram-style infinite stream with persisted likes (double-tap the image ♥), share/copy-link, skeleton batches
- **Projects & Experience** — clickable project documents (overview, architecture flow, highlights) with View Live/GitHub actions (unavailable links explain themselves); one merged Experience folder (flyqm.com internship timeline, Rangsit ICT, AWS in-progress + OCI certs, résumé PDF download)
- **Mobile** — home-screen grid + full-screen sheets, identical lock screen, static touch dock, terminal usable in-sheet
- **Spotlight** — `Ctrl/Cmd + K` searches apps; dock GitHub/LinkedIn icons ask before leaving via an anchored confirmation popover

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Enter` / `Space` / click | Unlock the lock screen |
| `Ctrl/Cmd + K` | Spotlight search |
| `Super` / `Meta` | Activities overview |
| `Esc` | Close overview, island, popovers, Spotlight |
| `↑` / `↓` + `Tab` | Terminal history / completion |

## What's new in v2

- **Motion system** — windows wobble with velocity-driven "jello" skew/scale while dragged and settle with a springy overshoot on release; open springs from the originating icon (close is a fade-out since v3 — see below), and minimize/restore travel genie-lite toward/away from the dock icon. The dock magnifies continuously with cursor distance and bounces an app's icon on launch. Everything is transform/opacity-only, and `prefers-reduced-motion` or a low-powered device disables every effect with an identical end-state layout.
- **Power sequences** — a Linux-style boot log (`[ OK ]` lines, ≤1.8s on desktop, ~1s on mobile; click or any key skips) and a ~1.4s shutdown log into a black screen with a pulsing power button. Power-on and Restart both run the full cycle (shutdown log → brief black beat → boot log → fresh desktop with About Me only).
- **Activities overview** — GNOME-style window overview opened from the menu-bar **Activities** button, the **Super/Meta** key, or the invisible top-left hot corner. It shows a stylized preview card per open/minimized window; click or Enter restores/focuses it, Esc or a backdrop click closes with no state change. Desktop only.
- **Terminal app** — a simulated in-browser mini-shell (~~`visitor@portfolio:~$`~~ — superseded in v4: the prompt is now `mershy@bangkok:~$` and fresh sessions print an ASCII banner; ↑/↓ history, Tab completion) over the site's own seams; no real code execution or filesystem access. Commands (also listed by `help` inside the terminal):

  | Command | Effect |
  |---|---|
  | `help` | list all commands |
  | `about` | print identity/about lines from the content module |
  | `open <app>` / `close <app>` | really open/close that app's window (invalid names error helpfully); `resume` and `certifications` are aliases for `experience` (v3) |
  | `ls` | list the fake files and app ids |
  | `cat about\|skills\|readme` | print a fake file's content |
  | `projects` | list projects from the content module |
  | `socials` | list social links |
  | `theme [dark\|light]` | report the theme, or flip the real theme |
  | `neofetch` | portfolio readout (~~name, version, theme, counts~~ — superseded in v4: ASCII banner + identity lines with live uptime) |
  | `echo <text>` | print text |
  | `history` | list command history |
  | `clear` | clear the output |
  | `exit` | close the terminal window |
  | `sudo` | try it (easter egg) |

  Kept extras: bare `theme` reports the current theme, `ls` also lists the app ids, and consecutive duplicate commands are stored once in history.

- **Icons** — macOS-style squircle tiles with per-app gradients and white glyphs (Terminal is near-black with a green `>_`); the gradient/glyph map is one entry per app in `src/apps/registry.tsx`. Desktop entries are blue glass folders with a small squircle app badge (v3 refined this: Projects/Experience are folders, the rest are app icons — v4 replaces the folder entries with pocket folders and recreates the About/Feeds glyphs; see below), the menu-bar clock and window titles use the mono font, and there are no emoji glyphs anywhere.
- **Mobile** — the faster boot log, spring sheet transitions, a fully usable terminal sheet (prompt pinned above the soft keyboard), and the squircle home grid with a static dock. No overview, hot corner, Super key, jello, genie travel, magnification, or launch bounce on touch.

## What's new in v3

- **Dock socials + confirmation popover** — GitHub and LinkedIn squircle icons sit in the dock after a divider. Clicking one opens a small anchored glass popover ("Visit GitHub?" + the destination URL from the content module) with **Cancel** focused first; Tab/Shift+Tab cycle inside the popover, Esc or an outside click dismisses, and focus returns to the dock icon. **Visit** opens the profile in a new tab. On mobile the popover stays clamped above the bottom dock inside the viewport. The same component's "Sorry, this link isn't available yet" variant serves dead project links (below). There is no "don't ask again" persistence.
- **Close fade** — closing a window with the traffic-light ✕ or the terminal `close`/`exit` now fades + slightly scales out (~200ms) in place; minimize/restore keep their genie travel toward/away from the dock icon, so the two feel distinct. State-driven unmounts (restart/power) keep the quick fade.
- **Light by default** — a first visit opens in the light theme regardless of the OS dark preference; a stored explicit choice (menu-bar toggle) still wins on return visits.
- **Icon types** — one deeper glassmorphism squircle system everywhere (dock, Spotlight, overview, mobile grid). On the desktop, **Projects** and **Experience** render as glass folders; About Me, **Feeds (camera glyph, not a folder)**, Contact, and Terminal render as squircle app icons directly. Desktop entries lift/glow/scale on hover and squash on press (transform/opacity only, spring settle).
- **Experience folder** — Résumé + Certifications merged into one professional document: sticky header with **Download PDF**, experience timeline, education, certifications grid, and skills. Terminal aliases keep v2 muscle memory working: `open resume`, `open certifications` (and their `close` forms) land on Experience, and `help` says so.
- **Feeds stream** — a single-column Instagram-style stream: profile header, an initial batch of 4 posts, then +4 more as you scroll near the bottom (shimmer skeleton while loading), ending with a "You're all caught up" line. The ♥ button likes/unlikes (count = content base likes ± your like, persisted in localStorage by post id), double-tapping an image fires a heart burst and likes. **Share** uses the native share sheet when available, else copies a `#feeds/<post-id>` link with a "Link copied" toast. Scroll position survives minimize/restore (and mobile sheet close/reopen within the session). Adding posts is content-only: one image + one content entry with base likes.
- **Project detail documents** — clicking a project card anywhere drills into a document inside the Projects window: cover banner, Overview, an Architecture flow (connected step nodes with optional per-step tech chips), Highlights, tech stack, and a sticky footer with **View Live** / **GitHub** buttons (lucide icons, always present). A missing URL shows the unavailable-link popover instead of a dead button. **Back** returns to the card list with list scroll and focus restored to the card; minimize/restore and maximize preserve the open document, including in mobile sheets.

## What's new in v4

- **Real identity (Mershy)** — every surface now presents the owner: Junior DevOps / Cloud Engineer in Bangkok, `soymershy101@gmail.com`, one bio paragraph shared by About and the résumé summary, **grouped skills** (Cloud; IaC & CI/CD; Containers & OS; Monitoring; Languages; Concepts — one source rendered in both About and Experience), and **languages** (Burmese native, English proficient, Japanese N4) in About. Experience shows the Infinity Digital / **flyqm.com** DevOps internship (Jan–Apr 2026, four bullets), Rangsit University ICT education (2026), and two certifications led by gold trophy chips: **AWS Certified Solutions Architect – Associate — In progress** (dashed-ring card + progress pill, deliberately *no* verify link) and **OCI Generative AI Associate 2025** (Earned). The four projects (Serverless URL Shortener, News Aggregator, askmydoc, Portfolio & DevOps Practice Site) carry real overview/highlights/architecture/tech detail, and the nine feed posts are recaptioned to DevOps activities with 2026 dates. Socials are the real GitHub (`github.com/Mershyxrvs`), LinkedIn (`linkedin.com/in/kaung-khant-thaw-694134339`) and email profiles. Still supplied later through content or fixed asset paths: per-project GitHub/live URLs (absent, so detail footers show the "not available yet" popover by design) and a refreshed `resume.pdf`.
- **Lock screen** — after the boot log (complete or skipped; also on Restart/power-on), a full-screen lock overlays the already-mounted desktop behind heavy blur: live thin clock (updates per minute), date, initials avatar, name + role, and a "Click to unlock" pill. Click anywhere, **Enter**, or **Space** unlocks with a slide-up/deblur reveal (~350ms; instant under reduced-motion/low-power). The first unlock after boot/power-on lands focus on the About Me close button; a re-lock unlock returns focus to the pre-lock focused window's close button (else About's if open, else the first open app's dock button). The logo menu gains **Lock**, which re-locks instantly with all window/terminal/sheet state preserved; unlock returns to exactly that state. Boot-skip keys never leak into unlock (phase-scoped), and dock/Spotlight/overview/hot-corner input is inert while locked. Mobile renders the identical full-screen lock with large tap targets.
- **Island dropdown** — the menu-bar clock is now a pill (desktop menu bar and mobile home header). Opening springs a glass panel from the pill origin (transform/opacity only, viewport-clamped; near-full-width sheet on mobile) with three modules, all derived from the content module / real date:
  - **Calendar** — mini week strip (Mon–Sun, today highlighted, tap a day for its full date) expandable to a month grid with prev/next navigation across month/year boundaries.
  - **Weather** — live Bangkok conditions (temperature, condition, hi/lo) from the keyless [Open-Meteo](https://open-meteo.com) current-weather API at fixed Bangkok coordinates (no geolocation prompt, no API key). Fetches on first open with a 4-second abort timeout, shows a skeleton while pending, **caches a success for the session** (later opens don't refetch; a failure is not cached and retries next open), and degrades to a content placeholder (32° partly cloudy, H 34° / L 26°) on error/timeout/offline with no broken layout. If you move, change the coordinates/endpoint in the content module's `weather` config (`src/content/content.ts`) — `src/os/weather.ts` builds the URL from there; no weather constants live in code.
  - **Activities** — the latest three feed posts (newest-first), the experience entry, and all projects from content (the panel scrolls if needed); each row is a launcher: feed rows open Feeds **scrolled to that post**, project rows open Projects **at that card** (detail is not auto-opened), the experience row opens Experience. Launching closes the island.
  - Close on **Esc**, outside click, pill toggle, or activity launch; focus moves into the panel on open and returns to the pill on close. The pill clock itself ticks once per minute (next-minute-boundary scheduling), matching its minute-precision display.
- **Pocket folder icons** — Projects and Experience desktop entries are frosted-blue pocket folders (vector SVG, transparent around the shape on any wallpaper): white documents peek from the back panel and slide up with a slight stagger on hover (fine pointer + motion allowed only; static on touch and under reduced-motion/low-power; press squashes). The front document carries the registry variant — **code lines** (`>_`) for Projects, a **gold trophy seal** for Experience. Dock/Spotlight/overview/mobile tiles stay squircles. About Me's glyph is now a **person silhouette** and Feeds' is the **Instagram camera** (inline SVG on the pink-orange gradient; lucide ships no brand glyph). Zero emoji anywhere.
- **Terminal ASCII** — fresh sessions print block-letter ASCII **MERSHY** (from content copy) followed by neofetch identity lines: `mershy@bangkok`, OS (PortfolioOS web), Host (Bangkok, Thailand), Kernel (liquid-glass), Shell (mershy-sh), DE (Liquid Glass + wobbly motion), **Uptime** (real elapsed session time), Stack (Terraform · AWS · Docker · CI/CD), Role. `neofetch` reprints banner + lines with uptime recomputed from session start; reopening a closed terminal starts a fresh session (banner again), while minimize/restore does not reprint. The prompt is `mershy@bangkok:~$` in window and mobile sheet, and the banner scales to the terminal's width (container-relative sizing, terminal-internal horizontal scroll containment) so it never overflows the page on narrow screens. All v2/v3 commands, history, completion, and the `open resume`/`open certifications` aliases are unchanged.

## What's new in v5

The redesign round (issues v5-01–v5-13). Prior behaviour is kept unless listed; the full delta is in `.scratch/os-portfolio-v5/spec.md`.

- **Alpine day/night wallpaper** — the supplied landscape replaces the generated gradient. One theme toggle drives both the glass palette and the wallpaper (day in light, dusk with stars in dark); mobile center-crops the same asset. No parallax/video/WebGL: the wallpaper is static everywhere, including under reduced motion and on low-power devices.
- **Liquid Glass shell** — clearer refractive glass with one shared radius/shadow scale across menu bar, windows, dock, icons and popovers. The desktop keeps the left app column and the right GitHub/LinkedIn icons, and the dock never covers window content (Contact Send, maximized Projects).
- **Recruiter-first lock screen** — large live clock/date, Mershy identity, "Open to Junior DevOps roles · Bangkok", "Build anyway.", an **Unlock** action and **Skip to projects**. Keyboard: Unlock focused on mount, Escape returns focus to it, Enter/Space on Skip skips instead of merely unlocking.
- **Recruiter widget + About default-open** — a compact glass card with the 3D avatar, name, short role, Bangkok + open-to-work and **View Projects**. It floats top-left under the menu bar (left-aligned with About, clear of the icon column), switches to a compact row on short viewports, and stacks with the About sheet on mobile. It never replaces About.
- **Deep links** — `?app=<id>` with optional `&project=<id>` / `&post=<id>` opens the target directly (a recruiter fast path past the lock screen); stale ids fall back to the app's default view and unknown apps fall back to the normal lock entry. In-app navigation keeps the URL in sync. Pure parse/serialize/fallback logic is unit-tested.
- **Projects v5** — All/AWS/DevOps/AI filter chips, honest **Live / In progress / Case study** badges (never Live without a verified URL), architecture/topic covers composed from each project's own data instead of gradient placeholders, and **demoexam first** as the flagship Case study (no invented links or screenshot).
- **Feeds v5** — single-column infinite scroll with All/Activities/Guides/Projects filters, 3D avatar, composed or supplied covers, tags, date, Like (localStorage-only, no fabricated global count), Share (copies the post's deep link + toast), bookmark, loading-more/peek/end/empty states, and the demoexam launch post first.
- **Experience v5** — one merged Work / Education / Certifications / Skills document with Download Résumé; certifications stay honest (in-progress pill without a verify link; verify only when a credential URL exists).
- **Contact v5** — direct Email/GitHub/LinkedIn shortcuts above the form; GitHub/LinkedIn still ask before leaving. The form keeps validation, the optional endpoint, the 10s timeout and the mailto fallback.
- **Terminal + Island v5** — `demoexam` command, real `projects`/`socials` output, and "Currently learning / Latest project" rows in the island alongside calendar, weather and activities.
- **Mobile parity** — the same registry, content and features in full-screen sheets, a two-row bottom dock, 44px tap targets, one sheet at a time, and a static wallpaper. See `.scratch/os-portfolio-v5/12-mobile-parity-checklist.md`.
- **Release QA (v5-13)** — focus/names/alt-text sweeps, the 30-second recruiter test, fresh-visit flow, 200% zoom presentation proxy, day/night contrast measurement against the real wallpaper pixels, low-power/reduced-transparency fallbacks, and a green suite. Findings fixed vs deferred are in `.scratch/os-portfolio-v5/13-qa-notes.md`.
- **Design parity pass** — windows get per-app default sizes with eight-way resize and in-window scrolling; a stronger glass scrim keeps overlapping windows legible; About becomes the identity card (3D avatar, greeting, bio, real skill chips, Currently block, truthful footer); the widget is the minimal quick view; Projects leads with the flagship card over a two-column grid; Feeds uses the post card with a 16:9 cover, tags, footer actions and a next-post peek; Experience is the two-column document with a Skills footer; Contact is the split profile pane + form with full values; desktop icons are uniform glass squircles and the dock is the larger tray of real apps; home composes About + Projects together. Owner-supplied assets stay honest placeholders. The gate matrix and manual-only checklist are in `.scratch/os-portfolio-v5-parity/11-parity-qa-notes.md`.

## Run / test / build

```sh
npm install
npm run dev      # local dev server (Vite)
npm test         # all automated suites: window manager, content contract, theme,
                 # contact fallback, desktop/mobile/Spotlight/accessibility UI tests,
                 # plus the v2 motion/power/overview/terminal/icons/mobile suites,
                 # the v3 dock-socials/project-detail/feeds/icons suites, the v4
                 # identity/lock/desktop-icons/island/calendar/weather suites, and
                 # the v2/v3/v4 verification gates (tickets v2-07 / v3-08 / v4-06)
                 # and the v5 release gate (ticket v5-13)
npm run build    # production build to dist/ (type-checks first)
npm run preview  # serve the production build locally to smoke-check it
```

Requires Node.js (a current LTS) and npm. No environment variables are needed.

## Deploy

### Docker + VPS (primary)

Multi-stage build (Node builder → slim Nginx runtime, ~75MB image), served on a small VPS behind Nginx with Let's Encrypt TLS. Terraform manages DNS only (Cloudflare); the server itself is bootstrapped with cloud-init.

```sh
docker build -t pf-web:test .                 # local smoke test
docker run --rm -p 8080:8080 pf-web:test      # http://localhost:8080/healthz -> ok
```

Production flow: push to `main` → GitHub Actions runs tests/build, audits production dependencies, validates Terraform, scans and pushes `ghcr.io/mershyxrvs/pf-web:sha-<commit>` to GHCR, then SSH-deploys to the VPS (pull → health check → auto-rollback on failure). Full ordered runbook (Contabo VPS, cloud-init, DNS apply, first boot, TLS): [infra/README.md](infra/README.md).

### Vercel (alternative)

1. Push this repository to GitHub (or GitLab/Bitbucket).
2. In [Vercel](https://vercel.com), **Add New → Project**, import the repo.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output directory `dist` — the defaults are correct; change nothing.
4. Deploy. Every later push to the main branch redeploys automatically.

CLI alternative: run `npm run build`, then `npx vercel --prod` from the repo root and follow the prompts (same defaults).

### Any other static host

Build with `npm run build` and serve the `dist/` folder as static files (e.g. Netlify: build command `npm run build`, publish directory `dist`). This works unchanged on any host that serves the build at a domain root. Note: asset URLs are root-absolute (`/assets/…`), so hosting under a sub-path (such as a GitHub Pages project path) would need a Vite `base` adjustment first — root-domain static hosting needs nothing.

### Production hardening (pre-launch review fixes)

Render-time URL allowlist (`safeHref`: http/https/mailto + root-relative only) at every outbound link, a Content-Security-Policy in the Nginx config (allowlisting only Open-Meteo and Formspree), a root `ErrorBoundary`, escaped data-id selectors, shared focus traps on all modal dialogs, and a 10s abort timeout on the contact-form submit. Regression tests: `src/hardening.test.tsx`.

## Swapping in real content

All visible copy is editable in **one place**: the typed content module `src/content/content.ts`. Edit values there — no component code needs to change. It holds: name, role/title, tagline, location, bio paragraphs, **grouped skills** (single source for About + Experience + terminal), **languages**, tools, social links, email, avatar initials, projects (title, description, tech tags, GitHub/live links — either link is optional — plus detail fields: overview, highlights, and architecture steps with optional per-step tech), certifications (issuer, title, date, optional verify link, `inProgress` → progress pill with no verify action), feed posts (image, caption, date, base likes), the Experience section (summary, experience timeline, education — certifications and skills migrate in alongside), and the optional contact-form endpoint. Every v3 string (popover copy, feed chrome, skeleton/end-of-feed lines, toasts, project-detail and Experience headings, aria-labels) and every v4 string (lock screen, island sections, weather states/placeholders, activity labels, terminal ASCII banner + neofetch lines + prompt) also lives there. The page title and favicon also derive from this file, so updating the name/favicon there is enough. (Bangkok weather coordinates/endpoint likewise live in the content module's `weather` config, noted in the v4 section.)

To add an item (a project, certification, or feed post), add one entry to that list in the content module and drop its image at a path under `public/assets/` (see below). New feed posts are exactly this: one new image plus one content entry.

Run `npm test` after editing — the content-contract suite checks ids are unique, required fields/links/dates are well-formed, and every referenced asset file exists, so a typo fails loudly instead of rendering a broken window.

## Swapping asset files (fixed paths under `public/assets/`)

Replace the placeholder file at the same path and the site updates with zero code changes (the full owner-supplied asset contract is in [docs/owner-assets.md](docs/owner-assets.md)):

| File | What it is |
|---|---|
| `public/assets/avatar.svg` | Flat avatar shown in About Me and the recruiter widget (the lock screen shows initials from the content module, not this file) |
| `public/assets/mershy-3d.jpg` | 3D avatar used by Feeds (header and post bylines) |
| `public/assets/resume.pdf` | Real résumé — the Experience window and widget Download Résumé actions serve this file (placeholder binary today; flagged owner-swap) |
| `public/assets/project-demoexam.svg` | demoexam cover (also the launch post's image). The other projects and feed posts compose covers from their own content data |
| `public/assets/favicon.svg` | Browser tab favicon |
| `public/assets/wallpaper-day.webp` / `wallpaper-night.webp` | Alpine desktop wallpaper, light/day and dark/night (see below) |

Notes:

- Keeping the same filename is the zero-edit swap. If your real asset is a different format (e.g. a `.jpg` photo instead of `avatar.svg`), update that one path value in `src/content/content.ts` (e.g. `avatarPath`) — still no component edits.
- Delete unused placeholders or leave them; unreferenced files in `public/assets/` are simply copied to the build.

### Custom wallpaper

Replace `public/assets/wallpaper-day.webp` and `wallpaper-night.webp` with your own images (same filenames) or point `identity.wallpaperDayPath` / `wallpaperNightPath` in the content module at new files under `public/assets/`. The resolved theme picks one: light = day, dark = night. Both are center-cropped with `background-size: cover`, so the same artwork works on desktop and portrait phones. The content test checks both files exist and stay within the ~1.5 MB combined budget.

## Contact form activation

Out of the box, the contact form uses a **mailto fallback**: a valid submission composes a pre-addressed email to the owner email in the content module (subject/body prefilled, sender name/email included) and opens the visitor's mail app — submissions are never silently submitted nowhere, but delivery depends on the visitor having a mail app configured.

To make the form deliver directly, activate the free [Formspree](https://formspree.io) backend (no server of your own):

1. Create a free Formspree account and a new form; copy its endpoint (looks like `https://formspree.io/f/xxxxxxxx`).
2. Paste that endpoint into `contactFormEndpoint` in `src/content/content.ts` (it ships empty, meaning "use mailto").
3. Redeploy (`npm run build` + your normal deploy, or just push).

Submissions now POST to Formspree (with in-page success/failure feedback; your typed message is preserved on failure) and arrive in the inbox tied to the Formspree account. The endpoint is public by design — that is expected for static-site forms and is not a secret.

## Known limitations

- **Real identity shipped (Mershy, v4)** — name/role/Bangkok/email/bio/skills/languages/experience/education/certifications/projects/feeds are the owner's real data. The GitHub/LinkedIn/email socials are real; what remains supplied-later is per-project GitHub/live URLs (absent → unavailable popovers by design), a refreshed `resume.pdf`, and final cover artwork.
- **Feeds is a mock Instagram-style stream** driven by the content module (batched infinite scroll, persisted likes, share/copy-link) — not a live Instagram connection, and share links (`#feeds/<post-id>`) are copied text only, not routed URLs.
- **Contact form needs Formspree activation** (above); until then it relies on the visitor's mail app via mailto.
- **Visual polish is unverified by automation**: glass/wallpaper appearance, dock magnification feel, window drag/jello feel, genie-travel feel, close-fade pacing, desktop hover lift/glow feel, popover anchoring feel, feeds heart-burst/skeleton feel, boot/shutdown log pacing, overview transition feel, lock-screen reveal feel, island spring/glass feel, pocket-folder depth and hover-peek feel, weather-icon appropriateness, ASCII banner aesthetics at real widths, and the mobile layout on a real phone should be eyeballed by a human on a real browser. Automated tests (jsdom) verify behaviour, accessibility names/focus, theme persistence, and content wiring — not pixels or animation feel.
- **Manual-verification list (real browser/device)**: glass and wallpaper rendering in both themes; drag/jello and genie/restore feel; close fade-out pacing vs. minimize travel; continuous dock magnification + launch bounce feel; desktop entry hover lift/glow/squash and the glass icon depth; social popover anchoring (incl. clamped above the mobile dock) and the unavailable-link variant; feeds double-tap burst, skeleton shimmer pacing, and share-sheet behaviour; project detail + Experience readability inside mobile sheets with sticky footers/headers; boot/shutdown log pacing and skip; overview open/select feel; mobile sheet behaviour with the soft keyboard open (terminal prompt geometry); lock reveal pacing/blur-clear and large tap targets on a phone; island spring origin, glass depth, and near-full-width sheet reachability on a phone; pocket-folder hover peek stagger and depth perception on light/dark wallpapers; live Bangkok weather rendering (success path against the real API, icon appropriateness) and offline placeholder appearance; ASCII banner legibility at desktop-window and phone-sheet widths; and a low-powered device pass (reduced blur/motion with identical layout) — plus reduced-motion at the OS level.
- **Accepted deviations (code-review rulings, kept deliberately)**: on mobile the Dock shows its own Home button in addition to each sheet's Home control (both simply return to the home grid — the dock copy stays reachable with a sheet open, at the cost of the duplication); and the shutdown screen's power-on behaves exactly like a fresh boot — Restart and power-on both reset to the same fresh-boot state (About Me only, centered) rather than restoring the pre-shutdown desktop.
- **Accepted deviations (v3 code-review rulings, kept deliberately)**: the confirmation popover traps Tab/Shift+Tab inside itself — intentional accessibility behaviour, so keyboard focus cannot escape behind the still-open dialog (Esc/outside-click/Cancel dismiss and return focus to the trigger); the Feeds scroll-event pagination fallback (for environments without IntersectionObserver) is kept alongside the sentinel; and Feeds scroll position plus the open Project detail view (including its scroll) intentionally persist across minimize/restore and mobile sheet close/reopen within the session — session behaviour, not a leak.
- **Accepted deviations (v4, kept deliberately)**: the five shipped projects have **no** GitHub/live URLs yet, so their detail footers show the "not available yet" popover by design rather than dead buttons (demoexam ships as a Case study with no invented links). The downloadable `resume.pdf` is still a placeholder binary (the Experience window's in-page content is the owner's real data). The island weather failure placeholder (32° partly cloudy) is fixed content copy, shown only when the live fetch fails/times out. The island calendar's selected-day line (the full date shown under the week strip/month grid) is intentional, not scope creep. On the mobile home grid, folder-kind apps render as squircle glyph tiles like every other app (pocket folders are the desktop-entry presentation; mobile keeps the squircle grid per spec).
- **Window-manager internals are string-keyed by design**: the generic OS layer keys windows by plain string ids, with the closed `AppId` union enforced at the app-facing seams (registry, terminal seams, mobile sheet) rather than inside the manager.
- **v5 QA**: the automated gate covers focus/names/alt text, the fresh-visit and recruiter flows, widget placement at 1280/1024/640/960px, and contrast computed against the real wallpaper pixels. Real-browser 200% zoom clipping, glass/backdrop compositing, animation pacing and device-width feel remain manual-only — the findings fixed vs deferred are in `.scratch/os-portfolio-v5/13-qa-notes.md`.

## Owner handoff checklist

Identity content (Mershy: name, role, Bangkok, email, bio, grouped skills, languages, flyqm experience, Rangsit education, both certifications, four projects with detail, DevOps feeds) shipped in v4 — the items below are the remaining owner swaps (all doable with the steps above — no code edits beyond the content module):

- [x] **GitHub / LinkedIn / email** — real profiles are in `identity.socials` (`src/content/content.ts`); the placeholder Twitter/X entry was removed
- [ ] **Per-project GitHub + live-demo URLs** — set `githubUrl` / `liveUrl` on each project entry (currently absent; detail footers show the unavailable popover until then)
- [ ] Real `resume.pdf` binary at `public/assets/resume.pdf` (in-window Experience content is already real)
- [ ] Avatar photo — replace `public/assets/avatar.svg` (or repoint `avatarPath`); the lock screen uses content initials, so a photo is optional there
- [ ] Certification verify/credential links once issued (AWS when the cert completes — also flip its `inProgress` flag off; OCI credential URL when handy)
- [ ] Feed photos of your own (captions/dates/base likes already DevOps-themed; add posts as one image + one content entry)
- [ ] Favicon (optional) and custom wallpaper image (optional, later)
- [ ] Weather location, if you ever leave Bangkok — edit the coordinates/endpoint in the `weather` config in `src/content/content.ts`
- [ ] Free Formspree signup + endpoint in the content module (optional, enables direct form delivery)
- [ ] Optional: custom domain on your host of choice (VPS flow: point DNS at the server and enable TLS per [infra/README.md](infra/README.md))

The site can launch before any of this — placeholders are flagged above — and each item can be swapped in independently.

## Wishlist (documented, not in v4)

Multi-workspace management · window tiling/snapping · trackpad/gesture navigation · real Instagram API integration for Feeds · CMS-driven editing (no code at all) · Trash/recycle-bin simulation · additional desktop widgets · wallpaper picker UI (instead of file swap) · blog/case-study pages · multi-language/i18n.

## Docs

- [Spec](docs/spec.md) — problem, solution, the 32 user stories, implementation/testing decisions, out-of-scope.
- [v2 spec delta](.scratch/os-portfolio-v2/spec.md) — motion, power sequences, overview, terminal, and icon changes on top of the v1 spec.
- [v3 spec delta](.scratch/os-portfolio-v3/spec.md) — cursor dock physics, social confirmation popovers, close fade + light default, glass icon types, the merged Experience folder, the Feeds stream, project detail documents, and the bounded judgement cleanup.
- [v4 spec delta](.scratch/os-portfolio-v4/spec.md) — real Mershy identity migration, lock screen power phase, island dropdown (calendar/Bangkok weather/activities), pocket folder icons + recreated glyphs, and the terminal ASCII/neofetch identity.
- [v5 spec delta](.scratch/os-portfolio-v5/spec.md) — alpine day/night wallpaper, Liquid Glass shell, recruiter-first lock screen and widget, deep links, Projects/Feeds/Experience/Contact/Terminal/Island updates, mobile parity, and the release QA gate ([QA notes](.scratch/os-portfolio-v5/13-qa-notes.md)).
- [v5 parity spec](.scratch/os-portfolio-v5-parity/spec.md) — design-to-output parity and owner-supplied assets ([QA notes](.scratch/os-portfolio-v5-parity/11-parity-qa-notes.md)).
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.
- [Deployment runbook](infra/README.md) — VPS (Contabo) + Docker/Nginx/TLS, Terraform DNS, GHCR CI/CD, rollback.

## Stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; no backend.

## Project structure

```
src/
  content/     the whole site as data — identity, copy, projects, feeds, weather config
  apps/        the seven app windows (About, Projects, Experience, Feeds, Contact, Terminal)
  components/  desktop shell pieces (dock, menu bar, island, lock screen, glass icons…)
  os/          window manager, power phases (boot/lock/shutdown), theme, motion, calendar, weather
public/assets/ images served as-is (avatar, wallpaper, résumé PDF, project/feed covers)
Dockerfile     multi-stage build: Node builder -> slim Nginx runtime image
docker-compose.yml (+ .tls.yml)  VPS stack: web (Nginx) + certbot profile
nginx/         server blocks (HTTP / redirect / TLS) + security headers
infra/         deployment runbook, cloud-init bootstrap, deploy script, Terraform (DNS)
.github/workflows/  CI: test/build/audit -> GHCR image -> Trivy scan -> VPS deploy
.scratch/      issue tracker: per-round specs + tickets (v1–v4)
docs/          original spec + implementation plan
```

## License & contact

Personal portfolio project — code is published for reference; please contact the owner before reusing it beyond browsing. **Mershy** · Bangkok · [soymershy101@gmail.com](mailto:soymershy101@gmail.com)
