# 03: Pocket folder icons & recreated glyphs (About, Feeds, Certifications)

**What to build:** Desktop folder entries (Projects, Experience) are recreated as vector frosted-blue pocket folders matching the referenced art: back panel, white document cards peeking from the top with line details, translucent front pocket with glass highlights, soft shadow. Variants per registry data: Projects front document shows code lines; Experience front document carries a trophy seal. Hover (fine pointer, motion-gated) slides documents up slightly with stagger; press squashes the folder. App-kind desktop entries stay squircle tiles with recreated glyphs: About Me = person silhouette on blue gradient, Feeds = Instagram camera glyph on pink-orange gradient, Contact/Terminal unchanged in concept. Experience certification cards lead with a gold trophy chip; the in-progress certification renders a progress treatment (dashed ring/clock pill) and no verify action. Dock/Spotlight/overview/mobile tiles adopt the new About/Feeds glyphs; zero emoji anywhere.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Projects and Experience desktop entries render the pocket-folder component with distinct document variants (code lines vs trophy seal); dock tiles for the same apps remain squircles with their glyphs
- [x] Hover peeks documents up with stagger; press squashes; both fully disabled under reduced-motion/low-power and on touch pointers
- [x] About Me glyph is a person silhouette; Feeds glyph is the Instagram camera (inline SVG if the icon library lacks brand glyphs, per v3 precedent); accessible names unchanged
- [x] Certification cards show gold trophy chips; in-progress cert shows progress pill and no verify link; earned certs keep verify actions
- [x] Pocket folder has no raster background box — transparent around the folder shape on light and dark wallpapers; focus-visible rings on desktop entries intact
- [x] Tests cover variant rendering per registry kind, glyph presence via registry/accessible-name assertions (no class-name assertions), hover gating, trophy/progress card states; all suites green

## Comments

- Resolved: implemented in commit `7857a1a`, merged to `integration/os-portfolio` in `9657c93` (408/408 tests + clean build on final tip `3db1d43`, including v4 code-review fixes `b41c13a`).
