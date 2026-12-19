# 03: About Me identity layout

**What to build:** About Me becomes the design page's identity card: the supplied 3D avatar, a greeting, the bio, real skill chips, open-to-work, location, a Currently block, and truthful footer facts.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] About shows the 3D avatar from a content-owned path, not an initials tile.
- [ ] It includes a greeting line, the bio, and skill chips derived from the real content skill groups.
- [ ] Open-to-work and Bangkok location are visible, plus a Currently block for learning and latest project.
- [ ] Footer facts (hands-on experience, focus area) are derived from content and never overclaim.
- [ ] No mockup-only skills, certifications, or stats (e.g. Kubernetes, Nginx, “5+ years”) are introduced.
- [ ] Layout stacks cleanly at mobile width and 200% zoom.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
