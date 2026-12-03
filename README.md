# AlgarvianRoots v2

Static Astro site for [algarvianroots.com](https://algarvianroots.com), reading the same Firestore/Storage
content that editors manage in `../algarvianroots-cms` (FireCMS schemas in `src/schemas`).
It is a drop-in replacement for v1 (`../algarvianroots`): same URLs, same data, en + pt + de.

## Run

```sh
npm install
cp .env.example .env   # fill in the PUBLIC_* Firebase keys (same values as v1 on Netlify)
npm run dev            # http://localhost:4321
npm run build          # astro check + static build into dist/
npm run preview
```

Without `PUBLIC_PROJECT_ID` the site builds from demo fixtures (`src/lib/cms/fixtures.ts`) so the design
can be worked on offline. The build logs a warning when that happens.

## How it fits together

| Path | What |
| --- | --- |
| `src/lib/cms/` | Build-time data layer. `index.ts` is the only import for pages; `firestore.ts` resolves storage paths, icon references and locale subcollections (falling back to English), cached once per build. |
| `src/i18n/` | Locales (`config.ts`), path helpers (`paths.ts`) and UI strings (`ui.ts`). CMS text comes localized from Firestore; everything else lives in `ui.ts`. |
| `src/pages/[...locale]/` | One file per route; English has no prefix, Portuguese and German live under `/pt` and `/de`. |
| `src/components/` | `.astro` components only — no framework runtime is shipped. |
| `src/scripts/app.ts` | All client behaviour (~2 KB gz): dialogs, booking, lightbox, rails, tabs, filters, reveal, recently viewed. Uses event delegation so it survives View Transition navigation. |
| `src/lib/theme.ts` | Maps the CMS `color` enum to `--accent*` CSS variables per course/offer. |

### Booking

Any element with `data-book` opens the Pluralo booking dialog; `data-book="<pluralo_id>"` books a specific
experience. The iframe only loads when the dialog is first opened. Course pages follow v1's rule: Pluralo when
`show_pluralo` and `pluralo_id` are set, WhatsApp when `show_whatsapp` is set or as the fallback.

### Adding a language

The CMS also supports `es`. Add the locale to `src/i18n/config.ts`, `astro.config.mjs`
(`i18n.locales` and the sitemap map) and a dictionary in `src/i18n/ui.ts`, a `src/pages/<locale>/404.astro`, the `/<locale>/*` 404
redirect in `netlify.toml` and the prefix regex in `src/scripts/app.ts` (recently viewed). Content missing in Firestore
falls back to English.

## Deploy (Netlify)

`netlify.toml` keeps v1's redirects and cache headers. On Netlify (`NETLIFY=true`) the Netlify adapter is
enabled with its Image CDN turned off: images are resized at build time with sharp (locally too), so only the
resized copies are published and the original Firebase files never appear in the HTML. The first build after a
cache clear takes a few minutes longer while the photos are downloaded and resized.
Set the six `PUBLIC_*` env vars in the site settings. Like v1 this is a static build, so published CMS
changes appear after the next deploy (reuse v1's build hook if it has one).
