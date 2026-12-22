# 01: Window controls on the right

**What to build:** Every desktop window's controls move to the right side of the title bar in Windows order (minimize, maximize/restore, close), with the title centered and all existing drag, maximize, animation, and accessibility behavior preserved.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

- [x] Controls render right-aligned in minimize → maximize/restore → close order, with the red close hover treatment at the far right.
- [x] The title stays centered and the left side has no traffic-light cluster.
- [x] Dragging, double-click maximize, minimize travel, and fade-close animations behave as before; pressing a control never starts a drag.
- [x] Accessible names and tab order cover all three controls, including the restore label when maximized.
- [x] Mobile sheets are unchanged.
- [x] Spec: `.scratch/os-portfolio-window-media/spec.md`.

## Comments

Done. Desktop window controls render at the right of the title bar in minimize → maximize/restore → close order, title centred, red close at far right; drag, double-click maximize, minimize/fade animations, accessible names/tab order (incl. Restore label) preserved, mobile sheets unchanged. Verified in the real-browser pass recorded in ticket 05 (`desktop-01-home.jpg`). Review-fix pass left this behaviour unchanged.
