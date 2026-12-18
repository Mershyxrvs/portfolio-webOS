# Owner-supplied assets

Everything here is optional until you supply it: the site renders an honest fallback (composed cover, Case study badge, no dead link) and never invents a URL, screenshot, or count. Supply a value and the matching UI appears with no component changes.

## 1. demoexam screenshot and links

Edit the `demoexam` entry in `src/content/content.ts`:

| Field | Supply | What changes |
|---|---|---|
| `thumbnailPath` | A screenshot under `public/assets/` (e.g. `/assets/demoexam.png`) | The card and detail cover use the real image instead of the composed architecture cover. |
| `githubUrl` | The repository URL (absolute `https://…`) | A GitHub action appears on the card and in the detail footer, behind the usual confirmation popover. |
| `liveUrl` | The deployed site URL (absolute `https://…`) | A Live demo action appears; the badge can become **Live** once you also set `status: 'live'`. |

The badge stays **Case study** until `status` is `live` *and* `liveUrl` is a well-formed URL. A declared `live` status without a URL is displayed as Case study, so status is never faked.

## 2. Per-project covers

Add `thumbnailPath` to any project entry. Without it the project composes an architecture/topic cover from its own steps and technologies.

## 3. Per-post covers

A feed post's `cover` is one of:

```ts
{ kind: 'image', src: '/assets/your-photo.jpg' } // supplied real image
{ kind: 'topic', title: 'Terraform on floci', subtitle: 'one apply' } // composed fallback
```

Image files must exist under `public/assets/`; a missing optional cover is simply not referenced.

## 4. Fixed-path files

Replace the file at the same path and nothing else changes:

- `public/assets/resume.pdf` — served by every Download Résumé action (must remain a real PDF).
- `public/assets/favicon.svg` — browser tab icon (also repoint `identity.faviconPath` if you change the name).

## Contract

`npm test` validates every referenced asset path and every supplied URL. Intentionally absent optional fields (no live URL, no cover image) are skipped, so the contract fails only on a typo or a broken reference.
