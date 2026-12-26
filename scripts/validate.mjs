import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { IC, KIND_LABEL } from '../src/shared.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];

function readEntries(file) {
  try {
    const entries = JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    if (!Array.isArray(entries)) throw new Error('expected an array');
    return entries.filter((entry, index) => {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) return true;
      errors.push(`${file} entry ${index + 1}: expected an object`);
      return false;
    });
  } catch (err) {
    errors.push(`${file}: ${err.message}`);
    return [];
  }
}

const cats = readEntries('data/categories.json');
const plugins = readEntries('data/plugins.json');

const VALID_TYPES = new Set(['plugin', 'script', 'brush', 'theme']);
const VALID_KINDS = new Set(Object.keys(KIND_LABEL));
const VALID_VERSIONS = new Set(['3.x', '3.0', '3.2', '3.2+', '2.10', '2.8']);
const VALID_OS = new Set(['Win', 'Linux', 'macOS']);
const FORBIDDEN_FIELDS = ['img', 'imgIllustration', 'inst', 'rate', 'downloads', 'rating', 'reviews'];
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isText = (value, min = 1) => typeof value === 'string' && value.trim().length >= min;
const isSlug = (value) => typeof value === 'string' && SLUG_RE.test(value);
const isTextList = (value) => Array.isArray(value) && value.every((item) => isText(item));
const isChoiceList = (value, choices) => Array.isArray(value) && value.length > 0 &&
  value.every((item) => choices.has(item)) && new Set(value).size === value.length;

function isDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(`${value}T`);
}

const catIds = new Set();
for (const c of cats) {
  if (!isSlug(c.id)) errors.push(`Category invalid id: ${JSON.stringify(c)}`);
  if (catIds.has(c.id)) errors.push(`Duplicate category id: ${c.id}`);
  catIds.add(c.id);
  if (!isText(c.name)) errors.push(`Category ${c.id} missing name`);
  if (!isText(c.description, 20)) errors.push(`Category ${c.id} needs a short description`);
  if (typeof c.icon !== 'string' || !Object.hasOwn(IC, c.icon)) errors.push(`Category ${c.id} has an unknown icon`);
}

const isValidHttpUrl = (u) => {
  if (typeof u !== 'string' || !/^https?:\/\//i.test(u)) return false;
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
  if (!isSlug(p.id)) errors.push(`${label}: invalid id`);
  if (!isSlug(p.slug)) errors.push(`${label}: invalid slug`);
  if (ids.has(p.id)) errors.push(`Duplicate id: ${p.id}`);
  if (slugs.has(p.slug)) errors.push(`Duplicate slug: ${p.slug}`);
  ids.add(p.id);
  slugs.add(p.slug);

  if (!isText(p.name)) errors.push(`${label}: missing name`);
  if (!isText(p.author)) errors.push(`${label}: missing author`);
  if (!VALID_TYPES.has(p.type)) errors.push(`${label}: invalid type "${p.type}"`);
  if (!VALID_KINDS.has(p.kind)) errors.push(`${label}: invalid kind "${p.kind}"`);
  if (['Python', 'GEGL'].includes(p.kind) && p.type !== 'plugin') {
    errors.push(`${label}: Python and GEGL extensions must be classified as plugins`);
  }
  if (p.geglFilter && !p.pythonFolder) {
    errors.push(`${label}: hybrid plugins need a Python folder alongside their GEGL operation`);
  }
  if (p.pythonFolder !== undefined && (!['GEGL', 'Python'].includes(p.kind) ||
    typeof p.pythonFolder !== 'string' || !/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/.test(p.pythonFolder))) {
    errors.push(`${label}: invalid Python plug-in folder`);
  }
  if (p.geglFilter !== undefined && (typeof p.geglFilter !== 'boolean' || p.kind !== 'Python')) {
    errors.push(`${label}: geglFilter must be a boolean on a hybrid Python plug-in`);
  }
  if (!catIds.has(p.cat)) errors.push(`${label}: unknown category "${p.cat}"`);
  if (p.screenshot !== undefined) {
    const { alt, width, height } = p.screenshot || {};
    if (!isText(alt) || !Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0 ||
      !isSlug(p.slug) || !fs.existsSync(path.join(root, 'images', 'plugins', p.slug, 'screenshot.png'))) {
      errors.push(`${label}: screenshot needs a PNG, alt text and positive dimensions`);
    }
  }
  if (!isText(p.lic)) errors.push(`${label}: missing license`);
  if (!isDate(p.upd)) errors.push(`${label}: invalid upd date "${p.upd}"`);
  if (typeof p.legacy !== 'boolean') errors.push(`${label}: legacy must be a boolean`);
  if (p.dlLabel !== undefined && !isText(p.dlLabel)) errors.push(`${label}: invalid download label`);
  if (p.pageTitle !== undefined && !isText(p.pageTitle)) errors.push(`${label}: invalid page title`);
  if (p.pageH1 !== undefined && !isText(p.pageH1)) errors.push(`${label}: invalid page H1`);
  if (p.binaryDownloadLabel !== undefined && (p.kind !== 'Binary' || !isText(p.binaryDownloadLabel))) {
    errors.push(`${label}: a direct download label requires a binary listing`);
  }
  if (p.builtIn !== undefined && (typeof p.builtIn !== 'boolean' || p.type !== 'plugin')) {
    errors.push(`${label}: builtIn must be a boolean on a plug-in listing`);
  }
  if (p.sources !== undefined && (!Array.isArray(p.sources) || !p.sources.length ||
    !p.sources.every((source) => isText(source?.label) && isValidHttpUrl(source?.url)))) {
    errors.push(`${label}: sources must contain labels and valid URLs`);
  }
  if (p.communityDownloads !== undefined) {
    if (!Array.isArray(p.communityDownloads) || !p.communityDownloads.length || !p.communityDownloads.every(file =>
      isText(file?.label) && isValidHttpUrl(file.url) && /^https:\/\//i.test(file.url) &&
      isValidHttpUrl(file.source) && /^https:\/\//i.test(file.source))) {
      errors.push(`${label}: communityDownloads must contain label, https url, and https provenance source URL`);
    }
  }
  if (p.releaseAssets !== undefined) {
    const repo = isValidHttpUrl(p.url) && new URL(p.url);
    const githubRepo = repo?.hostname === 'github.com' && repo.origin + repo.pathname.replace(/\/$/, '');
    if (!githubRepo || !Array.isArray(p.releaseAssets) || !p.releaseAssets.length || !p.releaseAssets.every(file =>
      isText(file?.label) && isValidHttpUrl(file.url) && (
        (file.url.startsWith(githubRepo + '/releases/download/') && /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\/[^/?#]+\/[^/?#]+$/.test(file.url)) ||
        (['Source', 'Python'].includes(p.kind) && file.url.startsWith(githubRepo + '/archive/refs/tags/') && /\/archive\/refs\/tags\/[^/?#]+\.zip$/.test(file.url))
      ))) {
      errors.push(`${label}: downloads must link to upstream GitHub release files or tagged source archives`);
    }
  }
  if (p.kind === 'Binary') {
    const asset = isValidHttpUrl(p.binaryUrl) && new URL(p.binaryUrl);
    const project = isValidHttpUrl(p.dlUrl) && new URL(p.dlUrl);
    const filename = asset && (asset.searchParams.get('file') || asset.pathname);
    const packagedBinary = /\.zip$/i.test(filename) && Array.isArray(p.releaseAssets) &&
      p.releaseAssets.some(file => file?.url === p.binaryUrl);
    if (!asset || !project || asset.origin !== project.origin ||
        (!packagedBinary && !/\.(exe|dll|so|dylib|msi|pkg|dmg|flatpak|deb|rpm|appimage)$/i.test(filename)) ||
        (asset.hostname === 'github.com' && !asset.pathname.startsWith(project.pathname.split('/').slice(0, 3).join('/') + '/releases/download/'))) {
      errors.push(`${label}: Binary requires an upstream compiled asset URL`);
    }
  } else if (p.binaryUrl) {
    errors.push(`${label}: binaryUrl requires the Binary kind`);
  }
  if (Boolean(p.builtIn) !== (p.kind === 'Built-in')) errors.push(`${label}: inconsistent built-in status`);
  if (!Number.isInteger(p.featured) || p.featured < 1) errors.push(`${label}: invalid featured rank`);
  if (featuredRanks.has(p.featured)) warnings.push(`${label}: duplicate featured rank ${p.featured}`);
  featuredRanks.add(p.featured);

  if (!Array.isArray(p.v) || (p.v.length && !isChoiceList(p.v, VALID_VERSIONS))) {
    errors.push(`${label}: invalid versions ${JSON.stringify(p.v)}`);
  }
  if (p.confirmedVersions !== undefined && (!p.v?.includes('3.x') ||
      !isChoiceList(p.confirmedVersions, new Set(['3.0', '3.2'])))) {
    errors.push(`${label}: confirmed versions require a GIMP 3.x listing and specific minor versions`);
  }
  if (Array.isArray(p.v) && p.v.some(version => !Array.isArray(p.sources) ||
      !p.sources.some(source => isTextList(source?.versions) && source.versions.includes(version)))) {
    errors.push(`${label}: each version requires an explicit upstream citation`);
  }
  if (!isChoiceList(p.os, VALID_OS)) {
    errors.push(`${label}: invalid os list ${JSON.stringify(p.os)}`);
  }
  if (!isValidHttpUrl(p.url)) errors.push(`${label}: invalid url "${p.url}"`);
  if (!isValidHttpUrl(p.dlUrl)) errors.push(`${label}: invalid dlUrl "${p.dlUrl}"`);
  if (typeof p.url === 'string' && /^http:\/\//i.test(p.url)) warnings.push(`${label}: url uses plain http:// (${p.url})`);
  if (typeof p.dlUrl === 'string' && /^http:\/\//i.test(p.dlUrl)) warnings.push(`${label}: dlUrl uses plain http:// (${p.dlUrl})`);

  if (!isText(p.desc, 20)) errors.push(`${label}: desc must have at least 20 characters`);
  if (!isText(p.about, 30)) errors.push(`${label}: about must have at least 30 characters`);
  if (!isTextList(p.feat) || !p.feat.length) errors.push(`${label}: invalid feat list`);
  for (const field of ['status3', 'status210']) {
    if (p[field] !== undefined && !isText(p[field])) errors.push(`${label}: invalid ${field}`);
  }
  if (!isText(p.note)) errors.push(`${label}: missing note`);
  if (!isTextList(p.tags)) {
    errors.push(`${label}: invalid tags list`);
    continue;
  }

  // Check duplicate / status-colliding tags
  const seenTags = new Set();
  for (const t of p.tags) {
    const k = t.trim().toLowerCase();
    if (seenTags.has(k)) errors.push(`${label}: duplicate tag "${t}"`);
    seenTags.add(k);
    if (p.legacy && k === 'legacy') errors.push(`${label}: redundant "legacy" tag (already legacy:true)`);
    if (/^(gimp\s*)?[23]\.(x|\d+)$|^binary$/.test(k)) errors.push(`${label}: use structured metadata for ${t}`);
  }
}

for (const p of plugins) {
  if (p.related === undefined) continue;
  if (!isTextList(p.related) || !p.related.length || new Set(p.related).size !== p.related.length ||
      p.related.some(id => id === p.id || !ids.has(id))) {
    errors.push(`${p.id}: related must contain distinct IDs of other listings`);
  }
}

for (const file of fs.readdirSync(path.join(root, 'data/compatibility'))) {
  if (!file.endsWith('.json')) continue;
  try {
    const record = JSON.parse(fs.readFileSync(path.join(root, 'data/compatibility', file), 'utf8'));
    if (file !== `${record.slug}.json` || !slugs.has(record.slug)) throw new Error('expected a matching catalog slug');
    const validEntry = entry => isText(entry?.release) && isText(entry.gimp) && isText(entry.os) &&
      isText(entry.result) && (entry.date === undefined || isDate(entry.date)) &&
      (entry.source === undefined || isValidHttpUrl(entry.source));
    if (!Array.isArray(record.tested) || !record.tested.every(entry => validEntry(entry) && isDate(entry.date) &&
      /^\d+\.\d+\.\d+(?:[-+].+)?$/.test(entry.gimp) &&
      (entry.passed === undefined || typeof entry.passed === 'boolean'))) {
      throw new Error('each site test needs a release, exact GIMP version, OS, date and result');
    }
    if (record.evidence !== undefined && (!Array.isArray(record.evidence) || !record.evidence.every(entry =>
      validEntry(entry) && ['upstream', 'community'].includes(entry.type) && isValidHttpUrl(entry.source)))) {
      throw new Error('upstream and community evidence require a release, GIMP version, OS, result and source URL');
    }
    if (record.install && (!['package', 'requirements', 'check'].every(key => isText(record.install[key])) ||
      !isTextList(record.install.steps) || !record.install.steps.length)) throw new Error('invalid installation guide');
    const prerequisite = record.install?.prerequisite;
    if (prerequisite !== undefined && (!isText(prerequisite?.label) || !isValidHttpUrl(prerequisite?.url))) {
      throw new Error('invalid installation prerequisite link');
    }
    if (record.workflow && (!isText(record.workflow.title) || !isText(record.workflow.result) ||
      !isTextList(record.workflow.steps) || !record.workflow.steps.length)) throw new Error('invalid example workflow');
    if (record.knownIssues !== undefined && !isTextList(record.knownIssues)) throw new Error('invalid known issues');
    if (record.faq !== undefined && (!Array.isArray(record.faq) || !record.faq.every(group =>
      isText(group?.group) && Array.isArray(group.items) && group.items.length > 0 &&
      group.items.every(item => isText(item?.q) && isText(item?.a))))) {
      throw new Error('invalid faq section');
    }
  } catch (err) {
    errors.push(`${file}: ${err.message}`);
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
