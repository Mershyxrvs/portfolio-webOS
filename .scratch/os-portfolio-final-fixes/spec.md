# Spec: Final Fixes — Review Findings Closure

**Status:** ready-for-agent
**Parent specs:** `.scratch/os-portfolio-v5-parity/spec.md`, `.scratch/os-portfolio-lock-parity/spec.md`. Owner decisions made after those specs (real résumé alignment, Trimly/Serverless split, button-free lock) override conflicting lines. This spec closes the findings from the final two-axis code review.

---

## Problem Statement

The final code review found a small set of issues that should not ship: project and feed galleries duplicate the same image lists in two places, the Projects detail gallery crops the owner's portrait slides at a landscape aspect, the résumé PDF's core skills (FastAPI, React, PostgreSQL, Redis, GHCR, Trivy) are not all represented in the skill groups, the About layout still uses some viewport breakpoints instead of container queries, the lock surface's focus ring may not show on programmatic focus now that Enter/Space is the only unlock action, the lock verification notes still describe the removed Unlock/Skip buttons, and the lock tickets use a non-canonical `resolved` status with unchecked boxes. None of these change product behavior except the gallery crop, focus visibility, and missing skills — but together they decide whether the branch is clean enough to merge.

## Solution

Close every review finding without adding features:

- One shared gallery source per project slug, used by both the feed post and the project detail gallery; `assetPaths` de-duplicated.
- Project detail galleries render the same portrait 4:5 aspect as feed slides, so no owner slide is cropped.
- Skill groups cover every core skill named in the résumé PDF.
- About layout is fully container-driven; no viewport `sm:` layout classes remain in that window.
- The lock surface shows a visible focus outline whenever it holds focus, including the initial programmatic focus.
- Lock verification notes describe the current button-free lock, with fresh screenshot evidence.
- Lock tickets use a canonical triage label, checked acceptance boxes, and an outcome note.
- Small unused exports/props from the shared-component extractions are removed.

## User Stories

1. As a maintainer, I want each project's images declared once, so that adding or fixing a photo needs one edit instead of two.
2. As a visitor in Projects, I want detail galleries to show the full portrait slides, so that no text or artwork is cropped away.
3. As a visitor in Feeds and Projects, I want both surfaces to show the same six slides in the same order, so that the two pages agree.
4. As a recruiter, I want every core skill from the résumé PDF to appear in the skill groups, so that About and Experience match the downloadable résumé.
5. As a visitor resizing the About window narrower, I want the layout to respond to the window width, so that text never spills or squeezes.
6. As a keyboard visitor on the lock screen, I want a visible focus outline from the moment the lock appears, so that I know Enter/Space will unlock.
7. As a maintainer, I want the lock verification notes to describe the button-free lock, so that the evidence matches the shipped behavior.
8. As a maintainer, I want completed tickets to use the project's canonical triage vocabulary with checked boxes, so that tracker state is truthful.
9. As a maintainer, I want no unused exports or props lingering from component extractions, so that the codebase stays honest about its surface.

## Implementation Decisions

- **Shared galleries:** declare each project's slides once in the content module (one array per slug/project) and reference the same array from the feed post and the project. `assetPaths()` returns each path once.
- **Gallery aspect:** the shared carousel's portrait contract (4:5) applies in both Feeds and Projects detail. The landscape project-cover frame remains only for the single card thumbnail.
- **Detail galleries are intended:** paging through a project's own photos on its detail page is accepted owner-directed behavior (owner asked for the photos on the Projects page), not scope creep to remove.
- **Skills:** add the résumé PDF's missing core skills to the existing grouped skill source (including Trivy and GHCR in CI/CD/containers, FastAPI/React/PostgreSQL/Redis in their groups) so About, Experience, and the downloadable résumé agree. No skills beyond the résumé and existing project content are introduced.
- **About container queries:** replace the remaining viewport breakpoints in the About window (outer padding and the Currently two-column grid) with container-query variants so the window responds to its own width at every size.
- **Lock focus:** the lock surface shows its outline whenever focused (not only under `:focus-visible`), because it autofocuses on mount and is the only focusable element while locked. A plain click still unlocks.
- **Lock surfaces text:** all visible strings and the carousel role description stay in content copy.
- **Tracker hygiene:** completed lock tickets use the canonical `ready-for-human` label (implemented work awaiting human review/merge), checked acceptance boxes, and a brief outcome note. Verification notes describe the current button-free lock with fresh light/dark desktop and mobile captures.
- **Cleanup:** remove the unused `CertificationCard` className surface, internal-only exports, and the `ExperienceWindow` re-export shim; tests import `formatCertificationDate` from its owning component.

## Testing Decisions

- **Good test:** asserts externally visible behavior or content truth through the public UI or the content contract; aspect ratios are asserted only where aspect is the stated contract (the shared 4:5 slide contract).
- **Seams (existing only):** content contract (shared/de-duplicated asset paths, skill coverage against the résumé list), Feeds/Projects public UI (same slides, 4:5 detail gallery), About/Experience public UI (no viewport classes needed — assert rendered sections at narrow window widths), lock public UI (focus outline present on mount focus, Enter/Space unlock, no buttons).
- **Prior art:** existing content, feeds, projects, about, and lock suites.
- **Manual/visual:** re-capture lock and Projects detail screenshots (desktop day/night, mobile) and record them in the verification notes; no new seam is introduced.

## Out of Scope

- New features, apps, or pages.
- Removing the project detail galleries (accepted, owner-directed).
- Inventing skills, dates, or content beyond the résumé PDF and existing content.
- Changing the Trimly/Serverless split, the button-free lock decision, or the résumé PDF itself.
- Pixel-perfect screenshot matching.

## Further Notes

- **Triage label:** `ready-for-agent` for the new tickets in this spec; the two already-completed lock tickets move to `ready-for-human` (implemented, awaiting human review/merge) as part of the hygiene ticket.
- **Build order:** shared galleries/aspect, skills + About container queries, and lock focus/notes/hygiene run in parallel; a final verification gate closes the spec.
- **Issue tracker:** local markdown under `.scratch/os-portfolio-final-fixes/`.
