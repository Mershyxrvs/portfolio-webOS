# 01: Real identity content migration (Mershy)

**What to build:** Replace every placeholder identity datum with the owner's real details in the single content module, so all existing surfaces (About, Experience, Projects + detail, Feeds, Contact, terminal data lines, boot/shutdown copy where name-bearing) present one coherent person: Mershy, Junior DevOps / Cloud Engineer, Bangkok, iforgetmyemail001@gmail.com. Includes the bio paragraph, grouped skills (Cloud; IaC & CI/CD; Containers & OS; Monitoring; Languages; Concepts), languages (Burmese native, English proficient, Japanese N4), the Infinity Digital (flyqm.com) DevOps Intern experience (Jan–Apr 2026) with its four bullets, Rangsit University ICT education (2026), certifications (AWS Certified Cloud Practitioner — in progress, no verify link; Oracle OCI Generative AI Associate 2025), and four authored projects with v3 detail content distilled from the owner's descriptions (Serverless URL Shortener, News Aggregator, askmydoc, Portfolio site). Feed posts are re-captioned to DevOps activities with 2026 dates. GitHub/LinkedIn and per-project URLs remain absent/placeholder-flagged (owner supplies later; existing unavailable-popover paths cover project links); the downloadable résumé PDF binary is unchanged and flagged in the README.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Identity (name, title, location, email, bio, avatar initials) drives About header, Contact mailto recipient, terminal personal-data lines, and any name-bearing copy — no "Alex Morgan"/placeholder email remains in the UI
- [x] Skills render grouped in About (and consistently in Experience) from one single source; Languages section shows Burmese/English/Japanese N4
- [x] Experience shows the flyqm.com internship timeline with all four bullets, Rangsit ICT education, and both certifications (AWS marked in progress with no verify action; OCI 2025 earned)
- [x] Four projects exist with authored overview/highlights/architecture/tech detail; View Live/GitHub buttons behave per existing popover rules (missing URL → unavailable popover)
- [x] Feed posts carry DevOps-themed captions/dates with base likes intact; like/share/pagination behavior unchanged
- [x] Content-contract tests updated/extended (identity fields, grouped skills shape, in-progress cert shape, project detail presence, languages); superseded placeholder assertions updated explicitly; all suites green

## Comments

- Resolved: implemented in commit `cf391aa`, merged to `integration/os-portfolio` in `2652fac` (408/408 tests + clean build on final tip `3db1d43`, including v4 code-review fixes `b41c13a`).
