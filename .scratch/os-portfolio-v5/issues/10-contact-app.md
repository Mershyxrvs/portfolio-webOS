# 10: Contact app v5

**What to build:** Contact shows direct Email, GitHub, and LinkedIn shortcut buttons above the message form. The form keeps its validation and never loses a message: it posts to the configured endpoint when present and otherwise opens a pre-addressed mail draft. The layout respects the dock safe area.

Blocked by: 01 (Identity & content truth), 03 (Liquid Glass visual system + shell chrome)

Status: resolved

- [ ] Email, GitHub, and LinkedIn shortcut buttons appear above the form; GitHub/LinkedIn use the external-link confirmation.
- [ ] The form includes name, email, subject, and message with a character counter and inline validation.
- [ ] With no endpoint configured, submitting opens a mail draft addressed to Mershy; with an endpoint configured it posts to it.
- [ ] Success, failure, and mailto-fallback statuses are announced accessibly.
- [ ] The Send button is never covered by the dock at desktop or mobile sizes.
- [ ] Spec: `.scratch/os-portfolio-v5/spec.md`.

## Comments

- 2026-12-18: Implemented and merged into `integration/os-portfolio-v5` (commit 26df34b). Review fixes landed in `ec40b45`. Full suite green (525 tests), production build passing.
