# GIMP Plugins

[![Validate & Build](https://github.com/sailin0037/gimp-plugins/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/sailin0037/gimp-plugins/actions/workflows/ci.yml)

[**Browse the directory**](https://gimpplugins.com/extensions/) · [Installation guide](https://gimpplugins.com/install/) · [Submit an extension](https://gimpplugins.com/submit/) · [Report an error or request removal](https://github.com/sailin0037/gimp-plugins/issues/new)

GIMP Plugins is an independent community directory of free and open source GIMP plug-ins, GEGL filters, scripts, brushes, and themes. Each listing credits the author, identifies the license, and links to the upstream project for downloads and installation instructions.

## Find an extension

- [Compare plugin compatibility](https://gimpplugins.com/compatibility/) across GIMP 2.10, 3.0 and 3.2, or browse [GIMP 3.2 downloads](https://gimpplugins.com/extensions/gimp-3-2/).
- Browse the [GIMP 3.x](https://gimpplugins.com/extensions/gimp-3/) and [GIMP 2.10](https://gimpplugins.com/extensions/gimp-2-10/) collections or search by name, author, or task.
- Check the listing for supported platforms, release notes, and installation paths for Windows, macOS, and Linux. **Compatibility unverified** means the directory lacks an explicit upstream version statement.
- Save extensions in your browser. Bookmarks stay on that device and require no account.

## Contribute

**Suggest an extension.** Use the [submission form](https://gimpplugins.com/submit/) or [GitHub issue template](https://github.com/sailin0037/gimp-plugins/issues/new?template=submit-extension.yml). Include the official project URL, author, license, and a link to any documented GIMP requirements. The website prepares a draft for you to review and submit on GitHub.

**Correct or remove a listing.** Select **Report issue** on a card to open a GitHub issue with the listing and upstream links filled in. Describe the correction or request removal. For a metadata change, include a link to the relevant README, release, or manual.

### Edit the catalog

The [upstream release monitor](https://github.com/sailin0037/gimp-plugins/actions/workflows/releases.yml) checks GitHub metadata and download links daily at 06:17 UTC. The run summary lists stable releases, archived repositories, license differences, and packages that differ from the catalog. Run `python scripts/check-releases.py` locally with Python 3.9 or later. Set `GH_TOKEN` in your environment if you hit GitHub's unauthenticated rate limit. Confirm version requirements and packages before updating a listing. Maintainers can link to their listing from a project README with `[GIMP compatibility and installation](https://gimpplugins.com/plugins/YOUR-SLUG/)`.

1. Add or update the entry in [data/plugins.json](data/plugins.json). Use a category ID from [data/categories.json](data/categories.json). Keep existing slugs stable so bookmarked links continue to work.
2. Link to the GIMP extension itself. For a standalone application with a GIMP integration, list the dedicated plug-in. Keep cards text-only.
3. Choose the format and record evidence for compatibility. Use [G’MIC-Qt](https://gimpplugins.com/plugins/gmic-plugin/) as an example of a listing with both a compiled download and version sources.
4. Run `npm run build`, preview the listing and its category, then open a pull request. GitHub Actions validates the catalog and builds the site.

| Field | What to record |
| --- | --- |
| `url` and `dlUrl` | The official project and its download, source, or manual page |
| `kind` | `Binary` for a verified compiled download, `Source` for a project requiring compilation, or the specific format such as `Python`, `Script-Fu`, or `GEGL` |
| `binaryUrl` | A direct upstream compiled asset URL for a `Binary` listing |
| `v` and `sources` | Each version in `v` needs a source with a label, URL, and matching `versions` entry. Use `"v": []` when support is unverified. |
| `upd` | The upstream release date in `YYYY-MM-DD` format |

### Add a compatibility result

Open `data/compatibility/<slug>.json`, or create it with `slug` and an empty `tested` array. Add one entry to `tested` after running the plug-in on that setup. Record the release, exact GIMP version, OS, test date, and what happened. The listing displays each dated entry as **Tested by us**. This example shows the format.

```json
{
  "release": "1.2.10",
  "gimp": "3.2.8",
  "os": "Windows 11 x64",
  "date": "YYYY-MM-DD",
  "result": "Batch Convert opened and exported both sample images as JPEG."
}
```

Put linked upstream documentation and community reports in `evidence` with `type` set to `upstream` or `community` and a `source` URL. The optional `install`, `workflow`, and `knownIssues` fields supply the corresponding sections on the listing page.

## Run locally

Use **Node.js 20 or newer** with npm. The build uses Node’s standard library and needs no package installation.

```sh
git clone https://github.com/sailin0037/gimp-plugins.git
cd gimp-plugins
npm run build
npm run preview
```

Open [localhost:4173](http://127.0.0.1:4173/). Run `npm run build` again after edits and refresh the page. For a quick catalog check, run `npm run validate`.

### Where to make changes

| Location | Purpose |
| --- | --- |
| [scripts/build.mjs](scripts/build.mjs) | Generates HTML, hashed assets, structured data, sitemap, headers, and redirects in `dist/` |
| [scripts/validate.mjs](scripts/validate.mjs) | Checks identifiers, links, tags, dates, and evidence fields |
| [src/shared.mjs](src/shared.mjs) | Renders cards and install paths for both the build and browser |
| [src/app.js](src/app.js) | Handles search, filters, bookmarks, themes, and navigation |
| [src/submit.js](src/submit.js) | Handles submission drafts and screenshot previews on the submission page |
| [src/styles.css](src/styles.css) | Defines the responsive layout and light and dark themes |
| [gimpplugins.html](gimpplugins.html) | Separate standalone preview with embedded catalog data and styles |

Edit the source files directly. The build replaces `dist/` each time. The standalone preview is maintained separately.

## Deploy to Cloudflare Pages

Maintainers publish the contents of `dist/` after signing in to the Cloudflare account that owns the Pages project. Pushing to `main` runs the build checks. The production deployment uses Wrangler.

```sh
npm run build
npx wrangler pages deploy dist --project-name gimpplugins --branch main
```

Once the [live sitemap](https://gimpplugins.com/sitemap.xml) matches the build, run `npm run indexnow`. The script verifies the deployed sitemap and key before submitting URLs.

Update `data/sitemap-lastmod.json` with the publication date when a canonical page gets a meaningful content, compatibility, or download change. Leave out a date when the last substantive edit is unknown. Builds check that each sitemap URL has distinct main content, allows indexing, declares its own canonical URL and is reachable from the homepage within three links.

For a fork, set `GIMPPLUGINS_SITE_URL` to your HTTPS origin before building. Update the GitHub issue destination in [src/shared.mjs](src/shared.mjs) and use your own hosting project.

## Credits

GIMP Plugins is independent of the GIMP project and the listed authors. Each extension is distributed under its upstream license. The site bundles [Inter under the SIL Open Font License](fonts/Inter-LICENSE.txt).
