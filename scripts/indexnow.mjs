import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, INDEXNOW_KEY } from '../src/shared.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemapPath = path.join(root, 'dist', 'sitemap.xml');

if (!fs.existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml not found. Run "npm run build" first.');
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf8');
const urlList = Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1]);
const host = new URL(SITE_URL).hostname;
const keyLocation = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

const payload = { host, key: INDEXNOW_KEY, keyLocation, urlList };

const endpoints = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
  'https://yandex.com/indexnow'
];

for (const endpoint of endpoints) {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    console.log(`${endpoint} -> HTTP ${res.status}${text ? ` (${text.slice(0, 120)})` : ''}`);
  } catch (err) {
    console.error(`${endpoint} -> ERROR: ${err.message}`);
  }
}
