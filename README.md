# OS-Style Portfolio Website

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and folder apps for About Me, Projects, Feeds, Certifications, Resume, Contact, and Terminal. About Me opens automatically on load; on phones (below ~768px) it becomes a home-screen-and-full-screen-sheets experience. Light and dark glass themes follow the visitor's system preference and can be toggled from the menu bar (the choice is remembered). Cmd/Ctrl+K opens Spotlight search. There is no server, database, or login — the built site is fully static.

Status: release-ready v2 (v1 tickets 01–08 plus the v2 motion round, tickets v2-01–v2-07). All seven apps are fully wired to the content module; content ships as realistic placeholders ready to be swapped for the owner's real details (see the handoff checklist below).

## What's new in v2

- **Motion system** — windows wobble with velocity-driven "jello" skew/scale while dragged and settle with a springy overshoot on release; open/close spring from/toward the originating icon, and minimize/restore travel genie-lite toward/away from the dock icon. The dock magnifies continuously with cursor distance and bounces an app's icon on launch. Everything is transform/opacity-only, and `prefers-reduced-motion` or a low-powered device disables every effect with an identical end-state layout.
- **Power sequences** — a Linux-style boot log (`[ OK ]` lines, ≤1.8s on desktop, ~1s on mobile; click or any key skips) and a ~1.4s shutdown log into a black screen with a pulsing power button. Power-on and Restart both run the full cycle (shutdown log → brief black beat → boot log → fresh desktop with About Me only).
- **Activities overview** — GNOME-style window overview opened from the menu-bar **Activities** button, the **Super/Meta** key, or the invisible top-left hot corner. It shows a stylized preview card per open/minimized window; click or Enter restores/focuses it, Esc or a backdrop click closes with no state change. Desktop only.
- **Terminal app** — a simulated in-browser mini-shell (`visitor@portfolio:~$`, ↑/↓ history, Tab completion) over the site's own seams; no real code execution or filesystem access. Commands (also listed by `help` inside the terminal):

  | Command | Effect |
  |---|---|
  | `help` | list all commands |
  | `about` | print identity/about lines from the content module |
  | `open <app>` / `close <app>` | really open/close that app's window (invalid names error helpfully) |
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

- **Icons** — macOS-style squircle tiles with per-app gradients and white glyphs (Terminal is near-black with a green `>_`); the gradient/glyph map is one entry per app in `src/apps/registry.tsx`. Desktop entries are blue glass folders with a small squircle app badge, the menu-bar clock and window titles use the mono font, and there are no emoji glyphs anywhere.
- **Mobile** — the faster boot log, spring sheet transitions, a fully usable terminal sheet (prompt pinned above the soft keyboard), and the squircle home grid with a static dock. No overview, hot corner, Super key, jello, genie travel, magnification, or launch bounce on touch.

## Run / test / build

```sh
npm install
npm run dev      # local dev server (Vite)
npm test         # all automated suites: window manager, content contract, theme,
                 # contact fallback, desktop/mobile/Spotlight/accessibility UI tests,
                 # plus the v2 motion/power/overview/terminal/icons/mobile suites
                 # and the v2 verification (ticket 07) gate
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

All visible copy is editable in **one place**: the typed content module `src/content/content.ts`. Edit values there — no component code needs to change. It holds: name, role/title, tagline, bio paragraphs, skills, tools, social links, email, projects (title, description, tech tags, GitHub/live links — either link is optional), certifications (issuer, title, date, optional verify link), feed posts (image, caption, date), résumé summary/experience/education, and the optional contact-form endpoint. The page title and favicon also derive from this file, so updating the name/favicon there is enough.

To add an item (a project, certification, or feed post), add one entry to that list in the content module and drop its image at a path under `public/assets/` (see below). New feed posts are exactly this: one new image plus one content entry.

Run `npm test` after editing — the content-contract suite checks ids are unique, required fields/links/dates are well-formed, and every referenced asset file exists, so a typo fails loudly instead of rendering a broken window.

## Swapping asset files (fixed paths under `public/assets/`)

Replace the placeholder file at the same path and the site updates with zero code changes:

| File | What it is |
|---|---|
| `public/assets/avatar.svg` | Portrait/avatar shown in About Me and Feeds |
| `public/assets/resume.pdf` | Real résumé — the Resume window's Download PDF button serves this file |
| `public/assets/project-1.svg` … `project-4.svg` | Project cover thumbnails (add `project-5.svg`, … for new projects) |
| `public/assets/feed-1.svg` … `feed-3.svg` | Feed post images (add `feed-4.svg`, … for new posts) |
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
- **Feeds is a mock Instagram-style window** driven by the content module — not a live Instagram connection.
- **Contact form needs Formspree activation** (above); until then it relies on the visitor's mail app via mailto.
- **Visual polish is unverified by automation**: glass/wallpaper appearance, dock magnification feel, window drag/jello feel, genie-travel feel, boot/shutdown log pacing, overview transition feel, and the mobile layout on a real phone should be eyeballed by a human on a real browser. Automated tests (jsdom) verify behaviour, accessibility names/focus, theme persistence, and content wiring — not pixels or animation feel.
- **Manual-verification list (real browser/device)**: glass and wallpaper rendering in both themes; drag/jello and genie/restore feel; continuous dock magnification + launch bounce feel; boot/shutdown log pacing and skip; overview open/select feel; mobile sheet behaviour with the soft keyboard open (terminal prompt geometry); and a low-powered device pass (reduced blur/motion with identical layout) — plus reduced-motion at the OS level.
- **Accepted deviations (code-review rulings, kept deliberately)**: on mobile the Dock shows its own Home button in addition to each sheet's Home control (both simply return to the home grid — the dock copy stays reachable with a sheet open, at the cost of the duplication); and the shutdown screen's power-on behaves exactly like a fresh boot — Restart and power-on both reset to the same fresh-boot state (About Me only, centered) rather than restoring the pre-shutdown desktop.
- **Window-manager internals are string-keyed by design**: the generic OS layer keys windows by plain string ids, with the closed `AppId` union enforced at the app-facing seams (registry, terminal seams, mobile sheet) rather than inside the manager.

## Owner handoff checklist

Supply/swap these to make the site yours (all doable with the steps above — no code edits beyond the content module):

- [ ] Real name, title/role, tagline, and bio paragraphs
- [ ] Portrait photo (avatar) and skills/tools lists
- [ ] Real `resume.pdf` (+ résumé summary/experience/education text)
- [ ] Projects: titles, descriptions, tech tags, GitHub/live-demo links, cover images
- [ ] Certifications: issuer, title, date, credential/verify links
- [ ] Feed photos with captions/dates (add as many posts as you like)
- [ ] Real social profile URLs and contact email address
- [ ] Favicon (optional) and custom wallpaper image (optional, later)
- [ ] Free Formspree signup + endpoint in the content module (optional, enables direct form delivery)
- [ ] Optional: custom domain attached in Vercel project settings (Settings → Domains)

The site can launch before any of this — placeholders are realistic — and each item can be swapped in independently.

## V3 wishlist (documented, not in v2)

Multi-workspace management · window tiling/snapping · trackpad/gesture navigation · real Instagram API integration for Feeds · CMS-driven editing (no code at all) · Trash/recycle-bin simulation · additional desktop widgets · wallpaper picker UI (instead of file swap) · blog/case-study pages · multi-language/i18n.

## Docs

- [Spec](docs/spec.md) — problem, solution, the 32 user stories, implementation/testing decisions, out-of-scope.
- [v2 spec delta](.scratch/os-portfolio-v2/spec.md) — motion, power sequences, overview, terminal, and icon changes on top of the v1 spec.
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.

## Stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; no backend.
