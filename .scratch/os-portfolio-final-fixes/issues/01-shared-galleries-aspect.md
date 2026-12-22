# 01: Shared galleries at the correct aspect

**What to build:** Each project's photos have one shared source used by both its feed post and its Projects detail gallery, rendered without cropping, and the small unused component surface from the extractions is removed.

**Blocked by:** None (can start immediately)

Status: ready-for-human

- [x] Each project's slides are declared once and referenced by both the feed post and the project; `assetPaths()` contains each path exactly once.
- [x] The Projects detail gallery uses the same portrait 4:5 aspect as feed slides; no owner slide is cropped.
- [x] Card thumbnails keep their existing landscape cover behaviour.
- [x] The unused `CertificationCard` className surface, internal-only exports, and the `ExperienceWindow` format-date re-export shim are removed; tests import from the owning component.
- [x] Feeds and Projects tests assert the shared slide order and the 4:5 detail aspect.
- [x] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.

## Comments

- Shipped in d6f3949: Shared project galleries landed: one slug-keyed slide source (`projectSlides`/`projectGalleries`) referenced by both Projects (`thumbnailPath`+`gallery`) and feed posts (`cover.src`+`gallery`), portrait 4:5 detail aspect, card thumbnails keep landscape cover, unused `CertificationCard`/`ExperienceWindow` shim surface removed; Feeds/Projects tests assert shared order and 4:5 aspect.
