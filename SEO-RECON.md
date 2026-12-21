# SEO and Google AI recon

## Build and production checks

- The site is a static Node build. `npm run build` passes and produces 95 HTML files, 93 sitemap URLs and 93 parseable JSON-LD documents.
- Every generated page has one H1. Page titles and descriptions are unique. The generated internal paths resolve locally. `/submit/` and the generated 404 template have no canonical. The 93 sitemap pages declare self-referencing canonicals.
- The 26 HTML alternate destinations return HTTP 200 and the generated clusters are reciprocal. The Dutch and Polish hubs currently have one page each and are indexable.
- The generated sitemap is a single URL set. It contains 27 editorial `lastmod` dates from `data/sitemap-lastmod.json`.
- Every sitemap URL has an inbound internal link. `/install/linux/` has one distinct source page. All other sitemap URLs have at least two. Fourteen of the 32 plugin listings have fewer than three same-category peers.
- The compatibility tracker renders a static table and enables version and OS filters with JavaScript. It currently shows evidence from upstream documentation and catalog tags. There are no structured local test records.

## Implementation order

1. **T1.3–T1.5.** Emit one absolute canonical for every generated HTML page. Keep the temporary Dutch and Polish pages reachable and apply `noindex,follow` until their locale packs are complete. Keep their reciprocal alternates as requested during that phase, with the understanding that Google can only serve those localized URLs once they are eligible for indexing. Split the sitemap by page type and update `scripts/indexnow.mjs` to read both children. Carry forward recorded publication dates as page metadata. Use the relevant source file mtime only as a fallback and preserve source times in CI so a fresh checkout does not make every page appear newly updated. Link the Linux guide from a second relevant page. For sparse categories, use every available sibling and fill the remaining related slots with closely related tools.
2. **T2.1–T2.4.** Create one compatibility record per actual catalog slug. Seed version and platform candidates for review. Start with empty `tested` arrays and an unset `lastVerified` until someone records a real test. Preserve upstream requirements as separately labeled evidence. Add dated test statuses and a report template. Keep the compatibility table available with scripts disabled and implement usable version, OS and status controls in that mode. Add navigation and category links.
3. **Phase 3.** Open ten separate page PRs in the requested order. Write concrete install steps, limitations and alternatives. Use real captures when available and label placeholders explicitly. Use the same example image for a before-and-after pair and document the effect. Keep changes to the nominated listings.
4. **Phase 4.** Handle the eight troubleshooting queries. Expand existing matches such as `/guides/missing-plugins/` so each intent has one canonical destination. Complete Dutch and Polish locale packs before removing their temporary exclusions and including them in the sitemap.
5. **Phase 5.** Add the build checker and CI gate for metadata, links, structured data and sitemap coverage. Follow external redirects when verifying outbound links. Record reviewed exceptions for known dead upstreams and report rate limits separately from confirmed dead links.

## Google Search and AI visibility

Google’s AI search features use its Search index. The pages that can contribute the most original evidence are the compatibility tracker and the top plugin guides with real, dated test results, exact versions, reproducible steps and original screenshots. Check whether the relevant page is indexed and eligible to show a snippet, and review any generative AI inclusion controls available for the Search Console property. Then measure searches such as “GIMP 3.2 plugins” and “GIMP 3 plugin compatibility” in Search Console. The exact query “GIMP plugins” can also be tracked there. The site build cannot establish whether Google has selected a page for an AI response. [Google Search Central guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

Google treats hreflang as a way to connect localized equivalents. Keep the alternates reciprocal and point x-default at the English equivalent for each topic. [Google’s localized versions guidance](https://developers.google.com/search/docs/specialty/international/localized-versions)
