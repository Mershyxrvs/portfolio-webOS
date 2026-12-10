# 05: Terminal ASCII "MERSHY" banner & neofetch identity

**What to build:** Fresh terminal sessions open with a block-letter ASCII **MERSHY** banner (content copy) followed by neofetch-style identity lines: `mershy@bangkok`, OS (PortfolioOS web), Host (Bangkok, Thailand), Kernel (liquid-glass), Shell (mershy-sh), DE (Liquid Glass + wobbly motion), Uptime (real elapsed session time), Stack (Terraform · AWS · Docker · CI/CD), Role (Junior DevOps / Cloud Engineer). `neofetch` reprints banner + info with uptime recomputed. The prompt becomes `mershy@bangkok:~$` everywhere (copy-driven). The banner scales to narrow/mobile terminal widths without causing horizontal document overflow (contained terminal-internal scrolling if needed). Existing commands and session persistence semantics are unchanged.

**Blocked by:** 01 (real identity content)

**Status:** ready-for-agent

- [ ] Fresh terminal session prints the ASCII banner then the neofetch identity lines; reopening after close starts a fresh session with the banner again; minimize/restore does not reprint it
- [ ] `neofetch` reprints banner + lines with uptime recomputed from session start (mocked-time tests: 0s, minutes boundary formatting)
- [ ] Prompt renders `mershy@bangkok:~$` in terminal window and sheet; all banner/neofetch strings come from content copy
- [ ] On narrow widths the banner scales/clamps without horizontal page overflow (structure-level assertion + existing overflow guards green)
- [ ] All v2/v3 terminal commands, history, completion, and alias behavior unchanged; all suites green
