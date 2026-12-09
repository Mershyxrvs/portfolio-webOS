# 08: Verification, README, and release readiness

**What to build:** The release gate. Runs the full smoke pass from the spec (load → boot → About Me auto-open → open each of the six apps → minimize/restore → maximize/restore → theme toggle → mobile viewport → résumé download → contact fallback), ensures all test suites and the production build are green, and writes the README: how to run locally, deploy to free static hosting (Vercel), swap in real content/assets/wallpaper (fixed paths, no code), activate the contact form endpoint after a free signup, and the documented v2 wishlist. Also hands off the owner asset checklist (real name/photo/résumé/projects/certs/feed photos/socials/email, optional domain).

**Blocked by:** 02, 03, 04, 05, 06, 07

**Status:** resolved

- [ ] Full smoke gate passes on desktop and phone viewports in both themes
- [ ] All automated suites (window-manager behavior, content contract, theme/contact fallback) pass; production build is clean
- [ ] Résumé PDF download verified end-to-end; contact mailto fallback produces a correct message
- [ ] README covers: local run, static deploy steps, content/asset/wallpaper swap instructions, form-endpoint activation, v2 wishlist
- [ ] Owner handoff checklist delivered (assets to supply later, optional Formspree signup and custom domain)
- [ ] No open spec user story is unimplemented or unverified; any gap is explicitly reported rather than silently dropped

## Comments

- Resolved: implemented in commit `54e7e4d`, merged to `integration/os-portfolio` in `f17fd44` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
