# OS-Style Portfolio Website

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and folder apps for About Me, Projects, Feeds, Certifications, Resume, and Contact. About Me opens on load; on phones it becomes a home-screen-and-sheets experience.

**Status:** Ticket 01 (desktop tracer bullet) implemented: Vite + React + TypeScript + Tailwind CSS + Framer Motion shell with boot splash, Liquid Glass desktop/dock/menu bar, theme toggle, window manager, and About Me window. Projects, Feeds, Certifications, Resume, and Contact windows are placeholders at this stage (later tickets).

## Run / test / build

```sh
npm install
npm run dev    # local dev server
npm test       # window-manager, content-contract, theme, and UI seam tests
npm run build  # production build to dist/ (static, deployable e.g. to Vercel)
```

## Editing content

All visible copy lives in the single typed content module `src/content/content.ts`; assets live at fixed paths under `public/assets/` (avatar, favicon, wallpaper, résumé PDF, project/feed placeholders). Swap those files/values to personalise with zero component edits.

## Docs

- [Spec](docs/spec.md) — problem, solution, user stories, implementation/testing decisions, out-of-scope.
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.

## Planned stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; planned deploy target is Vercel.

## Notes

- All content will ship as realistic placeholders driven from a single typed content source, swappable for real assets (photo, résumé PDF, wallpaper, projects, feed posts) without code changes.
- Issue tracker not yet configured for this project; run `/setup-matt-pocock-skills` to wire one up.
