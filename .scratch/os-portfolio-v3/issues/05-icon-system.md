# 05: Glass icon system & desktop entry types

**What to build:** A deeper glassmorphism pass on the squircle icon system — layered gradients, inner sheen highlight, ring/shadow depth — applied consistently across dock, Spotlight, Activities overview previews, and the mobile home grid, with the per-app gradient/glyph map remaining registry data (Terminal stays near-black with green `>_` glyph). Desktop entries gain per-app presentation kinds: Projects and Experience render as blue glass **folders**; About Me, Feeds (camera/Instagram glyph), Contact, and Terminal render as squircle **app icons** directly. Desktop entry hover adds lift/glow/spring scale with press squash (transform-only, gated by reduced-motion/low-power). The menu-bar clock and window titles audit-verified in the mono font. Zero emoji glyphs anywhere in the UI.

**Blocked by:** 02 (Experience folder)

**Status:** resolved

- [x] All surfaces (dock, Spotlight, overview, mobile grid) render the refined squircle tiles with correct per-app gradient/glyph from registry data
- [x] Desktop shows folders for Projects/Experience and app icons for About Me/Feeds/Contact/Terminal, with readable labels in both themes
- [x] Hover/press motion on desktop entries is springy and transform-only, fully disabled under reduced-motion/low-power
- [x] Menu-bar clock renders in the mono font (asserted or explicitly manual-verified); no emoji glyphs remain in src UI
- [x] Accessible names and hit targets preserved everywhere icons changed; dock magnification measure hooks and data attributes for origins intact
- [x] Tests cover registry icon data distinctness, entry-kind rendering per app, presence of SVG glyphs (no class-name assertions), and hover disabled paths; all suites green

## Comments

- Resolved: implemented in commit `f8c1b29`, merged to `integration/os-portfolio` in `5615256` (308/308 tests + clean build on final tip `f6f2d9d`, including v3 code-review fixes `7a18961`).
