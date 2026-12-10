# 06: Verification & release gate (v4)

**What to build:** The v4 release gate. Expanded smoke pass with per-step evidence — load → boot log → lock screen (live clock/identity) → unlock → About (Mershy/groups/languages) → Experience (flyqm timeline, trophy certs, in-progress pill, PDF) → Projects → detail (architecture) → dead-link popover → island (calendar nav with mocked date, weather success + offline fallback, activity click-throughs) → pocket folders hover → terminal banner/neofetch/uptime → `open resume` alias → shutdown → power-on → lock → theme toggle → mobile pass (lock, island sheet, terminal sheet, pocket folders). Disabled-path audits (reduced-motion/low-power) for every v4 effect, keyboard pass across lock/island/popovers, full suites + build + preview fetch, README v4 update (identity swap notes, weather source, accepted placeholders: social/project URLs + PDF binary), and a story-by-story spec audit with explicit gap reporting.

**Blocked by:** 01, 02, 03, 04, 05

**Status:** ready-for-agent

- [ ] Expanded smoke pass evidenced per step (named test files; manual-only feel/pixel items explicitly listed, no jsdom claims)
- [ ] Keyboard pass: lock unlock keys, island open/close/focus return, activity activation, folder entries, terminal banner session — all operable and named
- [ ] Reduced-motion/low-power verified to disable lock reveal, island animation, folder hover peek, and banner-adjacent motion with identical end states
- [ ] Weather failure path (mocked fetch rejection/timeout) proven to show placeholder with zero unhandled errors; success path proven against mocked payload shape
- [ ] All suites green; production build clean; preview smoke fetch covers `/` and key assets
- [ ] README updated for v4 (identity, lock, island/weather, icons, terminal banner; owner-swap checklist for URLs/PDF/photo); spec audit reports every story implemented or explicitly gapped
