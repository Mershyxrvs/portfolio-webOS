# 03: Lock focus visibility, evidence, and tracker hygiene

**What to build:** The button-free lock screen is correct and honestly documented: its focus outline shows on mount, the verification notes describe the shipped lock with fresh captures, and the completed lock tickets use canonical tracker state.

**Blocked by:** None (can start immediately)

Status: ready-for-human

- [x] The lock surface shows a visible focus outline whenever focused, including the initial programmatic focus on mount; Enter/Space and click still unlock.
- [x] Fresh desktop (day/night) and mobile screenshots of the current button-free lock are captured and the verification notes are rewritten to match (no Unlock/Skip button claims).
- [x] Both completed lock tickets use the canonical `ready-for-human` status, checked acceptance boxes, and a brief outcome note.
- [x] No fake Wi-Fi/battery chrome is introduced.
- [x] Lock tests assert the outline-on-focus behaviour and the absence of action buttons.
- [x] Spec: `.scratch/os-portfolio-final-fixes/spec.md`.

## Comments

- Shipped in ca90e03: Lock focus/evidence hygiene landed: the button-free lock surface shows its focus outline on mount focus (Enter/Space/click still unlock, no action buttons), fresh day/night + mobile lock screenshots were captured and the verification notes rewritten to match (no Unlock/Skip claims), lock tickets closed with canonical tracker state, no fake Wi-Fi/battery chrome; tests assert outline-on-focus and absence of action buttons.
