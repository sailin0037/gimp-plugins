import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDEXNOW_KEY } from '../src/shared.mjs';
import { sitemapChildren } from './sitemap.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sitemapPath = path.join(root, 'dist', 'sitemap.xml');
const locations = xml => Array.from(xml.matchAll(/<loc>(.*?)<\/loc>/g), ([, url]) => url);

if (!fs.existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml not found. Run "npm run build" first.');
  process.exit(1);
}

try {
  const files = ['sitemap.xml', ...sitemapChildren].map(file =>
    [file, fs.readFileSync(path.join(root, 'dist', file), 'utf8')]);
  const urlList = [...new Set(files.slice(1).flatMap(([, xml]) => locations(xml)))];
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
  await Promise.all(files.map(async ([file, xml]) => {
    const response = await fetch(`${origin}/${file}`, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    if (!response.ok || JSON.stringify(locations(await response.text())) !== JSON.stringify(locations(xml))) {
      throw new Error(`Deploy this build before submitting its sitemap URLs. Mismatch in ${file}.`);
    }
  }));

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
