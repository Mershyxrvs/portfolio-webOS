# 04: Brightness-driven Source/Live actions

**What to build:** Every project card and detail page shows View source code (GitHub icon) and View live (live icon) actions that are bright and clickable when their URL exists — through the external-link confirmation — and dimmed/disabled when it does not, with status badges agreeing.

**Blocked by:** 03 (Trimly consolidation (delete duplicate shortener))

**Status:** ready-for-human

- [x] Cards and detail pages render both actions with brand/live icons and content-owned labels.
- [x] When a URL exists the action is bright/solid and opens via the confirmation popover to the real destination in a new tab; when absent it is dimmed, disabled, and not clickable.
- [x] No URL is invented; availability comes only from each project's optional URL fields.
- [x] The status badge and the View live brightness always agree (Live ⇔ bright View live).
- [x] View project navigation to the detail still works from cards.
- [x] Tests cover bright+confirm, dim+disabled, and badge agreement using fixture URLs.
- [x] Spec: `.scratch/os-portfolio-window-media/spec.md`.

## Comments

Done. Every project card and detail page renders View source code (GitHub icon) then View live (globe icon) via one shared `ProjectSourceLiveActions` renderer: bright/solid and confirm-gated to the real destination in a new tab when a well-formed URL exists, dimmed/natively disabled with an unavailable accessible name when it does not, never a dead link. Availability comes only from each project's optional URL fields (no URL invented), View project navigation is preserved, and badge/button agree through `resolveProjectStatus`: a well-formed liveUrl promotes any declared status to Live, a declared Live without a valid URL demotes to In progress, and case-study/in-progress without a URL stay as declared. Bright state and confirm-then-open are verified by fixture-based automated tests only, because shipped content intentionally carries no project URLs (screenshots therefore correctly show the dimmed state); buttons light up automatically when the owner adds URLs in content.
