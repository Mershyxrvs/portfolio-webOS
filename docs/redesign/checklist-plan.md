# Mershy OS — Full Redesign Checklist Plan

Portfolio: Mershy — Junior DevOps / Cloud Engineer (React + Vite + TypeScript + Tailwind, localhost:5173)
Status: redesign pictures only, no code built yet. This plan consolidates every decision locked on 2026-12-18.
Rule zero: **modify and repolish, do not rebuild.** Recruiters for Junior DevOps/Cloud roles first, learning-in-public second.

## Reference pictures (final direction)

- Homepage (Lucide glyphs in glass tiles, GitHub/LinkedIn apps, confirm dialog): `workspace/imagine_media/media-generation-edit-homepage-to-final-build-l-0-b11b0926-ed3a-421f-951e-5489c24e24c6.webp`
- Projects app: `workspace/imagine_media/media-generation-mershy-os-projects-app-window-0-e08dad19-7fc1-45d9-9358-6f3039f16f87.webp`
- Feeds infinite scroll: `workspace/imagine_media/media-generation-mershy-os-feeds-app-infinite-s-0-9ba1b2cf-6cbf-4673-87fc-19c5a8954a31.webp`
- Experience app: `workspace/imagine_media/media-generation-mershy-os-experience-app-windo-0-3b516fc3-5831-4c21-b63c-f63fd436cd00.webp`
- Contact app: `workspace/imagine_media/media-generation-mershy-os-contact-app-window-c-0-47209814-6cd5-4623-8b28-0d36eddaaa25.webp`
- Mobile responsive set (same wallpaper/content/features, layout only): lock+home `...-responsive-mobile-version-of-e-0-916c2833-6c13-4488-8095-b151462752f1.webp`, projects `...-2e161607-35d0-4f7e-9560-004164692563.webp`, feeds+about `...-226960ee-57f1-49b0-854a-78bb3aab6ad9.webp`, experience+contact+terminal `...-b676fd33-64a8-4894-941a-d57aeb1f913b.webp`
- Wallpaper day/night artwork and lock screen: see 2026-12-18 landscape set.

Known mock flaws — do not copy into build: menu bar invented Finder/File/Edit and wrong date; demoexam card tags in one mock say Next.js/Tailwind (real stack: Vanilla JS / Express / PostgreSQL); one Projects mock split "Portfolio & DevOps Practice Site" into two cards / said 6 projects (real total: 5 with demoexam).

## 1. Locked decisions

- [ ] Lock screen kept but redesigned: big clock/date, Mershy identity, "Open to Junior DevOps roles · Bangkok", motto "Build anyway.", Unlock + "Skip to projects" recruiter fast path.
- [ ] Desktop recruiter widget (small, glass): name/role/location, one-line pitch, View Projects / Download Résumé / Contact, currently-learning/latest-project line.
- [ ] About Me app opens by default after unlock; widget sits beside it, never replaces it.
- [ ] Mershy branding everywhere, avatar "M". Replace all placeholders: `alex-morgan` GitHub/LinkedIn, `@alexmorgan_dev`, `iforgetmyemail001@gmail.com`, "AM" avatar. Real handles/email still to be supplied by Misha.
- [ ] demoexam is flagship project #1 with real neo-brutalist screenshot cover; 5 projects total (demoexam, Serverless URL Shortener, News Aggregator, askmydoc, Portfolio & DevOps Practice Site last).
- [ ] Projects: filter chips (All / AWS / DevOps / AI), honest status badges (Live / In progress / Case study), architecture-diagram covers instead of generic gradient "Project" placeholders.
- [ ] Island shows "Currently learning / Latest project" instead of only weather/calendar.
- [ ] Terminal: add `demoexam` command, update `projects` and `socials` output to real data.
- [ ] Contact: direct Email / GitHub / LinkedIn buttons above the form; form stays as backup.
- [ ] Deep links for recruiters and sharing, e.g. `?app=projects&project=demoexam`, `?app=feeds&post=demoexam-launch`. Shared link opens Mershy OS straight to that app/post.

## 2. Visual system — clear Liquid Glass over live landscape

- [ ] Clear transparent refractive Liquid Glass (not frosted/milky): bright edge highlights, inner glow, subtle iridescent accents, glossy pill buttons/toggles.
- [ ] Stronger frost/scrim only behind long body text so recruiters can read; verify text contrast ≥ 4.5:1 over the brightest wallpaper areas, day and night.
- [ ] Subtle demoexam neo-brutalist hard-shadow accents on cards/buttons so portfolio + demoexam feel like one family. Do not soften demoexam itself.
- [ ] One depth strategy, consistent corner radius/shadow scale, traffic lights, running dots in dock, dock never overlaps window content (fix current Contact Send-button overlap and maximized-Projects clipping behind Island).

## 3. Wallpaper — original live landscape

- [ ] Original recreation only: green alpine meadow, mountains, empty desk + chair + laptop on a grass hill right-of-center, flowers foreground, sky upper third. Mindloop/motionsites and poster photos are inspiration for depth/composition only — never copy artwork or text. No giant wallpaper text.
- [ ] Day version (morning) + night version (dusk, stars, desk-lamp glow), same composition.
- [ ] Layered parallax: sky / clouds / mountains / meadow / desk / foreground flowers move a few px at different speeds with mouse; clouds drift slowly. No video wallpaper, no WebGL rebuild.
- [ ] Performance budget: compressed WebP layers, total ~1.5MB; pause on hidden tab and `prefers-reduced-motion`; static fallback on mobile/low-power.
- [ ] **Same wallpaper on mobile** — portrait center-crop of the same asset, day + night. Nothing changed.

## 4. Icons — charming, licensed, not copied

- [ ] shadcn/ui components + Lucide icons (ISC) for app glyphs in glass tiles; Simple Icons only for GitHub/LinkedIn brand marks linking to Misha's own profiles.
- [ ] Feeds = original photo/feed-style glyph (Instagram-*like* feeling, not Instagram's logo/gradient camera). Contact = original paper-plane/speech-bubble (message feeling, not Twitter/X branding). Experience/Certifications = trophy. Projects = code brackets. Terminal = dark prompt. About = person.
- [ ] Alternative if Lucide feels too plain in glass: Phosphor duotone (MIT) or Tabler (MIT) — pick one set, do not mix.
- [ ] GitHub and LinkedIn are desktop + dock apps. Clicking shows clear-glass confirmation first: "Open GitHub? Are you sure you want to follow this link?" Cancel / Open link. Same for LinkedIn and any external redirect.

## 5. Feeds — infinite scroll, like, share link

- [ ] Single-column infinite scroll inside the Feeds window: activities, guides, project posts; filters All / Activities / Guides / Projects.
- [ ] Post card: 3D avatar, cover (real screenshot/diagram, no "Feed" placeholders), caption, tags, date, Like heart + count, Share, bookmark.
- [ ] Share = copy link only, "Link copied" toast; every post has a shareable deep link (see §1).
- [ ] Likes start localStorage-only; real shared counts need a backend later — label honestly, never fake counts.
- [ ] Loading state ("Loading more..."), next post peeking below, end-of-feed state, empty-filter state, keyboard/screen-reader reachable posts.
- [ ] demoexam launch post on top.

## 6. Mobile — responsive only, nothing added

- [ ] **Mobile = desktop responsive. Same wallpaper, same content, same features, no mobile-only additions.** Only layout stacks: one app full-screen sheet at a time, bottom dock nav, big tap targets.
- [ ] Every desktop page gets a mobile layout: lock screen, homepage/widget/About, Projects, demoexam detail, Feeds, About Me, Experience, Contact, Terminal.
- [ ] Static wallpaper fallback for performance is the one allowed mobile difference (same image, no parallax).
- [ ] Verify at real phone widths; current fixed-size windows/dock behavior on mobile is unverified.

## 7. Content fixes (P0 before polish)

- [ ] Real identity/handles/email everywhere (see §1); résumé PDF current and downloadable.
- [ ] Real covers for every project and feed post; no generic gradient placeholders.
- [ ] Real View Live / GitHub links, or honest "Case study" status — no dead "Link unavailable" as the final state for flagship demoexam (link visual documentation until demoexam is deployed).
- [ ] demoexam entry copy: timed AWS mock exams, shuffled questions, autosave/resume, category breakdown, admin question-bank UI; tags Vanilla JS · Express · PostgreSQL · Docker · GitHub Actions · Caddy.

## 8. Accessibility & states

- [ ] Focus visible on glass, modal/dialog focus trap (external-link confirm), Escape closes, aria labels on icon-only dock/desktop apps, alt text on covers/feed images.
- [ ] Every interactive element: hover, focus, active, disabled states; windows: open/close/minimize/maximize without dock overlap.
- [ ] Reduced-motion: no parallax, no unlock/window animation beyond fade. 200% zoom: no clipped headings or covered buttons.

## 9. Build order

1. Identity/content fixes (§7) + deep-link routing (§1) — recruiter value first, zero visual risk.
2. Wallpaper asset + parallax layers + day/night (§3), glass tokens/scrim (§2).
3. Desktop shell: lock screen, widget, dock/desktop icons incl. GitHub/LinkedIn confirm (§4), About default-open.
4. Apps: Projects + demoexam detail, Feeds infinite scroll (§5), Experience, Contact, Terminal, Island.
5. Mobile responsive pass (§6) — parity checklist against desktop, feature by feature.
6. Accessibility/states/performance QA (§8), then UX audit with installed skills before calling it done.

## 10. Final QA gate

- [ ] 30-second recruiter test: name, role, best project, résumé, contact — without hunting.
- [ ] Fresh visit: lock → Unlock → widget + About open; Skip to projects lands on Projects with demoexam first.
- [ ] Every external link asks confirmation; Cancel stays, Open link goes to Misha's real profile.
- [ ] Feed scrolls infinitely, like persists locally, share copies a link that reopens that exact post.
- [ ] Mobile shows the same wallpaper/content/features as desktop — diff the two, feature list identical.
- [ ] No placeholder identity, covers, or dead links anywhere; contrast and reduced-motion checks pass; wallpaper within budget.
