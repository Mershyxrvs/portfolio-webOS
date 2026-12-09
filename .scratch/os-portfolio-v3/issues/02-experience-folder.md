# 02: Experience folder (Résumé + Certifications merge)

**What to build:** Résumé and Certifications merge into one Experience app. Its window is a single professional scrolling document: sticky header with title and Download PDF button (existing PDF asset), an experience timeline (role, organization, period, highlights) connected by a vertical line, education cards, a certifications grid (issuer, title, date, verify link), and skills chips single-sourced from profile skills. The registry replaces the two old entries with Experience; desktop entry becomes a folder (final icon styling lands in ticket 05). Spotlight and all other registries render Experience only. The terminal accepts `open resume` and `open certifications` (and their `close` forms) as aliases that land on Experience, and `help` reflects the alias. Content migration is additive — existing résumé/certification data shapes are preserved under the Experience umbrella.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Experience window renders timeline, education, certifications, and skills entirely from content data; Download PDF button downloads the existing résumé PDF
- [ ] Desktop, dock, Spotlight, overview, and mobile grid show Experience; the old Résumé and Certifications entries no longer appear anywhere
- [ ] `open resume` / `open certifications` / `close resume` in the terminal resolve to Experience; `open experience` works; unknown names still error helpfully
- [ ] Empty sections (e.g. no certifications) render gracefully without layout breakage
- [ ] Content-contract tests cover the migrated Experience data (unique ids, required fields, ISO dates, PDF magic/asset existence)
- [ ] Full window-manager behavior (drag, minimize/restore, maximize, focus, genie/fade paths) works for Experience; superseded six/seven-app assertions updated explicitly; all suites green
