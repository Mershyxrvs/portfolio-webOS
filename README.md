# OS-Style Portfolio Website

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and apps for About Me, Projects, Experience, Feeds, Contact, and Terminal. About Me opens automatically on load; on phones (below ~768px) it becomes a home-screen-and-full-screen-sheets experience. The site opens in the **light** theme on a first visit (a stored explicit choice always wins) and can be toggled from the menu bar. GitHub/LinkedIn icons sit in the dock behind a confirmation popover, and Cmd/Ctrl+K opens Spotlight search. There is no server, database, or login — the built site is fully static.

Status: release-ready v3 (v1 tickets 01–08, the v2 motion round v2-01–v2-07, and the v3 round v3-01–v3-08). All six apps are fully wired to the content module; content ships as realistic placeholders ready to be swapped for the owner's real details (see the handoff checklist below).

## What's new in v2

- **Motion system** — windows wobble with velocity-driven "jello" skew/scale while dragged and settle with a springy overshoot on release; open springs from the originating icon (close is a fade-out since v3 — see below), and minimize/restore travel genie-lite toward/away from the dock icon. The dock magnifies continuously with cursor distance and bounces an app's icon on launch. Everything is transform/opacity-only, and `prefers-reduced-motion` or a low-powered device disables every effect with an identical end-state layout.
- **Power sequences** — a Linux-style boot log (`[ OK ]` lines, ≤1.8s on desktop, ~1s on mobile; click or any key skips) and a ~1.4s shutdown log into a black screen with a pulsing power button. Power-on and Restart both run the full cycle (shutdown log → brief black beat → boot log → fresh desktop with About Me only).
- **Activities overview** — GNOME-style window overview opened from the menu-bar **Activities** button, the **Super/Meta** key, or the invisible top-left hot corner. It shows a stylized preview card per open/minimized window; click or Enter restores/focuses it, Esc or a backdrop click closes with no state change. Desktop only.
- **Terminal app** — a simulated in-browser mini-shell (`visitor@portfolio:~$`, ↑/↓ history, Tab completion) over the site's own seams; no real code execution or filesystem access. Commands (also listed by `help` inside the terminal):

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
  | `neofetch` | portfolio readout (name, version, theme, counts) |
  | `echo <text>` | print text |
  | `history` | list command history |
  | `clear` | clear the output |
  | `exit` | close the terminal window |
  | `sudo` | try it (easter egg) |

  Kept extras: bare `theme` reports the current theme, `ls` also lists the app ids, and consecutive duplicate commands are stored once in history.

- **Icons** — macOS-style squircle tiles with per-app gradients and white glyphs (Terminal is near-black with a green `>_`); the gradient/glyph map is one entry per app in `src/apps/registry.tsx`. Desktop entries are blue glass folders with a small squircle app badge (v3 refined this: Projects/Experience are folders, the rest are app icons — see below), the menu-bar clock and window titles use the mono font, and there are no emoji glyphs anywhere.
- **Mobile** — the faster boot log, spring sheet transitions, a fully usable terminal sheet (prompt pinned above the soft keyboard), and the squircle home grid with a static dock. No overview, hot corner, Super key, jello, genie travel, magnification, or launch bounce on touch.

## What's new in v3

- **Dock socials + confirmation popover** — GitHub and LinkedIn squircle icons sit in the dock after a divider. Clicking one opens a small anchored glass popover ("Visit GitHub?" + the destination URL from the content module) with **Cancel** focused first; Tab/Shift+Tab cycle inside the popover, Esc or an outside click dismisses, and focus returns to the dock icon. **Visit** opens the profile in a new tab. On mobile the popover stays clamped above the bottom dock inside the viewport. The same component's "Sorry, this link isn't available yet" variant serves dead project links (below). There is no "don't ask again" persistence.
- **Close fade** — closing a window with the traffic-light ✕ or the terminal `close`/`exit` now fades + slightly scales out (~200ms) in place; minimize/restore keep their genie travel toward/away from the dock icon, so the two feel distinct. State-driven unmounts (restart/power) keep the quick fade.
- **Light by default** — a first visit opens in the light theme regardless of the OS dark preference; a stored explicit choice (menu-bar toggle) still wins on return visits.
- **Icon types** — one deeper glassmorphism squircle system everywhere (dock, Spotlight, overview, mobile grid). On the desktop, **Projects** and **Experience** render as glass folders; About Me, **Feeds (camera glyph, not a folder)**, Contact, and Terminal render as squircle app icons directly. Desktop entries lift/glow/scale on hover and squash on press (transform/opacity only, spring settle).
- **Experience folder** — Résumé + Certifications merged into one professional document: sticky header with **Download PDF**, experience timeline, education, certifications grid, and skills. Terminal aliases keep v2 muscle memory working: `open resume`, `open certifications` (and their `close` forms) land on Experience, and `help` says so.
- **Feeds stream** — a single-column Instagram-style stream: profile header, an initial batch of 4 posts, then +4 more as you scroll near the bottom (shimmer skeleton while loading), ending with a "You're all caught up" line. The ♥ button likes/unlikes (count = content base likes ± your like, persisted in localStorage by post id), double-tapping an image fires a heart burst and likes. **Share** uses the native share sheet when available, else copies a `#feeds/<post-id>` link with a "Link copied" toast. Scroll position survives minimize/restore (and mobile sheet close/reopen within the session). Adding posts is content-only: one image + one content entry with base likes.
- **Project detail documents** — clicking a project card anywhere drills into a document inside the Projects window: cover banner, Overview, an Architecture flow (connected step nodes with optional per-step tech chips), Highlights, tech stack, and a sticky footer with **View Live** / **GitHub** buttons (lucide icons, always present). A missing URL shows the unavailable-link popover instead of a dead button. **Back** returns to the card list with list scroll and focus restored to the card; minimize/restore and maximize preserve the open document, including in mobile sheets.

## Run / test / build

```sh
npm install
npm run dev      # local dev server (Vite)
npm test         # all automated suites: window manager, content contract, theme,
                 # contact fallback, desktop/mobile/Spotlight/accessibility UI tests,
                 # plus the v2 motion/power/overview/terminal/icons/mobile suites,
                 # the v3 dock-socials/project-detail/feeds/icons suites, and the
                 # v2/v3 verification gates (tickets v2-07 / v3-08)
npm run build    # production build to dist/ (type-checks first)
npm run preview  # serve the production build locally to smoke-check it
```

Requires Node.js (a current LTS) and npm. No environment variables are needed.

## Deploy (static hosting)

### Vercel (primary)

1. Push this repository to GitHub (or GitLab/Bitbucket).
2. In [Vercel](https://vercel.com), **Add New → Project**, import the repo.
3. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output directory `dist` — the defaults are correct; change nothing.
4. Deploy. Every later push to the main branch redeploys automatically.

CLI alternative: run `npm run build`, then `npx vercel --prod` from the repo root and follow the prompts (same defaults).

### Any other static host

Build with `npm run build` and serve the `dist/` folder as static files (e.g. Netlify: build command `npm run build`, publish directory `dist`). This works unchanged on any host that serves the build at a domain root. Note: asset URLs are root-absolute (`/assets/…`), so hosting under a sub-path (such as a GitHub Pages project path) would need a Vite `base` adjustment first — root-domain static hosting needs nothing.

## Swapping in real content

All visible copy is editable in **one place**: the typed content module `src/content/content.ts`. Edit values there — no component code needs to change. It holds: name, role/title, tagline, bio paragraphs, skills, tools, social links, email, projects (title, description, tech tags, GitHub/live links — either link is optional — plus detail fields: overview, highlights, and architecture steps with optional per-step tech), certifications (issuer, title, date, optional verify link), feed posts (image, caption, date, base likes), the Experience section (summary, experience timeline, education — certifications and skills migrate in alongside), and the optional contact-form endpoint. Every new v3 string (popover copy, feed chrome, skeleton/end-of-feed lines, toasts, project-detail and Experience headings, aria-labels) also lives there. The page title and favicon also derive from this file, so updating the name/favicon there is enough.

To add an item (a project, certification, or feed post), add one entry to that list in the content module and drop its image at a path under `public/assets/` (see below). New feed posts are exactly this: one new image plus one content entry.

Run `npm test` after editing — the content-contract suite checks ids are unique, required fields/links/dates are well-formed, and every referenced asset file exists, so a typo fails loudly instead of rendering a broken window.

## Swapping asset files (fixed paths under `public/assets/`)

Replace the placeholder file at the same path and the site updates with zero code changes:

| File | What it is |
|---|---|
| `public/assets/avatar.svg` | Portrait/avatar shown in About Me and Feeds |
| `public/assets/resume.pdf` | Real résumé — the Experience window's Download PDF button serves this file |
| `public/assets/project-1.svg` … `project-4.svg` | Project cover thumbnails (add `project-5.svg`, … for new projects) |
| `public/assets/feed-1.svg` … `feed-9.svg` | Feed post images (add `feed-10.svg`, … for new posts — the stream paginates automatically) |
| `public/assets/favicon.svg` | Browser tab favicon |
| `public/assets/wallpaper.svg` | Desktop wallpaper (see below) |

Notes:

- Keeping the same filename is the zero-edit swap. If your real asset is a different format (e.g. a `.jpg` photo instead of `avatar.svg`), update that one path value in `src/content/content.ts` (e.g. `avatarPath`) — still no component edits.
- Delete unused placeholders or leave them; unreferenced files in `public/assets/` are simply copied to the build.

### Custom wallpaper

Replace `public/assets/wallpaper.svg` with your own image (same filename) or point `wallpaperPath` in the content module at a new file under `public/assets/`. A CSS gradient sits underneath as a fallback, so the desktop still looks intentional while the image loads or if a path is ever wrong.

## Contact form activation

Out of the box, the contact form uses a **mailto fallback**: a valid submission composes a pre-addressed email to the owner email in the content module (subject/body prefilled, sender name/email included) and opens the visitor's mail app — submissions are never silently submitted nowhere, but delivery depends on the visitor having a mail app configured.

To make the form deliver directly, activate the free [Formspree](https://formspree.io) backend (no server of your own):

1. Create a free Formspree account and a new form; copy its endpoint (looks like `https://formspree.io/f/xxxxxxxx`).
2. Paste that endpoint into `contactFormEndpoint` in `src/content/content.ts` (it ships empty, meaning "use mailto").
3. Redeploy (`npm run build` + your normal deploy, or just push).

Submissions now POST to Formspree (with in-page success/failure feedback; your typed message is preserved on failure) and arrive in the inbox tied to the Formspree account. The endpoint is public by design — that is expected for static-site forms and is not a secret.

## Known limitations

- **Placeholder identity/content** until the owner swap above is done (name "Alex Morgan", example links, generated images/PDF).
- **Feeds is a mock Instagram-style stream** driven by the content module (batched infinite scroll, persisted likes, share/copy-link) — not a live Instagram connection, and share links (`#feeds/<post-id>`) are copied text only, not routed URLs.
- **Contact form needs Formspree activation** (above); until then it relies on the visitor's mail app via mailto.
- **Visual polish is unverified by automation**: glass/wallpaper appearance, dock magnification feel, window drag/jello feel, genie-travel feel, close-fade pacing, desktop hover lift/glow feel, popover anchoring feel, feeds heart-burst/skeleton feel, boot/shutdown log pacing, overview transition feel, and the mobile layout on a real phone should be eyeballed by a human on a real browser. Automated tests (jsdom) verify behaviour, accessibility names/focus, theme persistence, and content wiring — not pixels or animation feel.
- **Manual-verification list (real browser/device)**: glass and wallpaper rendering in both themes; drag/jello and genie/restore feel; close fade-out pacing vs. minimize travel; continuous dock magnification + launch bounce feel; desktop entry hover lift/glow/squash and the glass icon depth; social popover anchoring (incl. clamped above the mobile dock) and the unavailable-link variant; feeds double-tap burst, skeleton shimmer pacing, and share-sheet behaviour; project detail + Experience readability inside mobile sheets with sticky footers/headers; boot/shutdown log pacing and skip; overview open/select feel; mobile sheet behaviour with the soft keyboard open (terminal prompt geometry); and a low-powered device pass (reduced blur/motion with identical layout) — plus reduced-motion at the OS level.
- **Accepted deviations (code-review rulings, kept deliberately)**: on mobile the Dock shows its own Home button in addition to each sheet's Home control (both simply return to the home grid — the dock copy stays reachable with a sheet open, at the cost of the duplication); and the shutdown screen's power-on behaves exactly like a fresh boot — Restart and power-on both reset to the same fresh-boot state (About Me only, centered) rather than restoring the pre-shutdown desktop.
- **Accepted deviations (v3 code-review rulings, kept deliberately)**: the confirmation popover traps Tab/Shift+Tab inside itself — intentional accessibility behaviour, so keyboard focus cannot escape behind the still-open dialog (Esc/outside-click/Cancel dismiss and return focus to the trigger); the Feeds scroll-event pagination fallback (for environments without IntersectionObserver) is kept alongside the sentinel; and Feeds scroll position plus the open Project detail view (including its scroll) intentionally persist across minimize/restore and mobile sheet close/reopen within the session — session behaviour, not a leak.
- **Window-manager internals are string-keyed by design**: the generic OS layer keys windows by plain string ids, with the closed `AppId` union enforced at the app-facing seams (registry, terminal seams, mobile sheet) rather than inside the manager.

## Owner handoff checklist

Supply/swap these to make the site yours (all doable with the steps above — no code edits beyond the content module):

- [ ] Real name, title/role, tagline, and bio paragraphs
- [ ] Portrait photo (avatar) and skills/tools lists
- [ ] Real `resume.pdf` (+ Experience summary/timeline/education text)
- [ ] Projects: titles, descriptions, tech tags, GitHub/live-demo links, cover images, and detail fields (overview, highlights, architecture steps)
- [ ] Certifications: issuer, title, date, credential/verify links
- [ ] Feed photos with captions/dates/base likes (add as many posts as you like)
- [ ] Real social profile URLs and contact email address
- [ ] Favicon (optional) and custom wallpaper image (optional, later)
- [ ] Free Formspree signup + endpoint in the content module (optional, enables direct form delivery)
- [ ] Optional: custom domain attached in Vercel project settings (Settings → Domains)

The site can launch before any of this — placeholders are realistic — and each item can be swapped in independently.

## Wishlist (documented, not in v3)

Multi-workspace management · window tiling/snapping · trackpad/gesture navigation · real Instagram API integration for Feeds · CMS-driven editing (no code at all) · Trash/recycle-bin simulation · additional desktop widgets · wallpaper picker UI (instead of file swap) · blog/case-study pages · multi-language/i18n.

## Docs

- [Spec](docs/spec.md) — problem, solution, the 32 user stories, implementation/testing decisions, out-of-scope.
- [v2 spec delta](.scratch/os-portfolio-v2/spec.md) — motion, power sequences, overview, terminal, and icon changes on top of the v1 spec.
- [v3 spec delta](.scratch/os-portfolio-v3/spec.md) — cursor dock physics, social confirmation popovers, close fade + light default, glass icon types, the merged Experience folder, the Feeds stream, project detail documents, and the bounded judgement cleanup.
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.

## Stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; no backend.
