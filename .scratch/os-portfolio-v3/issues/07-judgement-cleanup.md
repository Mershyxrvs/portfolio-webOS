# 07: Judgement-call cleanup — App controllers & copy centralization

**What to build:** The bounded cleanup pass over review residuals, with zero intended behavior change. The Activities overview controller (open/close triggers, preview selection wiring) and the terminal seams + travel-close wiring are extracted from the App composition layer into dedicated hooks, leaving App as orchestration only. Shell aria-labels still hard-coded in components move into the content module's copy (visible copy already migrated in v1's review). Accepted-and-documented non-changes: window-manager internals stay `string`-keyed as the generic OS layer (`AppId` enforced at app-facing seams), and the mobile Dock Home duplication stays as a documented accepted deviation. Any behavior discovered to depend on the old structure is preserved exactly and called out.

**Blocked by:** 02 (Experience folder), 04 (project detail)

**Status:** resolved

- [x] Overview and terminal-seam/travel-close logic lives in dedicated hooks; App.tsx reads as composition (state wiring + rendering) with no behavior change in any flow
- [x] All shell aria-labels come from content copy; no visible or accessible strings remain hard-coded in shell components (audit listed in report)
- [x] No DOM/behavior diffs: full existing suites pass unmodified except tests whose import paths legitimately moved with extracted hooks (called out)
- [x] Documented acceptances noted where a future reader will look (README known-limitations or spec note): string-keyed WM internals by design, mobile Dock Home duplication
- [x] npm test and npm run build green at the tip; App.tsx line count reported honestly even if other tickets' additions offset extractions

## Comments

- Resolved: implemented in commit `ad704d5`, merged to `integration/os-portfolio` in `7efb0ef` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
