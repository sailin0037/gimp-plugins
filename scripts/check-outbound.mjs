import fs from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { ISSUE_URL } from '../src/shared.mjs';

const exceptions = JSON.parse(fs.readFileSync(new URL('../data/known-dead-links.json', import.meta.url), 'utf8'));

export function outboundURL(target) {
  if (!['http:', 'https:'].includes(target.protocol)) return null;
  target.hash = '';
  // GitHub issue links vary in title and pre-filled fields but use the same template URL.
  if (target.origin + target.pathname === ISSUE_URL) {
    const template = target.searchParams.get('template');
    if (template) {
      if (!/^[a-z0-9-]+\.ya?ml$/.test(template) ||
          !fs.existsSync(new URL(`../.github/ISSUE_TEMPLATE/${template}`, import.meta.url))) {
        throw new Error(`Missing GitHub issue template: ${template}`);
      }
      target.search = new URLSearchParams({ template }).toString();
    } else {
      target.search = '';
    }
  }
  return target.href;
}

async function getStatus(url) {
  let result;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'user-agent': 'gimpplugins.com link verification' },
        signal: AbortSignal.timeout(12000)
      });
      result = String(response.status);
      await response.body?.cancel();
      if (response.status < 500 && response.status !== 429) return result;
    } catch (error) {
      result = error.cause?.code || error.name;
    }
    if (attempt === 0) await delay(750);
  }
  return result;
}

export async function checkOutbound(links) {
  const errors = [];
  const review = [];
  const groups = new Map();
  for (const url of links) {
    const host = new URL(url).hostname;
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host).push(url);
  }
  const sites = [...groups.values()].sort((a, b) => b.length - a.length).values();
  const worker = async () => {
    for (const urls of sites) {
      for (const url of urls) {
        const status = await getStatus(url);
        if (status === '200') continue;
        const exception = exceptions[url];
        const message = `${status} ${url}`;
        if (exception?.statuses.includes(status) && exception.reason) review.push(`${message} — ${exception.reason}`);
        else errors.push(message);
      }
    }
  };
  await Promise.all(Array.from({ length: 12 }, worker));
  for (const item of review.sort()) console.warn(`Flagged outbound link: ${item}`);
  console.log(`Checked ${links.size} outbound URLs (${review.length} flagged, ${errors.length} unexpected failures).`);
  return errors.sort().map(error => `Outbound link failed: ${error}`);
}
