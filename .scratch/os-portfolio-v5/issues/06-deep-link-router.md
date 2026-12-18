# 06: Deep-link router

**What to build:** Shareable URLs open the OS straight to a view: `?app=projects&project=demoexam` and `?app=feeds&post=<id>` (and any other app id). The router parses, serializes, and falls back gracefully for invalid or stale ids, keeps the URL in sync during in-app navigation, and acts as a recruiter fast path without a full reload.

Blocked by: 01 (Identity & content truth)

Status: resolved

- [ ] A projects deep link opens Projects focused on the named project; a feeds deep link opens Feeds at the named post.
- [ ] A generic app deep link opens that app's default view.
- [ ] Invalid or stale ids fall back to the app default; an unknown app falls back to the normal lock-screen entry.
- [ ] In-app navigation updates the URL without a page reload or losing OS state.
- [ ] The pure router logic is unit-tested for parse, serialize, and every fallback case.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 3c399d9). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
