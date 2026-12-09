# 05: Icon redesign — squircles, glass folders, dock polish

**What to build:** A coherent macOS-style icon system. Dock and mobile-grid apps become squircle tiles with per-app gradients and white glyphs (About blue, Projects violet, Feeds pink/orange, Certifications gold, Résumé slate/doc, Contact green, Terminal near-black with green `>_`); the gradient/glyph map lives in the app registry. Desktop entries become blue glass folders with a small squircle app badge, keeping the verified-contrast label pills. The menu-bar clock uses the mono font. Zero emoji glyphs anywhere in the UI.

**Blocked by:** 01 (motion system), 04 (terminal app — its icon is part of the set)

**Status:** resolved

- [ ] Every app (including Terminal) has a distinct squircle gradient tile with a white glyph, consistent size/corner radius/highlight treatment in dock, Spotlight, overview, and mobile grid
- [ ] Desktop entries are blue glass folders with bottom-right squircle app badges and readable labels in both themes
- [ ] Menu-bar clock (and window titles) render in the mono font
- [ ] No emoji glyphs remain in icons, theme toggle, or power controls (lucide/artwork only)
- [ ] Icon map is registry data: changing one app's gradient/glyph is a one-entry registry edit
- [ ] Icon changes preserve all accessible names and hit targets; v1 suites stay green (icon-shape assertions updated to the new system explicitly)

## Comments

- Resolved: implemented in commit `861c63f`, merged to `integration/os-portfolio` in `38bc15e` (239/239 tests + clean build on final tip `142a852`, including v2 code-review fixes `bd6dc26`).
