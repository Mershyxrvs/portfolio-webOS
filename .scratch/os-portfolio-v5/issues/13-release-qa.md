# 13: Accessibility, states, performance QA + recruiter gate

**What to build:** The release gate for v5: focus visibility, dialog focus traps, Escape handling, aria labels, alt text, hover/focus/active/disabled states across every app; reduced-motion, 200% zoom, contrast, and low-power checks; the 30-second recruiter test and fresh-visit flow; and a green test suite with QA notes.

**Blocked by:** 12 (Mobile parity pass)

**Status:** ready-for-agent

- [ ] Focus is visible on glass, dialogs trap focus and close on Escape, focus returns sensibly, and icon-only controls have accessible names.
- [ ] Covers and feed images have alt text; every interactive element has hover, focus, active, and disabled states.
- [ ] Reduced motion removes non-essential animation; 200% zoom clips no headings and covers no buttons; contrast passes day and night.
- [ ] Low-power/reduced-transparency fallbacks keep layout intact and the site responsive.
- [ ] The 30-second recruiter test passes: name, role, best project, résumé, contact without hunting.
- [ ] A fresh visit goes lock → Unlock → widget + About; Skip to projects lands on Projects with demoexam first.
- [ ] No placeholder identity, covers, or dead links remain; the full test suite is green.
- [ ] QA notes/README are updated with the v5 result and any deferred items.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.
