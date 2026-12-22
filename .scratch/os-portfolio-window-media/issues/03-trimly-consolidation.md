# 03: Trimly consolidation (delete duplicate shortener)

**What to build:** The duplicate Serverless URL Shortener project and feed post are removed. Trimly URL Shortener is the single URL-shortener project, owns the photo set in Projects and Feeds, reflects the CV project stack, and is never labeled Case study.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

- [x] Five projects remain (demoexam, Trimly, News Aggregator, askmydoc, Mershy OS); no Serverless URL Shortener entry or feed post exists.
- [x] Trimly's card and detail use the url-shortener photos; its feed post is a photo carousel with the Trimly caption/tags.
- [x] Trimly's description, overview, highlights, architecture, and technologies describe the CV project (React, Vite, Supabase, QR/analytics, Docker, Caddy, GitHub Actions/GHCR) with no leftover AWS serverless detail text.
- [x] Trimly's status is In progress while no live URL exists (Live only with a verified live URL), never Case study.
- [x] Deep links to the deleted ids fall back to their app defaults without errors.
- [x] Content contract and affected tests updated for the five-project, six-post set.
- [x] Spec: `.scratch/os-portfolio-window-media/spec.md`.

## Comments

Done. The duplicate Serverless URL Shortener project and feed post are deleted; five projects remain (demoexam, Trimly, News Aggregator, askmydoc, Mershy OS) and six feed posts. Trimly is the single URL-shortener project/post, owns the url-shortener photo set (`/assets/feeds/trimly/`, directory name unchanged per spec), and its copy describes the CV stack (React, Vite, Supabase with row-level security, QR codes/click analytics, Docker, Caddy HTTPS, GitHub Actions to GHCR) with no leftover AWS serverless text. No live/GitHub URL is invented; Trimly resolves to In progress. Stale deep links to the deleted ids fall back to app defaults. Note: the slide artwork itself still contains legacy “SERVERLESS URL SHORTENER” lettering inside the owner's photos; renaming the photo set is out of scope in the spec.
