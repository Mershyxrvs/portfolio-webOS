# 03: Resume and Contact windows

**What to build:** Two folder apps rendered from the content module. Resume opens as a document-style window presenting the owner's résumé sections (summary, experience, education, skills) with a prominent Download PDF button that downloads a real (placeholder) PDF. Contact opens with social/email shortcut buttons and a validated message form (name, email, message): when a form-service endpoint is configured in the content module, submission posts to it; when unconfigured, submission composes a pre-addressed mailto message so nothing is silently lost.

**Blocked by:** 01 (Desktop tracer bullet)

**Status:** resolved

- [ ] Resume window renders résumé sections from the content module in a document-style layout
- [ ] Download PDF button downloads an actual PDF file (placeholder asset acceptable)
- [ ] Contact window shows social/email shortcuts from the content module
- [ ] Form validates name/email/message client-side with visible error states and no submission on invalid input
- [ ] With no endpoint configured, submitting composes a correct mailto (recipient from content module, subject/body prefilled)
- [ ] With an endpoint configured in the content module, submitting posts the form there and shows success/failure feedback
- [ ] Tests cover both submission paths; content-contract checks cover résumé/contact data and pass

## Comments

- Resolved: implemented in commit `d3238e8`, merged to `integration/os-portfolio` in `15fe20d` (116/116 tests + clean build on final tip `043d752`, including code-review fixes `ee91a9f`).
