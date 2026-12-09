# 04: Terminal app with simulated mini-shell

**What to build:** A seventh app: a Linux-styled terminal window (dark surface, mono font, `visitor@portfolio:~$` prompt) registered like every other app — desktop entry, dock icon, mobile sheet. It runs a simulated in-browser shell over the site's own seams: `help`, `about`, `open <app>`, `close <app>`, `ls`, `cat about|skills|readme`, `projects`, `socials`, `theme dark|light`, `neofetch`, `echo`, `history`, `clear`, `exit` (closes the window), and a `sudo` easter egg. `open`/`close` dispatch the real window manager; `theme` flips the real theme; all printed personal data comes from the content module. ↑/↓ navigates command history; Tab completes commands and app names. Unknown commands print a helpful error. No real code execution or filesystem access of any kind.

**Blocked by:** 01 (motion system)

**Status:** resolved

- [ ] Terminal opens from desktop, dock, Spotlight, and mobile grid as a normal registry app with full window-manager behavior
- [ ] Prompt, input line, and output scrolling work; Enter runs a command, ↑/↓ recalls history, Tab completes commands/app names
- [ ] `help` lists all commands; `about`, `projects`, `socials`, `cat`, `neofetch` print content-module data (no hard-coded personal copy)
- [ ] `open <app>`/`close <app>` really open/close/focus windows; invalid app names error helpfully; `exit` closes the terminal window itself
- [ ] `theme dark|light` flips the real theme (and reports the new state); `ls` shows the fake portfolio file listing; `sudo` prints its easter egg; unknown commands suggest `help`
- [ ] Output and history survive minimize/restore; closing/reopening starts a fresh session
- [ ] Tests cover each command's visible effect (including real window/theme changes), history, completion, and error paths; v1 suites stay green

## Comments

- Resolved: implemented in commit `1ed9e8b`, merged to `integration/os-portfolio` in `71d1f3c6109657dd302c762be05cb74fd0ee850f` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
