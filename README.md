# gimpplugins

Community directory of free and open source plugins, GEGL filters, Script-Fu/Python scripts, brush packs, and themes for GIMP 2.10 and 3.x.

## Structure

- `data/plugins.json` — single source of truth for all extensions (verified fields only: license, OS support, plugin type, version compatibility, direct upstream links).
- `data/categories.json` — category definitions and icons.
- `src/styles.css` — theme-aware dark/light matte stylesheet with lightweight frosted glass navbar and hover-only hero dot glow.
- `src/app.js` — client-side interactivity (search, filters, sorting, local `localStorage` bookmarks, dynamic OS install path helper).
- `src/shared.mjs` — HTML and install helpers shared by the generator and browser.
- `scripts/validate.mjs` — strict schema validator (no duplicate slugs/tags, no placeholder stats/ratings, valid URLs/dates).
- `scripts/build.mjs` — zero-dependency static site generator producing `dist/` with real crawlable HTML for every route, hashed assets, `sitemap.xml`, `robots.txt`, `404.html`, `site.webmanifest`, `_headers`, and `_redirects`.
- `scripts/preview.mjs` — local HTTP server for testing `dist/`.
- `gimpplugins.html` — standalone single-file preview kept in the repo root.

## Commands

Requires Node.js >= 20 (zero external dependencies):

```bash
npm run validate   # Check data/categories.json & data/plugins.json schema
npm run build      # Validate and generate production static site in dist/
npm run preview    # Serve dist/ at http://127.0.0.1:4173/
```

## Generated routes (`dist/`)

- `/` — Landing page
- `/extensions/` — Full directory with search, `3.x` / `2.10` / `GEGL` filters, and sorting
- `/extensions/gimp-3/` and `/extensions/gimp-2-10/` — Compatibility collections and release guidance
- `/categories/<slug>/` — 12 category pages
- `/plugins/<slug>/` — 27 extension pages with unique titles, descriptions, canonicals, social metadata, and structured breadcrumbs
- `/guides/install/` — Cross-platform install guide
- `/submit/` — Submission form with a local draft and a pre-filled GitHub issue
- `/sitemap.xml`, `/robots.txt`, `/404.html`, `/_headers`, `/_redirects`, `/data/plugins.json`

## Deployment

The production site uses [Cloudflare Pages](https://gimpplugins.pages.dev/). Build and deploy from the repository root after signing in with Wrangler.

```bash
npm run build
npx wrangler pages deploy dist --project-name gimpplugins --branch main
npm run indexnow
```

Production builds use `https://gimpplugins.com`. To build for a different public origin, set `GIMPPLUGINS_SITE_URL` before building. IndexNow reads the deployed origin from the sitemap.

Deploy the `dist/` directory to any static host:

- **Cloudflare Pages / Netlify**: Build command `npm run build`, output directory `dist`. Both automatically apply `dist/_headers` and `dist/_redirects`.
- **GitHub Pages / Nginx / S3**: Upload the contents of `dist/` and configure `404.html` as the error document.

## Adding an extension

Add an entry to `data/plugins.json` (or open an issue using `.github/ISSUE_TEMPLATE/submit-extension.yml`) and run `npm run build`.
Use text-only listings for GIMP extensions. Link directly to the extension project. For Binary, verify a compiled download and record its URL in `binaryUrl`. Use Source for projects requiring compilation and Python or Script-Fu for scripts. Leave `v` empty unless an upstream citation in `sources` lists the supported values in its `versions` array.

Keep compatibility and installation claims tied to the linked upstream release. The sitemap lists canonical public content pages. Catalog release dates describe the entries and are separate from page modification dates.
