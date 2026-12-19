# 07: Contact split profile and form

**What to build:** Contact matches its design page: a left profile pane (3D avatar, name, role, open-to-work, location, focus, pitch, full-value Email/GitHub/LinkedIn rows, availability) and a right form (name, email, subject, message, counters, Send). It stacks on mobile, and the form keeps validation plus the endpoint-or-mailto fallback.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] The left pane shows the 3D avatar, identity, open-to-work, location, pitch, and stacked shortcut rows with untruncated values.
- [ ] Email opens directly; GitHub/LinkedIn go through the external-link confirmation.
- [ ] The form has name, email, subject, and message with accessible counters and inline validation.
- [ ] With no endpoint, submitting opens a pre-addressed mail draft; with an endpoint, it posts. Success, failure, and mailto statuses are announced.
- [ ] The panes stack on mobile and the Send button is never under the dock.
- [ ] No placeholder handles or mockup-only response-time claims are copied.
- [ ] Spec: `.scratch/os-portfolio-v5-parity/spec.md`.

## Comments

- 2026-12-19: Implemented and merged into `integration/os-portfolio-v5-parity`. Two-axis review fixes landed in `5d6096a`. Full suite green (595 tests), production build passing.
