# 03: Close fade-out & light-default theme

**What to build:** Two small polish behaviors. (1) Closing a window via the traffic-light ✕ or terminal `close`/`exit` now plays a smooth fade-out with slight scale-down (~200ms) instead of genie travel; minimize/restore keep genie travel, and state-driven unmounts (restart/power) keep their quick fade. Focus after a fade-close returns exactly as v1/v2 dictates (dock button for keyboard closes). (2) Theme resolution changes: a stored explicit choice still wins, but a first visit now resolves to **light** regardless of OS dark preference. The toggle and persistence are unchanged.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] ✕ close and terminal close/exit fade+scale out (~200ms) and unmount with focus correctly restored; minimize/restore genie travel is unchanged
- [ ] Under reduced-motion/low-power, close is instant with identical end state and focus behavior
- [ ] First visit (no stored theme) resolves to light even when the OS prefers dark; stored dark/light choices are honored on return visits
- [ ] Toggling persists the choice and survives reload exactly as before
- [ ] Tests cover fade-close end states per close path, disabled paths, and theme resolution (stored-win, light-default, toggle persistence); superseded system-default assertions updated explicitly; all suites green
