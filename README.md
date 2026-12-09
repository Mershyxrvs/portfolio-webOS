# OS-Style Portfolio Website

A macOS-style "Liquid Glass" desktop portfolio — draggable windows, a glass dock and menu bar, and folder apps for About Me, Projects, Feeds, Certifications, Resume, and Contact. About Me opens on load; on phones it becomes a home-screen-and-sheets experience.

**Status:** spec + plan complete, ready for implementation (`ready-for-agent`). No application code yet.

## Docs

- [Spec](docs/spec.md) — problem, solution, user stories, implementation/testing decisions, out-of-scope.
- [Implementation plan](docs/plan.md) — phased build sequence, test seams, gates, risks.

## Planned stack

Vite + React + TypeScript + Tailwind CSS + Framer Motion. Fully static; planned deploy target is Vercel.

## Notes

- All content will ship as realistic placeholders driven from a single typed content source, swappable for real assets (photo, résumé PDF, wallpaper, projects, feed posts) without code changes.
- Issue tracker not yet configured for this project; run `/setup-matt-pocock-skills` to wire one up.
