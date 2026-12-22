# 01: Window controls on the right

**What to build:** Every desktop window's controls move to the right side of the title bar in Windows order (minimize, maximize/restore, close), with the title centered and all existing drag, maximize, animation, and accessibility behavior preserved.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Controls render right-aligned in minimize → maximize/restore → close order, with the red close hover treatment at the far right.
- [ ] The title stays centered and the left side has no traffic-light cluster.
- [ ] Dragging, double-click maximize, minimize travel, and fade-close animations behave as before; pressing a control never starts a drag.
- [ ] Accessible names and tab order cover all three controls, including the restore label when maximized.
- [ ] Mobile sheets are unchanged.
- [ ] Spec: `.scratch/os-portfolio-window-media/spec.md`.
