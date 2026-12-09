# 08: Verification & release gate (v3)

**What to build:** The v3 release gate. Runs the expanded smoke pass with per-step evidence — load → boot → About auto-open (light theme first visit) → open all apps incl. Terminal + Experience → dock hover magnification + folder hover → GitHub social confirm (Visit and Cancel paths) → jello drag → minimize genie / ✕ fade-close → maximize → overview select/Esc → project card → detail → Back → dead-link popover → Feeds infinite batches + like persist + share fallback → terminal `open resume` alias → shutdown/power-on cycle → mobile pass — confirms all suites green and production build clean, audits reduced-motion/low-power disabling of every v3 effect, updates the README (v3 features, terminal aliases, manual-verification list, accepted deviations), and audits the v3 spec story-by-story with explicit gap reporting.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07

**Status:** resolved

- [x] Expanded smoke pass evidenced per step (named test files; manual-only items listed explicitly with no jsdom pixel/feel claims)
- [x] Keyboard pass covers social popover focus return, project detail navigation, feeds like/share, and Experience download; accessible names verified on all new surfaces
- [x] Reduced-motion/low-power disable every v3 effect (magnification, hover, bounce, fade-close, feed animations) with identical end states — tested
- [x] All suites green; production build clean; preview smoke fetch covers `/` and assets (paper, PDF, avatars)
- [x] README updated for v3 (features, popover behavior, feeds, project details, Experience, manual checks); owner-swap and deploy sections still accurate
- [x] Spec audit: each v3 user story implemented+verified or explicitly reported as a gap — no silent drops

## Comments

- Resolved: implemented in commit `3015b5f`, merged to `integration/os-portfolio` in `425c696` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
