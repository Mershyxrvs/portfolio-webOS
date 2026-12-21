# 01: Shared galleries at the correct aspect

**What to build:** Each project's photos have one shared source used by both its feed post and its Projects detail gallery, rendered without cropping, and the small unused component surface from the extractions is removed.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Each project's slides are declared once and referenced by both the feed post and the project; `assetPaths()` contains each path exactly once.
- [ ] The Projects detail gallery uses the same portrait 4:5 aspect as feed slides; no owner slide is cropped.
- [ ] Card thumbnails keep their existing landscape cover behaviour.
- [ ] The unused `CertificationCard` className surface, internal-only exports, and the `ExperienceWindow` format-date re-export shim are removed; tests import from the owning component.
- [ ] Feeds and Projects tests assert the shared slide order and the 4:5 detail aspect.
- [ ] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.
