# 05: Window/media verification gate

**What to build:** A closing verification pass over the moved controls, carousels, Trimly consolidation, and Source/Live brightness, with real-browser evidence.

**Blocked by:** 01 (Window controls on the right), 02 (Carousel photo counts and controls everywhere), 03 (Trimly consolidation (delete duplicate shortener)), 04 (Brightness-driven Source/Live actions)

**Status:** ready-for-agent

- [ ] Full test suite and production build are green.
- [ ] Right-side controls verified (order, drag, maximize/restore, keyboard names) at desktop widths.
- [ ] Carousels verified with counter/dots/arrows/swipe/keyboard on Feeds, a Projects card, and a detail gallery; single-photo sets show no controls.
- [ ] Trimly is the only URL shortener; its photos, stack text, and In-progress status are correct; stale deep links fall back gracefully.
- [ ] Source/Live brightness matches URL availability in fixtures, with confirmation before opening.
- [ ] Real-browser screenshots (desktop + mobile) recorded in the notes.
- [ ] Spec: `.scratch/os-portfolio-window-media/spec.md`.
