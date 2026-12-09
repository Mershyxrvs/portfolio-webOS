# OS-Style Portfolio Website

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and folder apps for About Me, Projects, Feeds, Certifications, Resume, and Contact. About Me opens automatically on load; on phones (below ~768px) it becomes a home-screen-and-full-screen-sheets experience. Light and dark glass themes follow the visitor's system preference and can be toggled from the menu bar (the choice is remembered). Cmd/Ctrl+K opens Spotlight search. There is no server, database, or login — the built site is fully static.

Status: release-ready v1 (tickets 01–08). All six apps are fully wired to the content module; content ships as realistic placeholders ready to be swapped for the owner's real details (see the handoff checklist below).

## Run / test / build

```sh
npm install
npm run dev      # local dev server (Vite)
npm test         # all automated suites: window manager, content contract, theme,
                 # contact fallback, desktop/mobile/Spotlight/accessibility UI tests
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
- **Visual polish is unverified by automation**: glass/wallpaper appearance, dock magnification feel, window drag feel, spring animation feel, and the mobile layout on a real phone should be eyeballed by a human. Automated tests (jsdom) verify behaviour, accessibility names/focus, theme persistence, and content wiring — not pixels.
- **Accepted deviations (code-review rulings, kept deliberately)**: on mobile the Dock shows its own Home button in addition to each sheet's Home control (both simply return to the home grid — the dock copy stays reachable with a sheet open, at the cost of the duplication); and the shutdown screen's power-on behaves exactly like a fresh boot — Restart and power-on both reset to the same fresh-boot state (About Me only, centered) rather than restoring the pre-shutdown desktop.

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

## V2 wishlist (documented, not in v1)

Real Instagram API integration for Feeds · CMS-driven editing (no code at all) · Trash/recycle-bin simulation · additional desktop widgets · wallpaper picker UI (instead of file swap) · blog/case-study pages · multi-language/i18n.

## Docs

- [Spec](docs/spec.md) — problem, solution, the 32 user stories, implementation/testing decisions, out-of-scope.
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.

## Stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; no backend.
