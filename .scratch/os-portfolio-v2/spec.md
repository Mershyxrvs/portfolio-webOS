# Spec Delta: OS Portfolio v2 — Motion, Power Sequences, Overview, Terminal, Icons

**Status:** ready-for-agent
**Parent:** `.scratch/os-portfolio/spec.md` (v1, resolved). This delta amends v1's visual/motion layer only; all v1 content, window-management, theming, mobile-shell, and accessibility decisions remain in force unless explicitly superseded below.

## Problem Statement

The v1 demo is functional and polished statically, but its motion feels plain: window springs are critically damped with no overshoot, the boot splash is a bare progress bar, shutdown is a plain black screen, the dock magnification is discrete, and there is no terminal. The owner wants a Linux × macOS hybrid feel — smoother, livelier window motion (including a "jello" wobble when moving windows), theatrical Linux-style boot/shutdown/restart sequences, a working terminal, and higher-quality icons — without losing the v1 accessibility, performance, and mobile guarantees.

## Solution

- **Motion system:** KWin-style velocity-driven jello (skew/scale spring physics while dragging; springy overshoot on open/minimize/restore/close), origin-aware transitions (windows spring from their icon; minimize/restore travels genie-lite toward the dock icon), continuous cursor-distance dock magnification, and a launch bounce. All transform-only/GPU animations; existing reduced-motion and low-power paths disable the new effects.
- **Power sequences:** Linux-style boot log (`[ OK ]` lines themed from the content module, ≤1.8s desktop / ~1s mobile, click/any-key skip) and shutdown log (~1.4s) into a black screen with pulsing power button. Power-on/Restart runs shutdown-log → black beat → boot-log → fresh desktop (About Me only), one continuous power-cycle language.
- **Activities overview:** GNOME-style overview (menu-bar button + Super key + top-left hot corner) showing stylized live preview cards for open windows; click restores/focuses. No multi-workspace management in v2.
- **Terminal app:** A seventh app — simulated in-browser mini-shell in a Linux-styled window (`visitor@portfolio:~$` prompt, ↑/↓ history, Tab-completion): `help`, `about`, `open <app>`, `close <app>`, `ls`, `cat about|skills|readme`, `projects`, `socials`, `theme dark|light`, `neofetch`, `echo`, `history`, `clear`, `exit`, `sudo` easter egg. All output from the content module; no real code execution, no filesystem/backend access.
- **Icons:** macOS-style squircle app icons (per-app gradient + white glyph; Terminal near-black with green `>_`), blue glass folders with squircle app badges on the desktop, zero emoji glyphs. Gradient map lives in the app registry.
- **Mobile:** faster boot log, spring sheet transitions, fully usable terminal sheet, squircle home grid; no overview/hot-corner/jello/magnification on touch.

## Implementation Decisions

- Motion tuning is subtle-professional: wobble clearly visible when a window is flung, near-invisible in normal use. All new motion respects the existing `prefers-reduced-motion` and low-power (`data-low-power`) paths from v1 — no settings UI in v2.
- Jello is implemented as velocity-driven skew/scale springs applied via transforms during drag, settling with overshoot on release; open/close/minimize/restore use spring transitions with origin transforms (from icon/dock-icon position) rather than layout animation.
- Overview previews are stylized cards (icon, title, mini titlebar, glass tint), not live mirrored window clones — deliberate for 60fps on low-powered devices.
- Boot/shutdown log copy is content-derived (owner name/version flow in where natural), deterministic line lists, timed to the budgets above; reduced-motion skips instantly (v1 behavior preserved).
- Restart and power-on both equal a fresh boot (About Me only, centered) — v1 ruling retained. Shutdown is not skippable mid-sequence except by waiting it out (~1.4s); boot is click/any-key skippable.
- Terminal is a normal registry app (desktop folder → becomes a squircle-icon app entry; dock icon; mobile sheet). Commands operate on the existing window-manager/theme/content seams (`open`/`close` dispatch real window actions; `theme` flips the real theme). Unknown commands print a helpful error; `exit` closes the terminal window.
- Icon gradients/glyph choices are registry data, one line per app to tweak later.

## Testing Decisions

- v1 seams unchanged: window-manager behavior through the public UI, content contract, theme/contact fallback.
- New behavior tests: drag velocity produces wobble transform that settles (assert transform applied during drag and removed/settled after release, within reduced-motion exceptions); minimize/restore originate from dock icon; boot log lines appear in order and skip works; shutdown→power-on returns to fresh-boot state; overview opens via button/Super/hot-corner, click focuses correct window, Esc closes; terminal command outputs (help lists commands, `open projects` really opens the window, `theme dark` flips theme, unknown command errors, history navigation works).
- Visual feel (jello quality, genie path, icon gloss, log pacing) remains manual-only verification per v1 policy; performance budget is transform-only animation, verified by construction + existing low-power/reduced-motion suites.
- All v1 suites must stay green except tests that encode superseded behavior (e.g. mobile initial sheet expectations already changed by v1 code-review; boot-splash duration assertions), which are updated to the v2 behavior with the change called out.

## Out of Scope

- Real shell execution, backend, or filesystem access for the terminal.
- Multi-workspace management, window tiling/snapping, trackpad/gesture navigation.
- Custom boot-logo upload, boot/shutdown sounds or any audio.
- True live window clones in the overview.
- Any new content apps beyond Terminal; any change to v1 apps' content behavior.

## Further Notes

- Ticket graph: 01 motion system and 02 boot/power logs are the opening frontier; 03 overview blocked by 01; 04 terminal blocked by 01; 05 icons blocked by 01+04 (Terminal icon); 06 mobile adaptations blocked by 01+02+04; 07 verification blocked by 01–06.
- v3 wishlist additions: multi-workspace, tiling/snapping, gestures, real-Instagram API, CMS, Trash simulation, wallpaper picker.
