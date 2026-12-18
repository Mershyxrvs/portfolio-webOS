# 03: Liquid Glass visual system + shell chrome

**What to build:** The desktop shell is repolished into the clear Liquid Glass look and the mockups' information architecture while keeping every existing shell behavior: menu bar with Mershy OS branding and typographic app shortcuts, left app-icon column, GitHub/LinkedIn on the desktop and dock with a confirmation before any external link opens, and one consistent depth/radius/shadow system. Known overlaps are fixed so the dock never covers window content.

Blocked by: 01 (Identity & content truth), 02 (Day/night wallpaper + unified theme)

Status: resolved

- [ ] Desktop shows the mockup layout: branded menu bar with About/Projects/Feeds/Experience/Contact shortcuts, left app icons, right GitHub/LinkedIn icons, bottom dock.
- [ ] Existing menu controls still work: logo menu, island clock, theme toggle, Spotlight, Activities overview.
- [ ] GitHub and LinkedIn open a clear-glass confirmation with Cancel and Open link; Cancel stays put and Open link visits Mershy's real profile.
- [ ] Glass is clear/refractive rather than milky, with a scrim behind long text, and text contrast is at least 4.5:1 over the brightest wallpaper in both themes.
- [ ] One corner-radius/shadow/depth scale is used across menu bar, windows, dock, icons, and popovers; reduced-transparency fallback keeps the same layout.
- [ ] The Contact Send button and a maximized Projects window are fully visible above the dock.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit f8beeda). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
