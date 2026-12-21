import fs from 'node:fs';
import path from 'node:path';
import { esc, pluginHref } from '../src/shared.mjs';
import { knownIssuesHTML } from './compatibility-results.mjs';

const targets = ['gmic', 'resynthesizer', 'bimp', 'gegl-effects', 'photogimp', 'openfill', 'puppet-warp', 'mesh-warp', 'liquid-rescale', 'elsamuko'];
const words = text => text.replace(/<[^>]+>/g, ' ').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0;

export function loadPluginGuide(root, plugin, record, byId) {
  if (!targets.includes(plugin.slug)) return null;
  const source = `data/plugin-guides/${plugin.slug}.json`;
  const filename = path.join(root, source);
  if (!fs.existsSync(filename)) return null;
  const guide = JSON.parse(fs.readFileSync(filename, 'utf8'));
  const { summary, platforms, example, limits, alternatives, updated } = guide;
  const summaryWords = words(summary);
  if (summaryWords < 60 || summaryWords > 90 || limits.length < 2 || limits.length > 4 || alternatives.length !== 2 ||
      !['Windows', 'Linux', 'macOS'].every(os => platforms[os]?.length)) throw new Error(`Invalid deep guide for ${plugin.slug}`);
  const content = [summary, ...Object.values(platforms).flat(), ...example.prose, ...limits, ...alternatives.map(([, text]) => text)];
  if (words(content.join(' ')) < 700) throw new Error(`Guide for ${plugin.slug} needs at least 700 body words`);
  const image = ({ file, alt }, caption) => {
    const asset = path.join(root, 'images', 'plugins', plugin.slug, file);
    if (!fs.existsSync(asset) || !alt) throw new Error(`Missing ${caption} image for ${plugin.slug}`);
    return `<figure><img src="/images/plugins/${plugin.slug}/${esc(file)}" alt="${esc(alt)}" width="640" height="360" loading="lazy"><figcaption>${caption}</figcaption></figure>`;
  };
  const screenshotAsset = `/images/plugins/${plugin.slug}/screenshot.webp`;
  const screenshot = fs.existsSync(path.join(root, screenshotAsset.slice(1)))
    ? `<figure><img src="${screenshotAsset}" alt="${esc(guide.screenshotAlt)}" width="640" height="360" loading="lazy"></figure>`
    : `<figure class="guide-screenshot-pending" data-placeholder-src="${screenshotAsset}"><p>Screenshot pending</p><figcaption>${esc(guide.screenshotAlt)}</figcaption></figure>`;
  return {
    source, updated,
    html: `<article class="docs plugin-guide">
      ${screenshot}
      <h2>What it does</h2><p>${summary}</p>
      <h2>Install</h2>
      ${Object.entries(platforms).map(([os, steps]) => `<h3>${os}</h3><ol>${steps.map(step => `<li>${step}</li>`).join('')}</ol>`).join('')}
      <h2>Before and after</h2>
      <div class="guide-example">${image(example.before, 'Before')}${image(example.after, 'After')}</div>
      ${example.prose.map(text => `<p>${text}</p>`).join('')}
      ${knownIssuesHTML(record)}
      <h2>What it can’t do</h2><ul>${limits.map(text => `<li>${text}</li>`).join('')}</ul>
      <h2>Alternatives</h2><ul>${alternatives.map(([id, text]) => {
        const other = byId(id);
        return `<li><a href="${pluginHref(other)}">${esc(other.name)}</a> ${text}</li>`;
      }).join('')}</ul>
    </article>`
  };
}
