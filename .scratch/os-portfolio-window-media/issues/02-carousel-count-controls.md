# 02: Carousel photo counts and controls everywhere

**What to build:** Every multi-photo surface — Feeds posts, Projects card covers, and Projects detail galleries — shows how many photos there are and offers clean paging: persistent counter, dots, hover/touch arrows, swipe, and arrow-key navigation through the one shared carousel.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A multi-photo post/card/detail always shows a `1 / 6` counter badge and clickable dots; single-photo sets show neither.
- [ ] Prev/next arrows appear on hover/focus for pointer users and are always visible on touch; ends clamp with disabled states.
- [ ] Swiping left/right pages on touch; ArrowLeft/ArrowRight page a focused carousel.
- [ ] Slide position is announced accessibly (counter live region, labeled controls, carousel role).
- [ ] Projects cards use the carousel as their cover without cropping the portrait slides.
- [ ] All carousel labels live in content copy; no new aspect contract is introduced.
- [ ] Spec: `.scratch/os-portfolio-window-media/spec.md`.
