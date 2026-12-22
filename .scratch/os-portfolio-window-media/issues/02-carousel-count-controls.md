# 02: Carousel photo counts and controls everywhere

**What to build:** Every multi-photo surface — Feeds posts, Projects card covers, and Projects detail galleries — shows how many photos there are and offers clean paging: persistent counter, dots, hover/touch arrows, swipe, and arrow-key navigation through the one shared carousel.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

- [x] A multi-photo post/card/detail always shows a `1 / 6` counter badge and clickable dots; single-photo sets show neither.
- [x] Prev/next arrows appear on hover/focus for pointer users and are always visible on touch; ends clamp with disabled states.
- [x] Swiping left/right pages on touch; ArrowLeft/ArrowRight page a focused carousel.
- [x] Slide position is announced accessibly (counter live region, labeled controls, carousel role).
- [x] Projects cards use the carousel as their cover without cropping the portrait slides.
- [x] All carousel labels live in content copy; no new aspect contract is introduced.
- [x] Spec: `.scratch/os-portfolio-window-media/spec.md`.

## Comments

Done. One shared carousel serves Feeds posts, Projects card covers, and detail galleries: persistent `1 / 6` counter and dots on multi-photo sets (none on single-photo), hover/focus arrows on pointer devices and always-visible on touch, swipe paging with clamped ends/disabled arrows, accessible counter/controls/role, and labels in content copy. Review-fix pass additionally made the carousel group itself focusable (`tabIndex=0` on multi-photo sets) so ArrowLeft/ArrowRight work when the group — not just a control inside it — has focus, with a dedicated test; extracted the shared arrow class and added a legibility ring to the counter pill. Real-browser evidence in ticket 05.
