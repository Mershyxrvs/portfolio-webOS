# 02: Boot, shutdown, and restart log sequences

**What to build:** Linux-style power sequences replacing the bare progress bar and plain black screen. Boot: black screen with fast-scrolling mono `[ OK ]` lines themed to this site (window manager starting, content mounted, About Me restoring), total ≤1.8s, click or any key skips straight to the desktop (which then staggers/springs in). Shutdown: reverse-style stopping lines over ~1.4s, fade to black, pulsing power button. Power-on and Restart both run the full cycle — (shutdown log if restarting from desktop) → brief black beat → boot log → fresh desktop with About Me only — as one continuous power-cycle language.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [ ] Boot shows ordered mono log lines themed from the content module and completes within ~1.8s; click/any-key skips to desktop immediately
- [ ] Desktop elements animate in (stagger/spring) after boot completes or is skipped
- [ ] Shutdown plays stopping log lines (~1.4s), fades to black, and shows a pulsing power button with an accessible name
- [ ] Power-on replays the boot log and lands on the fresh-boot desktop (About Me only)
- [ ] Restart from the logo menu plays shutdown log → black beat → boot log → fresh desktop, with no duplicated boot splash
- [ ] Under reduced-motion, boot and shutdown sequences are skipped instantly to their end states (v1 behavior)
- [ ] Tests cover line ordering, skip behavior, shutdown→power-on fresh state, restart cycle, and the reduced-motion instant paths; all v1 suites stay green (superseded boot assertions updated explicitly)

## Comments

- Resolved: implemented in commit `8660535`, merged to `integration/os-portfolio` in `7bb7653` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
