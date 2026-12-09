# 05: Mobile home-screen shell

**What to build:** Below the mobile breakpoint (~768px), the draggable desktop is replaced by a phone-style shell rendered from the same app registry: a home-screen icon grid on the wallpaper, each app opening as a full-screen sheet, and a bottom dock acting as navigation. Apps added later (Projects, Feeds, etc.) appear in the grid automatically. No dragging or resizing on touch.

**Blocked by:** 01 (Desktop tracer bullet)

**Status:** resolved

- [ ] At phone widths, the desktop shell (draggable windows, menu bar clock layout) is replaced by home-screen grid + full-screen sheets
- [ ] Every app in the registry appears in the grid and opens as a usable, scrollable full-screen sheet
- [ ] Bottom navigation/dock is always reachable; closing a sheet returns to the grid
- [ ] No horizontal overflow, clipped windows, or drag-dependent interactions at phone widths
- [ ] Theme toggle remains available and consistent with desktop behavior
- [ ] Desktop behavior is unaffected above the breakpoint (resize across the breakpoint does not corrupt open-window state)

## Comments

- Resolved: implemented in commit `88221c4`, merged to `integration/os-portfolio` in `451baef` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
