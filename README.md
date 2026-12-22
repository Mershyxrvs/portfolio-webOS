# Mershy OS — Portfolio OS

**Kaung Khant Thaw (Mershy) · Junior DevOps / Cloud Engineer · Bangkok**

A personal portfolio that boots like a real operating system: a Liquid Glass
desktop over a live alpine landscape (day by day, dusk by night), draggable
and resizable windows, a dock, an island widget, a terminal, and apps for
About, Projects, Feeds, Experience, and Contact.

**Live:** https://mershy.space

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer%20Motion-12-0055FF?logo=framer&logoColor=white)
![Tests](https://img.shields.io/badge/tests-628%20passing-brightgreen)

Screenshots of every page (desktop + mobile) are in [`screenshots/`](screenshots/).

---

## Highlights

- **Boot → lock → desktop** — a short boot log, then a clean lock screen
  (live clock, identity, motto). Press **Enter/Space** or click to unlock.
  The desktop underneath stays mounted, so window state is preserved.
- **Real windows** — drag, resize from any edge or corner, minimize to the
  dock, maximize/restore, close with a fade. Controls sit on the right
  (minimize, maximize/restore, close). About opens by default, with
  Projects beside it and a minimal recruiter widget top-left.
- **Day/night in one toggle** — the menu-bar theme switch swaps both the
  glass palette and the wallpaper (alpine day ↔ dusk). Static images, no
  video/WebGL; friendly to reduced-motion and low-power devices.
- **Island** — click the menu-bar clock for calendar, live Bangkok weather
  (keyless Open-Meteo), activities, and _Currently learning / Latest
  project_ rows that open the right app.
- **Terminal** — a working mini-shell over the site itself: `open projects`,
  `demoexam`, `neofetch`, `theme dark`, `socials`, Tab completion, history.
- **Deep links** — share `?app=projects&project=demoexam` or
  `?app=feeds&post=project-trimly` to land straight on a view; stale links
  fall back gracefully. In-app navigation keeps the URL in sync.
- **Mobile parity** — the same content and features in full-screen sheets
  with a bottom dock, 44px tap targets, and the same wallpaper (portrait
  crop). No mobile-only features.

## Projects

| Project | Live | Source |
|---|---|---|
| demoexam — timed AWS mock-exam platform | https://demoexam.mershy.space | — |
| Trimly URL Shortener — React + Vite + Supabase | https://trimly.mershy.space | https://github.com/Mershyxrvs/Trimly-url-shortener |
| News Aggregator — serverless RSS pipeline | https://news.mershy.space | — |
| askmydoc — RAG document Q&A | https://askmydoc.mershy.space | — |
| Mershy OS — this portfolio | https://mershy.space | https://github.com/Mershyxrvs/portfolio-webOS |

Every project card and detail page shows **View source code** and
**View live** actions: bright when that URL exists in content (with a
confirmation dialog first), dimmed and disabled when it doesn't. Status
badges follow the same rule — a project is **Live** only with a live URL.

Feeds carry a six-photo carousel per project (counter, dots, arrows, swipe,
keyboard), with local-only likes, shareable post links, and bookmarks —
no fabricated counts.

## Quick start

```sh
git clone https://github.com/Mershyxrvs/portfolio-webOS.git
cd portfolio-webOS
npm install
npm run dev        # boot log → lock screen → Enter/Space to unlock
```

| Command | What it does |
|---|---|
| `npm run dev` | Local dev server (Vite) |
| `npm test` | Full test suite (628 tests) |
| `npm run build` | Production build to `dist/` (type-checks first) |
| `npm run preview` | Serve the production build locally |

Requires a current LTS Node.js and npm. No environment variables needed.

## Keyboard

| Shortcut | Action |
|---|---|
| `Enter` / `Space` / click | Unlock the lock screen |
| `Ctrl/Cmd + K` | Spotlight search |
| `Super` / `Meta` | Activities overview |
| `Esc` | Close island, popovers, Spotlight, overview |
| `↑` / `↓`, `Tab` | Terminal history / completion |
| `←` / `→` | Page a focused photo carousel |

## Editing content

Everything visible lives in one typed module: **`src/content/content.ts`**
(identity, projects, feed posts, certifications, skills, all UI copy,
weather config, asset paths). Edit values there — no component changes.

To activate a project's buttons, set its `liveUrl` / `githubUrl` fields;
the badge and button brightness update automatically. Run `npm test`
after editing — the content contract checks ids, links, dates, and that
every referenced asset exists.

Original photos, the résumé DOCX, and the profile original are archived
under `source-assets/` (excluded from deploys). The site serves the
optimized copies in `public/assets/`; replace the file at a fixed path to
swap artwork with zero code changes.

## Deploy

Primary flow: push to `main` → GitHub Actions tests/builds, scans, pushes
the image to GHCR, and deploys to the VPS (Docker + Nginx + TLS, Terraform
DNS). Full runbook: [infra/README.md](infra/README.md).

Any static host also works: `npm run build`, serve `dist/` at a domain
root (asset URLs are root-absolute).

## Project structure

```
src/
  content/     the whole site as data — identity, copy, projects, feeds
  apps/        About, Projects, Feeds, Experience, Contact, Terminal
  components/  desktop shell — dock, menu bar, island, lock screen, carousel…
  os/          window manager, power phases, theme, motion, weather, deep links
public/assets/ served files (wallpapers, avatar, résumé PDF, project photos)
source-assets/ original photos / résumé DOCX archive (not deployed)
screenshots/   desktop + mobile captures of every page
infra/         deployment runbook, cloud-init, Terraform DNS
.scratch/      specs + tickets per round
```

## Status

Release-ready. 628 automated tests pass; visual QA matrices from each
round live in `.scratch/` (v5, v5-parity, lock-parity, final-fixes,
window-media). Remaining owner swaps, all optional and content-only:

- GitHub repo URLs for demoexam, News Aggregator, and askmydoc
- Trimly's own photo set (today it shares the URL-shortener slides)
- Formspree endpoint to activate direct contact-form delivery
  (until then, the form falls back to a pre-addressed mail draft)

## License & contact

Personal portfolio project — published for reference; please contact the
owner before reusing beyond browsing.

**Mershy** · Bangkok ·
[soymershy101@gmail.com](mailto:soymershy101@gmail.com) ·
[GitHub](https://github.com/Mershyxrvs) ·
[LinkedIn](https://www.linkedin.com/in/kaung-khant-thaw-694134339)
