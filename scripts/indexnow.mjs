import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY } from '../src/shared.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemapPath = path.join(root, 'dist', 'sitemap.xml');

if (!fs.existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml not found. Run "npm run build" first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
try {
  const urlList = [...new Set(Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]))];
  if (!urlList.length) throw new Error('The sitemap contains no URLs.');
  const origin = new URL(urlList[0]).origin;
  if (urlList.some((url) => new URL(url).origin !== origin)) {
    throw new Error('All sitemap URLs must use the same origin.');
  }

  const keyLocation = `${origin}/${INDEXNOW_KEY}.txt`;
  const keyResponse = await fetch(keyLocation, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!keyResponse.ok || (await keyResponse.text()).trim() !== INDEXNOW_KEY) {
    throw new Error('The sitemap host is not serving the expected IndexNow verification file.');
  }
  const sitemapResponse = await fetch(`${origin}/sitemap.xml`, { redirect: 'error', signal: AbortSignal.timeout(15000) });
  if (!sitemapResponse.ok || (await sitemapResponse.text()) !== xml) {
    throw new Error('Deploy this build before submitting its sitemap URLs.');
  }

  const host = new URL(origin).hostname;
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation, urlList }),
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`IndexNow returned HTTP ${response.status}.`);
  console.log(`IndexNow received ${urlList.length} URLs (HTTP ${response.status}).`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
