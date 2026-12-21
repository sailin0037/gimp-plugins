import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sitemapChildren } from './sitemap.mjs';
import { checkOutbound, outboundURL } from './check-outbound.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = file => fs.readFileSync(path.join(dist, file), 'utf8');
const locs = xml => Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, loc]) => loc);
const index = locs(read('sitemap.xml'));
const origin = new URL(index[0]).origin;
const sitemap = new Set();
const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };
const decode = value => value.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&apos;', "'")
  .replaceAll('&quot;', '"').replaceAll('&gt;', '>').replaceAll('&lt;', '<');

assert(index.join(' ') === sitemapChildren.map(file => origin + '/' + file).join(' '), 'Unexpected sitemap index entries');
for (const file of sitemapChildren) {
  const xml = read(file);
  const urls = locs(xml);
  const dates = [...xml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)];
  assert(dates.length === urls.length, `Missing lastmod in ${file}`);
  for (const url of urls) {
    assert(!sitemap.has(url), `Duplicate sitemap URL ${url}`);
    assert(new URL(url).pathname.startsWith('/plugins/') === (file === 'sitemap-plugins.xml'), `Wrong sitemap for ${url}`);
    sitemap.add(url);
  }
}

const routes = new Map();
const files = new Set();
for (const entry of fs.readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const relative = path.relative(dist, path.join(entry.parentPath ?? entry.path, entry.name)).split(path.sep).join('/');
  files.add('/' + relative);
  if (!relative.endsWith('.html')) continue;
  routes.set('/' + relative.replace(/(^|\/)index\.html$/, '$1'), read(relative));
}

const inbound = new Map(Array.from(sitemap, url => [url, new Set()]));
const titles = new Set();
const descriptions = new Set();
const alternateSets = new Map();
const outbound = new Set();
const types = new Set(['BreadcrumbList', 'CollectionPage', 'CreativeWork', 'FAQPage', 'Organization', 'TechArticle', 'SoftwareApplication', 'WebPage', 'WebSite']);
const present = value => typeof value === 'string' && value.trim().length > 0;
const publicURL = value => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

function checkSchema(node, url, route) {
  const type = node['@type'];
  const entity = node.mainEntity;
  assert(types.has(type), `Unexpected schema type on ${route}: ${type}`);
  if (type === 'BreadcrumbList') {
    assert(Array.isArray(node.itemListElement) && node.itemListElement.length > 1 &&
      node.itemListElement.every((item, i) => item['@type'] === 'ListItem' && item.position === i + 1 &&
        present(item.name) && publicURL(item.item)), `Invalid breadcrumb schema on ${route}`);
    return;
  }
  assert(present(node.name) && node.url === url, `Invalid ${type} name or URL on ${route}`);
  if (type === 'TechArticle') assert(present(node.headline), `Article headline missing on ${route}`);
  if (type === 'FAQPage') {
    assert(Array.isArray(entity) && entity.length > 0 && entity.every(question =>
      question['@type'] === 'Question' && present(question.name) &&
      question.acceptedAnswer?.['@type'] === 'Answer' && present(question.acceptedAnswer.text)),
    `Invalid question or accepted answer on ${route}`);
  }
  if (entity?.['@type'] === 'ItemList') {
    assert(Array.isArray(entity.itemListElement) && entity.numberOfItems === entity.itemListElement.length &&
      entity.itemListElement.every((item, i) => item['@type'] === 'ListItem' && item.position === i + 1 &&
        present(item.name) && publicURL(item.url)), `Invalid collection schema on ${route}`);
  }
  if (route.startsWith('/plugins/') && type === 'WebPage') {
    assert(['SoftwareApplication', 'CreativeWork'].includes(entity?.['@type']) &&
      present(entity?.name) && present(entity?.description) && publicURL(entity?.url),
    `Invalid plugin entity on ${route}`);
  }
}

for (const [route, html] of routes) {
  const url = origin + route;
  assert([...html.matchAll(/<h1(?:\s|>)/gi)].length === 1, `Expected one h1 on ${route}`);
  for (const [label, pattern, unique] of [
    ['title', /<title>([^<]+)<\/title>/g, titles],
    ['description', /<meta name="description" content="([^"]+)">/g, descriptions],
    ['canonical', /<link rel="canonical" href="([^"]+)">/g, null]
  ]) {
    const values = [...html.matchAll(pattern)].map(([, value]) => decode(value.trim()));
    assert(values.length === 1 && values[0], `Expected one nonempty ${label} on ${route}`);
    if (unique) {
      assert(!unique.has(values[0]), `Duplicate ${label} on ${route}`);
      unique.add(values[0]);
    } else {
      assert(values[0] === url, `Expected a self-referencing canonical on ${route}`);
    }
  }
  const noindex = /<meta name="robots" content="[^"]*\bnoindex\b/i.test(html);
  assert(sitemap.has(url) === !noindex, `Sitemap and robots disagree on ${route}`);
  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)]
    .map(([, lang, href]) => [lang, decode(href)]);
  if (alternates.length) {
    const cluster = new Map(alternates);
    const lang = html.match(/<html lang="([^"]+)"/)?.[1];
    assert(cluster.size === alternates.length && cluster.get(lang) === url, `Invalid hreflang for ${route}`);
    assert(cluster.has('en') && cluster.get('x-default') === cluster.get('en'), `English x-default missing on ${route}`);
    alternateSets.set(url, cluster);
  }

  const schema = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert(noindex || schema.length === 1, `Expected structured data on ${route}`);
  for (const [, json] of schema) {
    try {
      const { '@context': context, '@graph': graph } = JSON.parse(json);
      assert(context === 'https://schema.org' && Array.isArray(graph) && graph.length > 0, `Invalid schema graph on ${route}`);
      for (const node of graph) checkSchema(node, url, route);
    } catch (error) {
      errors.push(`Invalid JSON-LD on ${route}: ${error.message}`);
    }
  }

  for (const [, href, content] of html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const label = decode(content.replace(/<svg\b[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, '').trim());
    assert(!/^click here[.!]?$/i.test(label), `Generic anchor on ${route}`);
    const target = new URL(decode(href), url);
    if (target.origin !== origin) {
      const link = outboundURL(target);
      if (link) outbound.add(link);
      continue;
    }
    const targetPath = decodeURIComponent(target.pathname);
    assert(routes.has(targetPath) || files.has(targetPath), `Unresolved internal link ${href} on ${route}`);
    const destination = origin + target.pathname;
    if (destination !== url) inbound.get(destination)?.add(url);
  }
  for (const [, src] of html.matchAll(/<(?:img|script|source)\b[^>]*\ssrc="([^"]+)"/gi)) {
    const target = new URL(decode(src), url);
    if (target.origin === origin) assert(files.has(decodeURIComponent(target.pathname)), `Unresolved internal resource ${src} on ${route}`);
  }
  if (route.startsWith('/plugins/')) {
    assert(html.includes('id="compatibility"'), `Compatibility table missing on ${route}`);
    const related = html.match(/<section class="related-plugins"><h2>Related<\/h2>([\s\S]+?)<\/section>/)?.[1] || '';
    const links = Array.from(related.matchAll(/<a href="([^"]+)"/g), ([, href]) => href);
    assert(new Set(links).size === 5 && links.filter(href => href.startsWith('/plugins/')).length === 3,
      `Expected three related listings and two guides on ${route}`);
  }
}
for (const [url, cluster] of alternateSets) {
  const expected = JSON.stringify([...cluster].sort());
  for (const other of new Set(cluster.values())) {
    const reciprocal = alternateSets.get(other);
    assert(reciprocal && JSON.stringify([...reciprocal].sort()) === expected, `Missing or nonreciprocal alternate ${other} on ${url}`);
  }
}
for (const [url, links] of inbound) {
  assert(routes.has(new URL(url).pathname), `Sitemap URL does not resolve: ${url}`);
  assert(links.size >= 2, `${url} has only ${links.size} inbound links`);
}
if (!process.argv.includes('--offline')) errors.push(...await checkOutbound(outbound));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${routes.size} pages, ${sitemap.size} sitemap URLs and ${alternateSets.size} hreflang destinations.`);
}
