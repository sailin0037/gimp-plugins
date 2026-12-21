import fs from 'node:fs';
import path from 'node:path';
import { esc } from '../src/shared.mjs';

export function renderSitemap({ dist, origin, urls, lastModified }) {
  const pages = new Map();
  const bodies = new Map();
  const redirects = new Set(fs.readFileSync(path.join(dist, '_redirects'), 'utf8')
    .trim().split('\n').map(line => line.trim().split(/\s+/)[0]));

  for (const url of urls) {
    const address = new URL(url);
    const route = address.pathname;
    if (address.origin !== origin || url !== origin + route || !route.endsWith('/') ||
        pages.has(url) || redirects.has(route)) {
      throw new Error(`Invalid, duplicate or redirected sitemap URL: ${url}`);
    }
    const html = fs.readFileSync(path.join(dist, route.slice(1), 'index.html'), 'utf8');
    if (!html.includes(`<link rel="canonical" href="${esc(url)}">`) ||
        /<meta\b[^>]*\bcontent=["'][^"']*\bnoindex\b/i.test(html)) {
      throw new Error(`Sitemap page must allow indexing and declare its own canonical: ${url}`);
    }
    const body = html.match(/<main id="app">([\s\S]+?)<\/main>/)?.[1]
      .replace(/<nav class="crumbs"[\s\S]+?<\/nav>/g, '')
      .replace(/<svg\b[\s\S]*?<\/svg>/g, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!body || bodies.has(body)) {
      throw new Error(`Missing or duplicated main content: ${url}${body ? ` and ${bodies.get(body)}` : ''}`);
    }
    bodies.set(body, url);
    const links = Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi), ([, href]) => {
      const target = new URL(href.replaceAll('&amp;', '&'), url);
      return target.search ? null : target.origin + target.pathname;
    });
    pages.set(url, links);
  }

  const seen = new Set([`${origin}/`]);
  let queue = [...seen];
  for (let depth = 0; depth < 3; depth++) {
    const next = new Set();
    for (const source of queue) {
      for (const target of pages.get(source) || []) {
        if (pages.has(target) && !seen.has(target)) {
          seen.add(target);
          next.add(target);
        }
      }
    }
    queue = [...next];
  }
  const unreachable = urls.filter(url => !seen.has(url));
  if (unreachable.length) throw new Error(`Sitemap pages beyond three links from the homepage: ${unreachable.join(', ')}`);

  for (const [route, date] of Object.entries(lastModified)) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!pages.has(origin + route) || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error(`Invalid sitemap lastmod for ${route}: ${date}`);
    }
  }
  const entries = urls.map(url => {
    const date = lastModified[new URL(url).pathname];
    return `  <url><loc>${esc(url)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}
