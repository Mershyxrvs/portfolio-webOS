# 04: Brightness-driven Source/Live actions

**What to build:** Every project card and detail page shows View source code (GitHub icon) and View live (live icon) actions that are bright and clickable when their URL exists — through the external-link confirmation — and dimmed/disabled when it does not, with status badges agreeing.

**Blocked by:** 03 (Trimly consolidation (delete duplicate shortener))

**Status:** ready-for-agent

- [ ] Cards and detail pages render both actions with brand/live icons and content-owned labels.
- [ ] When a URL exists the action is bright/solid and opens via the confirmation popover to the real destination in a new tab; when absent it is dimmed, disabled, and not clickable.
- [ ] No URL is invented; availability comes only from each project's optional URL fields.
- [ ] The status badge and the View live brightness always agree (Live ⇔ bright View live).
- [ ] View project navigation to the detail still works from cards.
- [ ] Tests cover bright+confirm, dim+disabled, and badge agreement using fixture URLs.
- [ ] Spec: `.scratch/os-portfolio-window-media/spec.md`.
