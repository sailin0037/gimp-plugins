import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cats = JSON.parse(fs.readFileSync(path.join(root, 'data/categories.json'), 'utf8'));
const plugins = JSON.parse(fs.readFileSync(path.join(root, 'data/plugins.json'), 'utf8'));

const errors = [];
const warnings = [];

const VALID_TYPES = new Set(['plugin', 'script', 'brush', 'theme']);
const VALID_KINDS = new Set(['GEGL', 'Python', 'Binary', 'Script-Fu', 'Brushes', 'Theme']);
const VALID_VERSIONS = new Set(['3.x', '2.10', '2.8']);
const VALID_OS = new Set(['Win', 'Linux', 'macOS']);
const FORBIDDEN_FIELDS = ['inst', 'rate', 'downloads', 'rating', 'reviews'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const catIds = new Set();
for (const c of cats) {
  if (!c.id || !SLUG_RE.test(c.id)) errors.push(`Category invalid id: ${JSON.stringify(c)}`);
  if (catIds.has(c.id)) errors.push(`Duplicate category id: ${c.id}`);
  catIds.add(c.id);
  if (!c.name || !c.icon) errors.push(`Category ${c.id} missing name/icon`);
}

const isValidHttpUrl = (u) => {
  try {
    const parsed = new URL(u);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const slugs = new Set();
const ids = new Set();
const featuredRanks = new Set();

for (const p of plugins) {
  const label = p.id || p.name || '<unknown>';
  for (const f of FORBIDDEN_FIELDS) {
    if (f in p) errors.push(`${label}: forbidden placeholder field "${f}" found`);
  }
  if (!p.id || !SLUG_RE.test(p.id)) errors.push(`${label}: invalid id`);
  if (!p.slug || !SLUG_RE.test(p.slug)) errors.push(`${label}: invalid slug`);
  if (ids.has(p.id)) errors.push(`Duplicate id: ${p.id}`);
  if (slugs.has(p.slug)) errors.push(`Duplicate slug: ${p.slug}`);
  ids.add(p.id);
  slugs.add(p.slug);

  if (!p.name || typeof p.name !== 'string') errors.push(`${label}: missing name`);
  if (!p.author || typeof p.author !== 'string') errors.push(`${label}: missing author`);
  if (!VALID_TYPES.has(p.type)) errors.push(`${label}: invalid type "${p.type}"`);
  if (!VALID_KINDS.has(p.kind)) errors.push(`${label}: invalid kind "${p.kind}"`);
  if (!catIds.has(p.cat)) errors.push(`${label}: unknown category "${p.cat}"`);
  if (!p.lic || typeof p.lic !== 'string') errors.push(`${label}: missing license`);
  if (!DATE_RE.test(p.upd || '')) errors.push(`${label}: invalid upd date "${p.upd}"`);
  if (!Number.isInteger(p.featured) || p.featured < 1) errors.push(`${label}: invalid featured rank`);
  if (featuredRanks.has(p.featured)) warnings.push(`${label}: duplicate featured rank ${p.featured}`);
  featuredRanks.add(p.featured);

  if (!Array.isArray(p.v) || !p.v.length || p.v.some((v) => !VALID_VERSIONS.has(v))) {
    errors.push(`${label}: invalid versions ${JSON.stringify(p.v)}`);
  }
  if (!Array.isArray(p.os) || !p.os.length || p.os.some((o) => !VALID_OS.has(o))) {
    errors.push(`${label}: invalid os list ${JSON.stringify(p.os)}`);
  }
  if (!isValidHttpUrl(p.url)) errors.push(`${label}: invalid url "${p.url}"`);
  if (!isValidHttpUrl(p.dlUrl)) errors.push(`${label}: invalid dlUrl "${p.dlUrl}"`);
  if (!p.img) {
    warnings.push(`${label}: no screenshot (using title cover)`);
  } else if (p.img.startsWith('/')) {
    const imgFile = path.join(root, p.img.slice(1));
    if (!fs.existsSync(imgFile)) errors.push(`${label}: local image missing at "${p.img}"`);
  } else if (!isValidHttpUrl(p.img)) {
    errors.push(`${label}: invalid img "${p.img}"`);
  }
  if (p.url.startsWith('http://')) warnings.push(`${label}: url uses plain http:// (${p.url})`);
  if (p.dlUrl.startsWith('http://')) warnings.push(`${label}: dlUrl uses plain http:// (${p.dlUrl})`);

  if (!p.desc || p.desc.length < 20) errors.push(`${label}: desc too short`);
  if (!p.about || p.about.length < 30) errors.push(`${label}: about too short`);
  if (!Array.isArray(p.feat) || !p.feat.length) errors.push(`${label}: missing feat list`);
  if (!p.note) errors.push(`${label}: missing note`);

  // Check duplicate / status-colliding tags
  const seenTags = new Set();
  for (const t of p.tags || []) {
    const k = String(t).trim().toLowerCase();
    if (seenTags.has(k)) errors.push(`${label}: duplicate tag "${t}"`);
    seenTags.add(k);
    if (p.legacy && k === 'legacy') errors.push(`${label}: redundant "legacy" tag (already legacy:true)`);
    if (p.v.includes('3.x') && (k === '3.0' || k === '3.x')) errors.push(`${label}: redundant version tag "${t}"`);
  }
}

if (warnings.length) {
  console.warn(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.warn(`  - ${w}`);
}
if (errors.length) {
  console.error(`Validation FAILED (${errors.length} errors):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Catalog valid: ${plugins.length} extensions, ${cats.length} categories.`);
