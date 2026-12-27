import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL as DEFAULT_SITE_URL, INDEXNOW_KEY, SUBMIT_ISSUE_URL, TYPES, kindLabel, platforms,
  esc, I, pluginHref, catHref, hostOf, formatDate, PATHS, downloadAssets,
  supportsGimp3, gimpVersionLabel, downloadButtonsHTML, cardTagsHTML, listingViews, listingCreditHTML, guidePathsFor, installPathsHTML
} from '../src/shared.mjs';
import { articlesHTML, compatibilityHTML, evidenceHTML, faqHTML, faqSchema, installationHTML, relatedHTML, tocHTML, windowsPathImageHTML, workflowHTML } from './details.mjs';
import { disabledPluginHelp, englishLandingPages, installAnswer, installFAQ, installLinks, taskExtras } from './landing-pages.mjs';
import { localizedRoutes, renderLocale } from './locales.mjs';
import { renderSitemap } from './sitemap.mjs';
import { howWeTestHTML, aboutHTML, contactHTML, pluginFolderHTML, pluginFolderFaqs } from './trust-pages.mjs';
import { trackerHTML, gimp32HTML } from './compatibility.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const origin = new URL(process.env.GIMPPLUGINS_SITE_URL || DEFAULT_SITE_URL);
if (origin.protocol !== 'https:' || origin.href !== `${origin.origin}/`) {
  throw new Error('GIMPPLUGINS_SITE_URL must be an HTTPS origin without a path, query, or credentials.');
}
const SITE_URL = origin.origin;
const analyticsScript = SITE_URL === DEFAULT_SITE_URL
  ? `<!-- Cloudflare Web Analytics -->
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"c7584e80eddd4e3f96601bad16ad8b07"}'></script>
<!-- End Cloudflare Web Analytics -->`
  : '';
const cats = JSON.parse(fs.readFileSync(path.join(root, 'data/categories.json'), 'utf8'));
const plugins = JSON.parse(fs.readFileSync(path.join(root, 'data/plugins.json'), 'utf8'));
const compatibilityRecords = new Map();
for (const plugin of plugins) {
  const file = path.join(root, 'data/compatibility', `${plugin.slug}.json`);
  if (!fs.existsSync(file)) continue;
  const record = JSON.parse(fs.readFileSync(file, 'utf8'));
  compatibilityRecords.set(plugin.slug, record);
  const latest = [...record.tested].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (latest?.passed) plugin.verified = { gimp: latest.gimp, os: latest.os, date: latest.date };
  else if (latest && latest.passed === false) plugin.verifiedIssue = { gimp: latest.gimp, os: latest.os };
}
const guides = JSON.parse(fs.readFileSync(path.join(root, 'data/guides.json'), 'utf8'));
const locales = JSON.parse(fs.readFileSync(path.join(root, 'data/locales.json'), 'utf8'));
const tier1 = JSON.parse(fs.readFileSync(path.join(root, 'data/tier1.json'), 'utf8'));
const { pages: translatedPages, groups: languageGroups, redirects: localizedRedirects } = localizedRoutes(locales, tier1);
const alternateGroups = new Map(Object.values(languageGroups).flatMap(group =>
  Object.values(group).map(page => [page, group])));
const themeScript = "try{var t=localStorage.getItem('gp_theme');if(t)document.documentElement.dataset.theme=JSON.parse(t)}catch(e){}";
const themeHash = crypto.createHash('sha256').update(themeScript).digest('base64');
const assetHash = content => crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);
const font = fs.readFileSync(path.join(root, 'fonts/inter-latin.woff2'));
const fontFile = `/assets/inter.${assetHash(font)}.woff2`;
const css = fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8').replace('../fonts/inter-latin.woff2', fontFile);
const shared = fs.readFileSync(path.join(root, 'src/shared.mjs'), 'utf8');

// Cloudflare caches .js files by default, including ES modules.
const sharedName = `shared.${assetHash(shared)}.js`;
const readModule = name => fs.readFileSync(path.join(root, 'src', name), 'utf8')
  .replace('./shared.mjs', `./${sharedName}`);
const submit = readModule('submit.js');
const submitName = `submit.${assetHash(submit)}.js`;
// Keep the browser cache valid when only installation notes or citations change.
const catalog = JSON.stringify({
  categories: cats.map(({ id, name, icon }) => ({ id, name, icon })),
  plugins: plugins.map(p => ({
    id: p.id, slug: p.slug, name: p.name, author: p.author, url: p.url,
    pythonFolder: p.pythonFolder, geglFilter: p.geglFilter,
    type: p.type, kind: p.kind, cat: p.cat, lic: p.lic, os: p.os, v: p.v, confirmedVersions: p.confirmedVersions,
    desc: p.desc, about: p.about, tags: p.tags, feat: p.feat,
    legacy: p.legacy, builtIn: p.builtIn, featured: p.featured, upd: p.upd, releaseAssets: p.releaseAssets,
    verified: p.verified, verifiedIssue: p.verifiedIssue, binaryUrl: p.binaryUrl, binaryDownloadLabel: p.binaryDownloadLabel,
    cardDescription: p.cardDescription, cardActionLabel: p.cardActionLabel, cardActionHref: p.cardActionHref
  }))
});
const catalogModule = `export default ${catalog};\n`;
const catalogName = `catalog.${assetHash(catalogModule)}.js`;
const js = readModule('app.js')
  .replace('./submit.js', `./${submitName}`)
  .replace('./catalog.js', `./${catalogName}`);
const cssFile = `/assets/styles.${assetHash(css)}.css`;
const jsFile = `/assets/app.${assetHash(js)}.js`;

const catName = (id) => (cats.find((c) => c.id === id) || {}).name || id;
const HOME = { name: 'GIMP Plugins', path: '/' };
const DIRECTORY = { name: 'Extensions', path: '/extensions/' };
const versionPath = (version) => (version === '3.2' || version === '3.2+') ? '/extensions/gimp-3-2/' : version.startsWith('3.') ? '/extensions/gimp-3/' : '/extensions/gimp-2-10/';
const categoryTrail = (id) => [HOME, DIRECTORY, { name: catName(id), path: catHref(id) }];
const osNames = (p) => p.os.map((o) => o === 'Win' ? 'Windows' : o);

function breadcrumbsHTML(trail) {
  const parts = trail.map(({ name, path }, i) => i === trail.length - 1
    ? `<span aria-current="page">${esc(name)}</span>`
    : `<a href="${path}">${esc(name)}</a>`);
  return `<nav class="crumbs" aria-label="Breadcrumb">${parts.join('<span aria-hidden="true">/</span>')}</nav>`;
}

function breadcrumbsSchema(trail) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(({ name, path }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: `${SITE_URL}${path}`
    }))
  };
}

function collectionSchema(items) {
  return {
    '@type': 'CollectionPage',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${SITE_URL}${pluginHref(p)}`
      }))
    }
  };
}

const writeFile = (relPath, content) => {
  const full = path.join(dist, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
};

const mark = fs.readFileSync(path.join(root, 'images/brand/mark.svg'));
const markFile = `/assets/mark.${assetHash(mark)}.svg`;
const BRAND_MARK = `<img class="brand-mark" src="${markFile}" width="28" height="28" alt="">`;
const SITE_LOGO = { url: `${SITE_URL}/images/brand/icon-512.png`, width: 512, height: 512 };
const SITE_CARD = {
  url: `${SITE_URL}/images/brand/social-card.png`,
  width: 1200,
  height: 630,
  alt: 'gimpplugins, a directory of plug-ins, filters and scripts for GIMP'
};
const PUBLISHER_ID = `${SITE_URL}/#publisher`;

const { cardHTML, rowHTML } = listingViews({ catName });

function languageNav(canonicalPath, lang = 'en') {
  const siblings = alternateGroups.get(canonicalPath) || {};
  const labels = { en: 'English', ...Object.fromEntries(Object.entries(locales).map(([code, locale]) => [code, locale.name])) };
  return `<nav class="local-links" aria-label="${esc(locales[lang]?.ui[3] || 'Language')}">${Object.entries(labels).map(([code, name]) => {
    const href = siblings[code] || languageGroups.home[code];
    return `<a href="${href}" lang="${code}" hreflang="${code}"${href === canonicalPath ? ' aria-current="page"' : ''}>${esc(name)}</a>`;
  }).join('')}</nav>`;
}

function layout({ title, description, canonicalPath, nav = '', body, schema = null, trail = null, noindex = false, ogImage = SITE_CARD, lang = 'en' }) {
  const canonical = `${SITE_URL}${canonicalPath}`;
  const locale = locales[lang];
  const siblings = alternateGroups.get(canonicalPath);
  const alternateTags = siblings ? Object.entries({ ...siblings, 'x-default': siblings.en }).map(([code, href]) =>
    `<link rel="alternate" hreflang="${code}" href="${esc(SITE_URL + href)}">`).join('\n') : '';
  const graph = [];
  if (schema) graph.push({ name: title, description, url: canonical, inLanguage: lang, ...schema });
  if (canonicalPath === '/') {
    graph.push({
      '@type': 'Organization',
      '@id': PUBLISHER_ID,
      name: 'GIMPPlugins.com',
      alternateName: 'GIMP Plugins',
      url: canonical,
      logo: { '@type': 'ImageObject', ...SITE_LOGO }
    });
    graph.push({
      '@type': 'CollectionPage',
      '@id': `${SITE_URL}/#webpage`,
      url: canonical,
      name: 'Free GIMP Plugins, Extensions & Scripts',
      description,
      inLanguage: lang,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      publisher: { '@id': PUBLISHER_ID }
    });
  }
  if (trail) graph.push(breadcrumbsSchema(trail));
  const ldTag = graph.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003C')}</script>` : '';
  const dimensions = ogImage.width && ogImage.height
    ? `\n<meta property="og:image:width" content="${ogImage.width}">\n<meta property="og:image:height" content="${ogImage.height}">`
    : '';
  return `<!doctype html>
<html lang="${lang}" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<script>${themeScript}</script>
<link rel="stylesheet" href="${cssFile}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canonicalPath === '/' ? '<meta name="yandex-verification" content="1652c874eace6e18" />\n' : ''}${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large">\n<link rel="canonical" href="${esc(canonical)}">`}
${alternateTags}
<meta name="theme-color" content="#1a1a1c">
<meta property="og:type" content="website">
<meta property="og:locale" content="${locale?.og || 'en_US'}">
<meta property="og:site_name" content="GIMPPlugins.com">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage.url)}">
<meta property="og:image:alt" content="${esc(locale ? title : ogImage.alt)}">${dimensions}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<link rel="icon" type="image/png" sizes="96x96" href="/images/brand/favicon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/images/brand/apple-touch-icon.png">
${locale ? '' : '<link rel="manifest" href="/site.webmanifest">'}
<link rel="preload" href="${fontFile}" as="font" type="font/woff2" crossorigin>
${locale ? '' : `<link rel="modulepreload" href="${jsFile}">
<link rel="modulepreload" href="/assets/${sharedName}">`}
${ldTag}
</head>
<body${body.includes('id="heroSearch"') || body.includes('id="discSearchForm"') ? ' class="has-page-search"' : ''}>
<a class="skip" href="#app">${esc(locale?.ui[4] || 'Skip to content')}</a>
${locale ? `<header id="navbar" class="localized-header"><div class="nav-in localized-nav">
  <a class="brand" href="${locale.routes.home}">${BRAND_MARK}gimpplugins</a>
  <nav class="local-links" aria-label="${esc(locale.ui[5])}">
    ${Object.entries(locale.routes).map(([topic, href]) =>
      `<a href="${href}"${href === canonicalPath ? ' aria-current="page"' : ''}>${esc(locale.navLabels[topic])}</a>`).join('')}
  </nav>
</div></header>` : `
<header id="navbar">
  <div class="nav-in">
    <a class="brand" href="/" aria-label="gimpplugins home">${BRAND_MARK}gimpplugins</a>
    <nav class="nav-links" aria-label="Primary">
      <a href="/extensions/"${nav === 'plugins' ? ' class="active"' : ''}>Browse Plugins</a>
      <a href="/compatibility/"${nav === 'compat' ? ' class="active"' : ''}>Compatibility</a>
      <a href="/extensions/?type=script"${nav === 'scripts' ? ' class="active"' : ''}>Scripts</a>
      <a href="/install/"${nav === 'docs' ? ' class="active"' : ''}>Installation Guides</a>
    </nav>
    <div class="nav-right">
      <div class="nav-search" id="navSearchWrap">
        <form class="nav-search-box" id="searchForm" role="search">
          ${I('search')}<input id="navSearch" type="text" placeholder="Search extensions…" autocomplete="off" aria-label="Search extensions"><kbd>/</kbd>
        </form>
        <div id="suggest" role="listbox"></div>
      </div>
      <a class="icon-btn saved-nav-btn" href="/extensions/?saved=1" id="navSaved" aria-label="Saved bookmarks (stored locally in this browser)" title="Saved bookmarks — stored locally in this browser">${I('heart')}<span class="saved-nav-cnt" id="navSavedCnt"></span></a>
      <a class="btn btn-primary btn-sm nav-upload" href="/submit/">${I('upload')}Submit</a>
      <button type="button" class="icon-btn" id="btnTheme" aria-label="Toggle theme">${I('sun')}</button>
      <button type="button" class="icon-btn" id="btnMenu" aria-label="Menu" aria-expanded="false"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>
  </div>
</header>
<div id="mobileMenu">
  <form class="m-search" id="mSearchForm" role="search">${I('search')}<input id="mSearch" type="text" placeholder="Search extensions…" aria-label="Search extensions"></form>
  <a class="mlink" href="/extensions/">Browse Plugins</a>
  <a class="mlink" href="/compatibility/">Compatibility</a>
  <a class="mlink" href="/extensions/?type=script">Scripts</a>
  <a class="mlink" href="/extensions/?type=brush">Brushes</a>
  <a class="mlink" href="/install/">Installation Guides</a>
  <a class="mlink" href="/extensions/?saved=1">Saved bookmarks <span id="mSavedCnt" style="color:var(--text-3);font-weight:500"></span></a>
  <div class="m-row"><a class="btn btn-primary" href="/submit/">Submit an extension</a></div>
</div>
`}
<main id="app">${body}</main>
${locale ? `<footer><div class="wrap">
  ${languageNav(canonicalPath, lang)}
  <div class="foot-bottom"><span>${esc(locale.ui[6])}</span></div>
</div></footer>` : `
<footer>
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand" href="/">${BRAND_MARK}gimpplugins</a>
        <p>A community-maintained directory of free, open source extensions for GIMP. Every listing links directly to the author's official upstream source.</p>
      </div>
      <div class="foot-col">
        <h2>Discover</h2>
        <a href="/compatibility/">Plugin compatibility</a>
        <a href="/extensions/gimp-3-2/">GIMP 3.2 plugins</a>
        <a href="${versionPath('3.x')}">GIMP 3+ extensions</a>
        <a href="${versionPath('2.10')}">GIMP 2.10 extensions</a>
        <a href="/extensions/?type=plugin">Plugins</a>
        <a href="/extensions/?type=script">Scripts</a>
        <a href="/extensions/?type=brush">Brush packs</a>
        <a href="/extensions/?type=theme">Themes</a>
        <a href="/extensions/?sort=updated">Recently updated</a>
      </div>
      <div class="foot-col">
        <h2>Resources</h2>
        <a href="/install/">Install guide</a>
        <a href="/plugin-folder/">Plugin folder finder</a>
        <a href="/guides/">All GIMP tutorials</a>
        <a href="/starter-pack/">GIMP 3 starter pack</a>
        <a href="/ai-plugins/">AI plugins</a>
        <a href="/filters/">GIMP filters</a>
        <a href="/photoshop-to-gimp/">Switch from Photoshop</a>
        <a href="/registry/">GIMP Plugin Registry</a>
        ${guides.slice(0, 3).map(g => `<a href="${guideHref(g)}">${esc(g.label)}</a>`).join('\n        ')}
        <a href="/install/#migration">GIMP 3+ migration</a>
        <a href="/submit/">Submit an extension</a>
        <a href="https://docs.gimp.org" target="_blank" rel="noopener noreferrer">GIMP documentation ↗</a>
      </div>
      <div class="foot-col">
        <h2>About</h2>
        <a href="/about/">About us</a>
        <a href="/how-we-test/">How we test</a>
        <a href="/contact/">Contact &amp; corrections</a>
        <a href="https://www.reddit.com/r/gimp_plugins/" target="_blank" rel="noopener noreferrer">r/gimp_plugins ↗</a>
        <a href="https://www.gimp.org" target="_blank" rel="noopener noreferrer">gimp.org ↗</a>
        <a href="https://discuss.pixls.us" target="_blank" rel="noopener noreferrer">pixls.us forum ↗</a>
        <a href="https://gitlab.gnome.org/GNOME/gimp" target="_blank" rel="noopener noreferrer">GIMP source ↗</a>
        <a href="https://gmic.eu" target="_blank" rel="noopener noreferrer">G'MIC project ↗</a>
      </div>
    </div>
    ${languageNav(canonicalPath)}
    <div class="foot-bottom">
      <span>© 2026 — gimpplugins.com is an independent community directory and is not affiliated with GIMP or the listed plugin authors.</span>
      <span>All extensions remain the property of their authors.</span>
    </div>
  </div>
</footer>
<div id="scrim"></div>
<div id="modalRoot"></div>
<div id="toasts" role="status" aria-live="polite"></div>
<script type="module" src="${jsFile}"></script>`}
${canonicalPath === '/404.html' ? '' : analyticsScript}
</body>
</html>`;
}

// Clean dist/
fs.rmSync(dist, { recursive: true, force: true });

// Write hashed assets + data + static metadata + images
writeFile(markFile.slice(1), mark);
writeFile(fontFile.slice(1), font);
writeFile('assets/Inter-LICENSE.txt', fs.readFileSync(path.join(root, 'fonts/Inter-LICENSE.txt')));
writeFile(`assets/${submitName}`, submit);
writeFile(cssFile.slice(1), css);
writeFile(jsFile.slice(1), js);
writeFile(`assets/${sharedName}`, shared);
writeFile(`assets/${catalogName}`, catalogModule);
writeFile('data/categories.json', JSON.stringify(cats, null, 2) + '\n');
writeFile('data/plugins.json', JSON.stringify(plugins, null, 2) + '\n');
const srcImgDir = path.join(root, 'images');
if (fs.existsSync(srcImgDir)) {
  fs.cpSync(srcImgDir, path.join(dist, 'images'), { recursive: true });
}
const brandDir = path.join(srcImgDir, 'brand');
fs.copyFileSync(path.join(brandDir, 'mark.svg'), path.join(dist, 'favicon.svg'));
fs.copyFileSync(path.join(brandDir, 'favicon.ico'), path.join(dist, 'favicon.ico'));
fs.copyFileSync(path.join(brandDir, 'favicon.png'), path.join(dist, 'favicon.png'));
writeFile('site.webmanifest', JSON.stringify({
  name: 'gimpplugins',
  short_name: 'gimpplugins',
  description: 'Free and open source plugins, GEGL filters, scripts, brushes and themes for GIMP.',
  start_url: '/',
  display: 'standalone',
  background_color: '#202022',
  theme_color: '#1a1a1c',
  icons: [
    { src: '/images/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/images/brand/icon-512.png', sizes: '512x512', type: 'image/png' }
  ]
}, null, 2) + '\n');

const sitemapUrls = [];
const addUrl = (p) => {
  sitemapUrls.push(`${SITE_URL}${p}`);
};

// 1. Home page
const counts = {};
plugins.forEach((p) => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
const tc = {};
plugins.forEach((p) => { tc[p.type] = (tc[p.type] || 0) + 1; });
const byId = (id) => plugins.find((p) => p.id === id);
const pickByIds = (ids) => ids.map(byId).filter(Boolean);
const featuredCards = pickByIds(['gmic', 'resynthesizer', 'batcher', 'gegl-effects']);
const moreV3Cards = pickByIds(['openvino', 'openfill', 'smart-objects', 'wavelet-decompose']);
const legacyCards = pickByIds(['bimp', 'export-layers', 'fx-foundry', 'elsamuko']);
const recent = plugins.slice().sort((a, b) => (b.upd > a.upd ? 1 : -1)).slice(0, 5);
const v3n = plugins.filter((p) => supportsGimp3(p)).length;
const compatRowsAll = plugins
  .map((p) => {
    const rec = compatibilityRecords.get(p.slug);
    const t = rec?.tested?.[0] || null;
    const isTested = Boolean(t);
    const status = t
      ? (p.builtIn
          ? 'Built in'
          : t.passed === false
            ? 'Issues detected'
            : /preview error/i.test(t.result || '')
              ? 'Preview issues'
              : 'Working')
      : p.builtIn
        ? 'Built in'
        : p.v.length
          ? 'Developer documented'
          : 'Unverified';
    const vers = new Set();
    if (supportsGimp3(p)) vers.add('3');
    if (p.v.includes('3.2') || p.v.includes('3.2+') || p.v.includes('3.x') || p.confirmedVersions?.includes('3.2')) vers.add('3.2');
    if (t?.gimp === '3.2.8') vers.add('3.2.8');
    if (p.v.includes('3.0') || p.v.includes('3.x') || p.confirmedVersions?.includes('3.0')) vers.add('3.0');
    if (p.v.includes('2.10')) vers.add('2.10');
    const osList = p.os.map(o => o === 'Win' ? 'windows' : o === 'macOS' ? 'mac' : 'linux');
    return { p, t, isTested, status, vers: [...vers], osList };
  })
  .sort((a, b) => Number(b.isTested) - Number(a.isTested) || (b.t?.date || '').localeCompare(a.t?.date || '') || a.p.featured - b.p.featured);
const testedCount = compatRowsAll.filter(r => r.isTested).length;
const guideHref = guide => Object.hasOwn(taskExtras, guide.slug) ? `/${guide.slug}/` : `/guides/${guide.slug}/`;
const guideLinks = guides.slice(0, 3).map(g => `<a class="pop-chip" href="${guideHref(g)}">${esc(g.label)}</a>`).join('')
  + '<a class="pop-chip" href="/guides/">All tutorials</a>';
const homeTasks = [
  ['Remove unwanted objects', 'Resynthesizer', '/plugins/resynthesizer/'],
  ['Remove image backgrounds', 'Background removal guide', '/remove-background/'],
  ['Resize multiple images', 'Batcher', '/plugins/batcher/'],
  ['Apply artistic photo filters', "G'MIC-Qt", '/plugins/gmic-plugin/'],
  ['Add Photoshop-style layer effects', 'GEGL Effects', '/plugins/gegl-effects/'],
  ['Generate images using AI', 'OpenVINO AI Plugins', '/plugins/openvino/'],
  ['Use generative fill', 'OpenFill', '/plugins/openfill/'],
  ['Upscale low-resolution photos', 'Image upscaling guide', '/guides/upscale-images/'],
  ['Retouch portraits', 'Wavelet Decompose', '/plugins/wavelet-decompose/'],
  ['Export layers as separate images', 'Export Layers', '/plugins/export-layers/'],
  ['Open RAW photographs', 'RAW image guide', '/guides/open-raw-images/'],
  ['Make GIMP look like Photoshop', 'Photoshop migration guide', '/photoshop-to-gimp/']
];
const homeFaqs = [
  ['Where can I download free GIMP plugins?', 'Find free GIMP plugins right here on GIMPPlugins.com alongside direct links to original developer websites and open-source repositories. Every listing includes downloads, compatibility details and installation instructions.'],
  ['What are the best plugins for GIMP 3?', "Popular GIMP 3 plugins include G'MIC-Qt for 650+ image filters, Batcher for batch processing, Resynthesizer for object removal, GEGL Effects for layer styling and OpenVINO for local AI workflows."],
  ['Do GIMP 2.10 plugins work with GIMP 3?', 'Many GIMP 2.10 plugins require updated builds or community ports before running in GIMP 3. Check our plugin compatibility tracker or individual listings before installing.'],
  ['How do I install plugins in GIMP?', 'Download the package matching your GIMP version and OS, extract it if it is a ZIP archive, and copy the files into the matching plug-ins, scripts or gegl-0.4/plug-ins directory. Restart GIMP afterward.'],
  ['Where is the GIMP plugins folder?', 'Open GIMP and go to Edit → Preferences → Folders → Plug-Ins to see the exact directories configured on your system.'],
  ['Are GIMP plugins free?', 'Most plugins listed here are free and open source. Check each listing for its license, hardware requirements and any optional external backend requirements.'],
  ['Does GIMP support AI plugins?', 'Yes. Third-party tools such as OpenVINO AI Plugins and OpenFill bring local AI image generation, upscaling and inpainting to compatible GIMP installations.'],
  ['Why is my GIMP plugin not showing up?', 'Common causes include GIMP version mismatches, copying into the wrong folder, extra nested subfolders, missing dependencies or missing executable permissions on Linux and macOS.'],
  ['What is the difference between a GIMP plugin and a script?', 'A plugin adds compiled, Python or GEGL operations that extend GIMP directly. A script automates existing GIMP commands using Script-Fu (Scheme).'],
  ['Is GIMPPlugins.com an official GIMP website?', 'No. GIMPPlugins.com is an independent community directory. The official GIMP application website is gimp.org.']
];
const homeFaqSchema = {
  '@type': 'FAQPage',
  mainEntity: homeFaqs.map(([name, text]) => ({
    '@type': 'Question',
    name,
    acceptedAnswer: { '@type': 'Answer', text }
  }))
};

const homeTitle = 'GIMP Plugins – Free Downloads, Extensions & Scripts';
const homeHeading = 'Free GIMP Plugins, Extensions & Scripts';
const homeIntro = 'Discover free GIMP plugins for photo editing, AI image generation, object removal, batch processing and graphic design. Check compatibility with GIMP 3 and GIMP 2.10, explore our hands-on testing results and find downloads from developers and community maintainers.';
const homeMetaDesc = 'Find free GIMP plugins, extensions, scripts and filters. Check GIMP 3 compatibility, download from original sources and follow step-by-step installation guides.';
const homeBody = `<section class="hero"><div class="wrap"><h1>${esc(homeHeading)}</h1><p class="sub">${esc(homeIntro)}</p><form class="hero-search" id="heroSearch" role="search">${I('search')}<input id="heroQ" type="text" placeholder="Search plugins or tasks, e.g. remove objects, batch resize, G'MIC…" autocomplete="off" aria-label="Search extensions"><button class="btn btn-primary btn-sm" type="submit">Search</button></form><div class="hero-actions"><a class="btn btn-contrast btn-lg" href="/extensions/">Browse All Plugins</a><a class="btn btn-secondary btn-lg" href="/extensions/gimp-3/">GIMP 3 Plugins</a><a class="btn btn-secondary btn-lg" href="/compatibility/">Check Compatibility</a></div><p class="sub" style="margin-top:12px"><a class="link" href="/install/">How to Install GIMP Plugins &rarr;</a></p><div class="hero-stats"><div><b>${plugins.length}</b>GIMP Extensions</div><div><b>${v3n}</b>for GIMP 3</div><div><b>${testedCount}</b>manually tested</div></div><div class="hero-trust"><span>Free and open source</span><span>Developer and community downloads</span><span>Independent compatibility testing</span><span>Installation guides included</span></div><div class="hero-pop"><span>How to</span>${guideLinks}</div></div></section>
<div class="home-sections">
<section class="section" id="featured"><div class="sec-head"><div><h2>Featured GIMP Plugins</h2><p class="sub">Popular, manually tested tools for GIMP 3.2.8 on Windows.</p></div><a class="see-all" href="/extensions/?type=plugin">See all ${I('arrowR')}</a></div><div class="grid4">${featuredCards.map(cardHTML).join('')}</div></section>
<section class="section" id="tasks"><div class="sec-head"><div><h2>Find a GIMP Plugin for Your Task</h2><p class="sub">Pick what you want to do and jump straight to the right plugin, built-in tool or guide.</p></div></div><div class="task-grid">${homeTasks.map(([task, target, href]) =>
  href === '/plugins/export-layers/'
    ? `<div class="task-card"><b>${esc(task)}</b><span><a class="link" href="/plugins/batcher/">GIMP 3: Batcher</a> · <a class="link" href="/plugins/export-layers/">2.10: Export Layers</a></span></div>`
    : `<a class="task-card" href="${href}"><b>${esc(task)}</b><span>${esc(target)} &rarr;</span></a>`).join('')}</div></section>
<section class="section" id="compatibility-summary"><div class="sec-head"><div><h2>GIMP Plugin Compatibility Checker</h2><p class="sub">Filter by GIMP version, operating system or task using our real test results and documented compatibility data.</p></div><a class="see-all" href="/compatibility/">View all reports ${I('arrowR')}</a></div>
<div id="homeCompatChecker">
  <div class="compat-checker-controls" hidden>
    <label>Show <select id="hcScope"><option value="tested" selected>Manually tested (${testedCount})</option><option value="all">All extensions (${plugins.length})</option></select></label>
    <label>GIMP <select id="hcVer"><option value="">All versions</option><option value="3.2.8">GIMP 3.2.8 (tested)</option><option value="3.2">GIMP 3.2</option><option value="3.0">GIMP 3.0</option><option value="2.10">GIMP 2.10</option></select></label>
    <label>OS <select id="hcOs"><option value="">All platforms</option><option value="windows">Windows</option><option value="linux">Linux</option><option value="mac">macOS</option></select></label>
    <label>Task <select id="hcTask"><option value="">All tasks</option><option value="ai">AI editing</option><option value="retouch">Object removal &amp; retouch</option><option value="batch,export">Batch &amp; export</option><option value="raw,correct">Photography &amp; RAW</option><option value="fx,paint,transform,anim">Effects &amp; design</option><option value="ui,script">UI &amp; scripts</option></select></label>
    <button type="button" class="btn btn-secondary btn-sm" id="hcReset">Reset</button>
    <span class="compat-checker-count" id="hcCount">Showing ${testedCount} of ${compatRowsAll.length} listings</span>
  </div>
  <div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Plugin</th><th>Version</th><th>GIMP</th><th>Platform</th><th>Tested</th><th>Result</th></tr></thead><tbody>${compatRowsAll.map(({ p, t, isTested, status, vers, osList }) => `<tr${isTested ? '' : ' hidden'} data-tested="${isTested ? '1' : '0'}" data-versions="${esc(vers.join(' '))}" data-platforms="${esc(osList.join(' '))}" data-cat="${esc(p.cat)}"><td><a class="link" href="${pluginHref(p)}">${esc(p.name)}</a></td><td>${esc(t ? t.release : (p.upd || '—'))}</td><td>${esc(t ? t.gimp : (p.v.length ? p.v.map(gimpVersionLabel).join(', ') : 'Unverified'))}</td><td>${esc(t ? t.os : osNames(p).join(', '))}</td><td>${esc(t ? t.date : '—')}</td><td><a class="link" href="${pluginHref(p)}${isTested ? '#compatibility-evidence' : ''}">${esc(status)} &rarr;</a></td></tr>`).join('')}</tbody></table></div>
</div>
<div class="compat-alerts">
  <div class="compat-alert"><b>PhotoGIMP — Compatibility issues</b>Layout and B/V shortcut issues observed on GIMP 3.2.8 Windows. <a href="/plugins/photogimp/">Read test report &rarr;</a></div>
  <div class="compat-alert"><b>BIMP — GIMP 2.10 only</b>Original build is incompatible with GIMP 3. Use <a href="/plugins/batcher/">Batcher</a> instead (verified on GIMP 3.2.8).</div>
  <div class="compat-alert"><b>Liquid Rescale — Linux port</b>Original 0.7.1 is incompatible with GIMP 3. A community port exists for native Linux 3.2. <a href="/plugins/liquid-rescale/">Details &rarr;</a></div>
</div>
<details class="home-badge-legend"><summary>Compatibility badge definitions</summary><div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Status</th><th>Meaning</th></tr></thead><tbody>
<tr><td>Verified by us</td><td>Manually tested on the specified GIMP version and OS</td></tr>
<tr><td>Developer supported</td><td>Compatibility documented by the upstream developer</td></tr>
<tr><td>Community reported</td><td>Compatibility reported by another user</td></tr>
<tr><td>Built in</td><td>Included directly inside GIMP — no download needed</td></tr>
<tr><td>Known issues</td><td>Problems identified during testing</td></tr>
<tr><td>Incompatible</td><td>Specific version or build confirmed incompatible</td></tr>
<tr><td>Unverified</td><td>Insufficient compatibility evidence yet</td></tr>
</tbody></table></div></details></section>
<section class="section"><div class="sec-head"><div><h2>More Plugins for GIMP 3</h2><p class="sub">AI generation, generative fill, editable Smart Objects and built-in frequency separation.</p></div><a class="see-all" href="${versionPath('3.x')}">See all ${I('arrowR')}</a></div><div class="grid4">${moreV3Cards.map(cardHTML).join('')}</div></section>
<section class="section"><div class="sec-head"><div><h2>Browse Plugins by Category</h2></div></div><div class="cat-grid">${cats.map((c) => `<a class="cat-tile" href="${catHref(c.id)}">${I(c.icon)}<b>${esc(c.name)}</b><span>${counts[c.id] || 0}</span></a>`).join('')}</div></section>
<section class="section" id="versions"><div class="sec-head"><div><h2>Find Plugins for Your GIMP Version</h2><p class="sub">Check <strong>Help &rarr; About GIMP</strong> first, then browse builds compatible with your release.</p></div></div><div class="ver-grid">
<a class="ver-card" href="/extensions/gimp-3-2/"><h3>GIMP 3.2 Plugins</h3><p>Explore plugins, extensions and GEGL filters for GIMP 3.2, including manually tested downloads and known issues.</p><span class="ver-cta">Browse GIMP 3.2 plugins &rarr;</span></a>
<a class="ver-card" href="/extensions/gimp-3/"><h3>GIMP 3 Plugins</h3><p>Discover AI tools, filters, batch utilities and design extensions developed or updated for GIMP 3.</p><span class="ver-cta">Browse GIMP 3 plugins &rarr;</span></a>
<a class="ver-card" href="/extensions/gimp-2-10/"><h3>GIMP 2.10 Plugins</h3><p>Find legacy plugins, Python extensions and Script-Fu collections built for GIMP 2.10 installations.</p><span class="ver-cta">Browse GIMP 2.10 plugins &rarr;</span></a>
</div></section>
<section class="section"><div class="sec-head"><div><h2>GIMP 2.10 Plugins &amp; Legacy Scripts</h2><p class="sub">Classic extensions and Script-Fu collections for GIMP 2.10 setups.</p></div><a class="see-all" href="/extensions/?type=script">See scripts ${I('arrowR')}</a></div><div class="grid4">${legacyCards.map(cardHTML).join('')}</div></section>
<section class="section" id="recent"><div class="sec-head"><div><h2>Recently Updated GIMP Plugins</h2><p class="sub">Latest upstream releases in the directory. <a class="link" href="/extensions/gimp-3-2/">Explore GIMP 3.2 changes</a></p></div><a class="see-all" href="/extensions/?sort=updated">See all</a></div><div class="rows">${recent.map(rowHTML).join('')}</div></section>
<section class="section" id="install-overview"><div class="sec-head"><div><h2>How to Install GIMP Plugins</h2><p class="sub">Installation depends on plugin type, operating system and GIMP version. <a class="link" href="/guides/missing-plugins/">Fix missing plugins &rarr;</a></p></div></div><div class="ver-grid">
<a class="ver-card" href="/install/windows/"><h3>Windows</h3><p>Open Edit &rarr; Preferences &rarr; Folders &rarr; Plug-Ins to find your active directory, copy extracted files and restart GIMP.</p><span class="ver-cta">Windows installation guide &rarr;</span></a>
<a class="ver-card" href="/install/linux/"><h3>Linux</h3><p>Use distribution packages, Flatpak extensions or manual plug-ins folders matching how GIMP is installed.</p><span class="ver-cta">Linux installation guide &rarr;</span></a>
<a class="ver-card" href="/install/mac/"><h3>macOS</h3><p>Check for compatible macOS builds and follow instructions matching your GIMP version and Apple Silicon or Intel chip.</p><span class="ver-cta">macOS installation guide &rarr;</span></a>
</div></section>
<section class="section"><div class="sec-head"><div><h2>Popular GIMP Tutorials</h2></div><a class="see-all" href="/guides/">All tutorials ${I('arrowR')}</a></div><div class="task-grid"><a class="task-card" href="/remove-objects/"><b>Object removal</b><span>Read guide &rarr;</span></a><a class="task-card" href="/guides/batch-resize-images/"><b>Batch resizing</b><span>Read guide &rarr;</span></a><a class="task-card" href="/guides/upscale-images/"><b>Image upscaling</b><span>Read guide &rarr;</span></a><a class="task-card" href="/remove-background/"><b>Background removal</b><span>Read guide &rarr;</span></a></div></section>
<section class="section collection-intro"><h2>What Are GIMP Plugins?</h2><p>GIMP plugins extend the GNU Image Manipulation Program with extra filters, automated batch workflows, new format support and specialized photo-editing tools. Popular examples include G&#39;MIC-Qt for image filters, Resynthesizer for object removal, Batcher for bulk conversion and GEGL Effects for layer styles.</p><div class="home-table-wrap"><table class="workflow-table"><thead><tr><th>Extension type</th><th>Purpose</th></tr></thead><tbody>
<tr><td>Plugins</td><td>Add image editing tools and specialized functionality</td></tr>
<tr><td>Script-Fu scripts</td><td>Automate editing operations using Scheme</td></tr>
<tr><td>Python plugins</td><td>Add custom tools and automated workflows</td></tr>
<tr><td>GEGL operations</td><td>Introduce image processing filters and visual effects</td></tr>
<tr><td>Brushes</td><td>Add painting and drawing resources</td></tr>
<tr><td>Gradients</td><td>Create reusable color transitions</td></tr>
<tr><td>Palettes</td><td>Organize reusable color collections</td></tr>
<tr><td>Themes</td><td>Customize the appearance and layout of GIMP</td></tr>
</tbody></table></div></section>
<section class="section collection-intro" id="how-we-test"><h2>How We Test GIMP Plugins</h2><p>GIMPPlugins.com is an independent directory — not affiliated with gimp.org. We review official developer documentation, verify upstream release downloads and manually install and test selected plugins on real GIMP versions (currently ${testedCount} manually tested listings on GIMP 3.2.8 for Windows).</p><p>Each tested listing records the plugin version, GIMP version, operating system, test date and honest findings — including failed layouts or preview errors when they occur. Listings we have not personally tested are clearly marked as developer-documented, community-reported or unverified. Every download links directly to the original developer source.</p></section>
<section class="faq-section" id="home-faq"><h2>Frequently Asked Questions</h2><div class="faq-list">${homeFaqs.map(([q, a]) => `<details class="faq-item"><summary><span>${esc(q)}</span><span class="faq-chev" aria-hidden="true"></span></summary><div class="faq-answer"><p>${esc(a)}</p></div></details>`).join('')}</div></section>
<section class="cta"><div><h3>Built something for GIMP?</h3><p>Submit it to the directory. Every listing links directly to your official upstream source.</p></div><a class="btn btn-primary" href="/submit/">${I('upload')}Submit an extension</a></section></div>`;
writeFile('index.html', layout({
  title: homeTitle,
  description: homeMetaDesc,
  canonicalPath: '/',
  body: homeBody,
  schema: {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: 'GIMPPlugins.com',
    alternateName: 'GIMP Plugins',
    description: 'An independent directory of free GIMP plugins, extensions, scripts, installation guides and compatibility reports.',
    inLanguage: 'en',
    publisher: { '@id': PUBLISHER_ID },
    hasPart: homeFaqSchema
  }
}));
addUrl('/');

for (const page of [
  {
    path: '/compatibility/', title: 'GIMP plugin compatibility tracker',
    description: 'Compare GIMP 2.10, 3.0 and 3.2 plugin support by platform, check developer sources and find replacements for older tools.',
    content: trackerHTML(plugins)
  },
  {
    path: '/extensions/gimp-3-2/', title: 'GIMP 3.2 plugins and downloads',
    description: 'Find GIMP 3.2 plugins for linked layers, generative fill, editable warps and batch processing, with author downloads and upgrade notes.',
    content: gimp32HTML(plugins, cardHTML)
  }
]) {
  const trail = [HOME, DIRECTORY, { name: page.title, path: page.path }];
  writeFile(`${page.path.slice(1)}index.html`, layout({
    title: `${page.title} | gimpplugins`, description: page.description, canonicalPath: page.path,
    nav: 'plugins', trail, schema: { '@type': 'CollectionPage' },
    body: `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
      <h1 class="page-h1">${page.title}</h1>${page.content}</div></div>`
  }));
  addUrl(page.path);
}

for (const page of [
  {
    path: '/how-we-test/',
    title: 'How We Test GIMP Plugins – Testing Methodology',
    h1: 'How We Test GIMP Plugins',
    description: 'Learn how GIMPPlugins.com tests GIMP plugins, assigns compatibility badges, documents failed tests and handles corrections and updates.',
    schema: { '@type': 'AboutPage' },
    content: howWeTestHTML(compatRowsAll.filter(r => r.isTested))
  },
  {
    path: '/about/',
    title: 'About GIMPPlugins.com – Independent GIMP Plugin Directory',
    h1: 'About GIMPPlugins.com',
    description: 'About GIMPPlugins.com — an independent directory for finding, checking compatibility and installing free GIMP plugins, scripts and extensions.',
    schema: { '@type': 'AboutPage' },
    content: aboutHTML({ total: plugins.length, v3Count: v3n, testedCount, catCount: cats.length })
  },
  {
    path: '/contact/',
    title: 'Contact, Corrections & Removal Requests | GIMPPlugins.com',
    h1: 'Contact, Corrections & Removal Requests',
    description: 'Report broken downloads, outdated GIMP compatibility statuses, corrections or removal requests to GIMPPlugins.com.',
    schema: { '@type': 'ContactPage' },
    content: contactHTML()
  },
  {
    path: '/plugin-folder/',
    title: 'GIMP Plugins Folder Finder (Windows, Linux, macOS)',
    h1: 'GIMP Plugins Folder Finder',
    description: 'Find the exact GIMP 3.2, GIMP 3.0 and GIMP 2.10 folder for plugins, GEGL filters, Script-Fu scripts, brushes and themes on Windows, Linux and macOS.',
    schema: {
      '@type': 'WebPage',
      hasPart: {
        '@type': 'FAQPage',
        mainEntity: pluginFolderFaqs().map(([name, text]) => ({
          '@type': 'Question',
          name,
          acceptedAnswer: { '@type': 'Answer', text }
        }))
      }
    },
    content: pluginFolderHTML()
  }
]) {
  const trail = [HOME, { name: page.h1, path: page.path }];
  writeFile(`${page.path.slice(1)}index.html`, layout({
    title: page.title,
    description: page.description,
    canonicalPath: page.path,
    nav: page.path === '/plugin-folder/' ? 'docs' : '',
    trail,
    schema: page.schema,
    body: `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}<h1 class="page-h1">${esc(page.h1)}</h1>${page.content}</div></div>`
  }));
  addUrl(page.path);
}

const guideIndex = { name: 'Tutorials', path: '/guides/' };
const guideTrailRoot = [HOME, guideIndex];
writeFile('guides/index.html', layout({
  title: 'GIMP tutorials for editing, plugins and brushes | GIMP Plugins',
  description: 'Learn how to install and troubleshoot GIMP extensions, edit photos, paint, remove backgrounds and export images with step-by-step tutorials.',
  canonicalPath: guideIndex.path, nav: 'docs', trail: guideTrailRoot,
  body: `<div class="page"><div class="wrap">${breadcrumbsHTML(guideTrailRoot)}
    <h1 class="page-h1">GIMP tutorials</h1>
    <p class="page-lead">Setting up a new extension? <a class="link" href="/install/">Find your installation folder</a>.</p>
    <section class="related-plugins"><h2>Choose a task</h2><div>
      ${guides.map(g => `<a href="${guideHref(g)}"><strong>${esc(g.title)}</strong><span>${esc(g.description)}</span></a>`).join('')}
    </div></section></div></div>`
}));
addUrl(guideIndex.path);

for (const guide of guides) {
  const path = guideHref(guide);
  const trail = [...guideTrailRoot, { name: guide.label, path }];
  writeFile(`events/guide/${guide.slug}.txt`, 'ok');
  const options = guide.choices.map(([id, reason]) => {
    const plugin = byId(id);
    if (!plugin) throw new Error(`Unknown plugin ${id} in ${path}`);
    return `<a href="${pluginHref(plugin)}" data-event="guide/${guide.slug}"><strong>${esc(plugin.name)}</strong><span>${esc(reason)}</span></a>`;
  });
  const body = `<div class="page"><div class="wrap">
    ${breadcrumbsHTML(trail)}
    <article class="docs task-guide">
      <h1>${esc(guide.title)}</h1>
      <p class="lead">${esc(guide.answer)}</p>
      <ol>${guide.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
      ${taskExtras[guide.slug] || ''}
      ${guide.slug === 'missing-plugins' ? disabledPluginHelp : ''}
      <section class="related-plugins"><h2>${esc(guide.question)}</h2><div>${options.join('')}</div></section>
      <p><a class="link" href="/install/">Find the installation folder for your operating system</a></p>
      <h2>Documentation</h2>
      <ul>${guide.sources.map(([name, url]) => `<li><a class="link" href="${esc(url)}">${esc(name)}</a></li>`).join('')}</ul>
    </article>
  </div></div>`;
  writeFile(`${path.slice(1)}index.html`, layout({
    title: `${guide.title} | GIMP Plugins`,
    description: guide.description,
    canonicalPath: path, body, trail, nav: 'docs',
    schema: {
      '@type': 'TechArticle',
      headline: guide.title,
      inLanguage: 'en',
      citation: guide.sources.map(([, url]) => url),
      mentions: guide.choices.map(([id]) => ({ name: byId(id).name, url: SITE_URL + pluginHref(byId(id)), '@type': byId(id).type === 'brush' ? 'CreativeWork' : 'SoftwareApplication' }))
    }
  }));
  addUrl(path);
}

// Helper for directory pages (/extensions/ and /categories/<slug>/)
function renderDirectoryBody({ catId = '', heading, sub, items, trail = null, help = '' }) {
  const sidebar = `<aside class="home-nav" id="sidebar" aria-label="Browse and filter"><div class="home-nav-head"><strong>${I('filter')}Browse</strong><button type="button" class="icon-btn sb-close" data-action="filters-close" aria-label="Close menu">${I('x')}</button></div><div class="nav-caption">DISCOVER</div><a href="/">${I('grid')} Overview</a><a class="${!catId ? 'home-active' : ''}" href="/extensions/">${I('search')} All extensions <small>${plugins.length}</small></a><a href="/extensions/?type=plugin">${I('layers')} Plugins <small>${tc.plugin || 0}</small></a><a href="/extensions/?type=script">${I('terminal')} Scripts <small>${tc.script || 0}</small></a><a href="/extensions/?type=brush">${I('brush')} Brushes <small>${tc.brush || 0}</small></a><a href="/extensions/?type=theme">${I('palette')} Themes <small>${tc.theme || 0}</small></a><div class="nav-caption">CATEGORIES</div>${cats.map((c) => `<a class="${catId === c.id ? 'home-active' : ''}" href="${catHref(c.id)}">${I(c.icon)} ${esc(c.name)} <small>${counts[c.id] || 0}</small></a>`).join('')}<div class="nav-caption">FILTERS</div><div class="browse-filters"><div class="seg" role="group" aria-label="GIMP version or engine"><button type="button" data-action="ver" data-ver="all" class="on">Any</button><button type="button" data-action="ver" data-ver="3.x">3+</button><button type="button" data-action="ver" data-ver="2.10">2.10</button><button type="button" data-action="ver" data-ver="GEGL">GEGL</button></div><label class="sb-check"><input type="checkbox" data-filter-oss>Open source license</label><label class="sb-check" title="Bookmarks are saved locally in this browser"><input type="checkbox" data-filter-saved>Saved locally<span class="cnt">0</span></label><button type="button" class="sb-clear" data-action="clear-filters">Clear filters</button></div><div class="nav-caption">RESOURCES</div><a href="/install/">${I('box')} Installation guide</a><a href="/submit/">${I('upload')} Submit an extension</a></aside>`;
  return `<div class="browse-shell" data-limit="${items.length}"${catId ? ` data-cat="${esc(catId)}"` : ''}>${sidebar}<div class="home-main">${trail ? breadcrumbsHTML(trail) : ''}<div class="home-intro"><div class="intro-copy"><div class="intro-kicker">THE COMMUNITY DIRECTORY</div><h1>${esc(heading)}</h1><p>${esc(sub)}</p><form class="home-search" id="discSearchForm" role="search">${I('search')}<input id="discSearch" type="text" autocomplete="off" aria-label="Search directory" placeholder="Search plugins, GEGL filters, scripts…"><button class="btn btn-primary btn-sm" type="submit">Search</button></form><div class="quick-links" id="quickLinks"><button type="button" data-action="quick-ver" data-ver="3.x">GIMP 3+</button><button type="button" data-action="quick-ver" data-ver="2.10">GIMP 2.10</button><button type="button" data-action="quick-ver" data-ver="GEGL">GEGL</button><button type="button" data-action="quick-saved" title="Bookmarks are saved locally in this browser">Saved locally</button><a href="/install/">Install guide \u2197</a></div></div><div class="intro-art" aria-hidden="true"><svg viewBox="0 0 260 200" fill="none"><rect x="36" y="26" width="188" height="148" rx="9" fill="#202b3c" stroke="#64748b"/><path d="M36 51h188" stroke="#64748b"/><circle cx="49" cy="39" r="3" fill="#94a3b8"/><circle cx="60" cy="39" r="3" fill="#94a3b8"/><rect x="49" y="63" width="25" height="98" rx="3" fill="#344258"/><rect x="85" y="63" width="125" height="98" rx="3" fill="#c4cddd"/><path d="M85 142l43-54 31 35 22-24 29 43v19H85z" fill="#6783ad"/><circle cx="181" cy="84" r="10" fill="#f1d6a0"/><path d="M101 73h93v77h-93z" stroke="white" stroke-dasharray="4 4"/><rect x="159" y="119" width="80" height="62" rx="7" fill="#182337" stroke="#8298ba"/><path d="M174 136h50m-50 14h50m-50 14h50" stroke="#8298ba" stroke-width="2"/><circle cx="190" cy="136" r="4" fill="#e0eaff"/><circle cx="211" cy="150" r="4" fill="#e0eaff"/><circle cx="184" cy="164" r="4" fill="#e0eaff"/></svg></div></div>${help}<div class="browse-bar"><button type="button" class="btn btn-secondary btn-sm" id="btnFilters" data-action="filters-open">${I('filter')}Filters</button><span class="disc-count" id="discCount">Showing ${items.length} of ${items.length} extensions</span><div class="sel-wrap"><select id="sortSel" aria-label="Sort by"><option value="featured" selected>Featured</option><option value="updated">Recently updated</option><option value="v3">GIMP 3+ first</option><option value="az">Name (A\u2013Z)</option></select></div><div class="view-toggle" role="group" aria-label="View"><button type="button" data-action="view" data-view="grid" class="on" aria-label="Grid view">${I('grid')}</button><button type="button" data-action="view" data-view="list" aria-label="List view">${I('list')}</button></div></div><h2 class="sr-only">Extension results</h2><div id="results"><div class="home-cards">${items.map(cardHTML).join('')}</div></div><section class="cta"><div><h3>Built something for GIMP?</h3><p>Submit an extension to the community directory with its official upstream link.</p></div><a class="btn btn-secondary" href="/submit/">Submit an extension</a></section></div></div>`;
}

// 2. /extensions/
const allSorted = plugins.slice().sort((a, b) => a.featured - b.featured);
writeFile('extensions/index.html', layout({
  title: 'Browse GIMP Extensions by Version and Category | gimpplugins',
  description: 'Search the GIMP extension directory and filter plugins, scripts, brushes and themes by GIMP version, category or engine.',
  canonicalPath: '/extensions/',
  nav: 'plugins',
  schema: collectionSchema(allSorted),
  body: renderDirectoryBody({ heading: 'GIMP extension directory', sub: 'Search by name or filter by version, category, and extension type.', items: allSorted })
}));
addUrl('/extensions/');

const migrationHTML = `<section class="collection-intro docs" id="migration">
  <p><a href="/extensions/gimp-3-2/">What’s new for GIMP 3.2</a> · <a href="/compatibility/">Compare 2.10, 3.0 and 3.2 compatibility</a></p>
  <h2>What to use when moving from GIMP 2.10 to GIMP 3</h2>
  <ul>
    <li>Use <a href="/plugins/batcher/">Batcher</a> to process folders of images or export layers. Its upstream instructions require version 1.2.2 or later for GIMP 3.2.</li>
    <li>Use the <a href="/plugins/resynthesizer/">GIMP 3 release of Resynthesizer</a> for texture synthesis and Heal Selection. Check the release for a package or build instructions for your system.</li>
    <li>Use GIMP’s built-in <a href="/plugins/dds/">DDS support</a> or <a href="/plugins/wavelet-decompose/">Wavelet Decompose filter</a>.</li>
  </ul>
</section>`;
const gimp210Help = `<section class="collection-intro docs">
  <h2>What to install on GIMP 2.10</h2>
  <ul>
    <li><a href="/plugins/gmic-plugin/">G’MIC</a> adds a library of image effects. Pick a GIMP 2.10 build for your platform from upstream.</li>
    <li><a href="/plugins/export-layers/">Export Layers</a> saves layers as separate files. Check the upstream release notes for the older GIMP 2.10 branch and its Python requirements.</li>
    <li><a href="/plugins/wavelet-decompose/">Wavelet Decompose</a> is built in. Open <strong>Filters → Enhance → Wavelet Decompose</strong> to separate texture and tones without downloading a plug-in.</li>
  </ul>
</section>`;
for (const collection of [
  {
    version: '3.x',
    heading: 'GIMP 3+ plugins and extensions',
    summary: 'Browse extensions listed for GIMP 3+, including Python plugins and workspace themes.',
    guidance: 'When upgrading from GIMP 2.10, look for a release built for GIMP 3 and your operating system. GIMP 3 changed its plug-in API, so older binaries and Python 2 plug-ins generally need a port. Follow the project’s installation instructions for your exact release.',
    source: 'https://www.gimp.org/release-notes/gimp-3.0.html',
    sourceName: 'GIMP 3.0 release notes',
    other: '2.10'
  },
  {
    version: '2.10',
    heading: 'GIMP 2.10 plugins and extensions',
    summary: 'Browse extensions listed for GIMP 2.10, including filters and image export tools.',
    guidance: 'Choose the release made for GIMP 2.10. A project may put its GIMP 3 build at the top of its releases page, with a separate older version for GIMP 2.10. Some Python plug-ins also need Python 2 support in the GIMP package you installed.',
    source: 'https://www.gimp.org/release-notes/gimp-3.0.html',
    sourceName: 'GIMP plug-in migration notes',
    other: '3.x'
  }
]) {
  const { version, heading, summary, guidance, source, sourceName, other } = collection;
  const path = versionPath(version);
  const trail = [HOME, DIRECTORY, { path, name: `GIMP ${gimpVersionLabel(version)}` }];
  const items = allSorted.filter((p) => version === '3.x' ? supportsGimp3(p) : p.v.includes(version));
  const body = `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
    <header class="collection-intro">
      <h1 class="page-h1">${esc(heading)}</h1>
      <p class="page-lead">${esc(summary)}</p>
      <p>${esc(guidance)}</p>
      <p><a href="${source}">${esc(sourceName)}</a> · <a href="/install/">Installation guide</a> · <a href="${versionPath(other)}">GIMP ${gimpVersionLabel(other)} extensions</a></p>
    </header>
    ${version === '3.x' ? migrationHTML : gimp210Help}
    <section class="section"><div class="sec-head"><h2>${items.length} extensions</h2><a class="see-all" href="/extensions/?ver=${version}">Search this list ${I('arrowR')}</a></div>
      <div class="grid4">${items.map(cardHTML).join('')}</div>
    </section>
  </div></div>`;
  writeFile(`${path.slice(1)}index.html`, layout({
    title: `${heading} | gimpplugins`,
    description: summary,
    canonicalPath: path,
    nav: 'plugins',
    body,
    schema: collectionSchema(items),
    trail
  }));
  addUrl(path);
}

// 3. /categories/<slug>/
const categoryHelp = {
  raw: `<section class="collection-intro docs">
    <h2>Develop a RAW file before retouching it</h2>
    <p>For GIMP 3, start with <a href="/guides/open-raw-images/">darktable or RawTherapee</a>. These RAW developers let you set white balance, recover highlights and correct exposure before GIMP opens the developed image for layer editing. If GIMP cannot see the importer, you can develop the file separately and bring a 16-bit TIFF into GIMP.</p>
    <p>Use <a href="/plugins/photoflow/">PhotoFlow</a> to research an older non-destructive workflow. Its GIMP compatibility is unverified. If you only need to improve an existing JPEG, look in <a href="/categories/correct/">Correction</a> for options that work directly on the developed image.</p>
  </section>`,
  anim: `<section class="collection-intro docs">
    <h2>Preview an animated GIF using GIMP’s built-in tools</h2>
    <p>Start with a small image and three layers. Order the layers from first frame at the bottom to last frame at the top. Add a timing suffix such as <code>(150ms)</code> to each layer name, then check the sequence with <a href="https://docs.gimp.org/3.0/en/plug-in-animationplay.html">Filters → Animation → Playback</a>. In the GIF export dialog, select the animation option before saving.</p>
    <p><a href="/plugins/gap/">GIMP Animation Package (GAP)</a> is a historical tool for frame-by-frame work. Check the edition before trying it. For sprite artwork, <a href="/plugins/tilemap-gb/">Tilemap GB</a> targets older GIMP releases and a different output format.</p>
  </section>`,
  ui: `<section class="collection-intro docs">
    <h2>Change GIMP’s layout without losing your settings</h2>
    <p>If you only want larger icons, different colors or a less crowded workspace, use the built-in theme and icon theme preferences and move the docks you use most. For a fuller change to Photoshop-style shortcuts and panel placement, see the <a href="/photoshop-to-gimp/">PhotoGIMP setup guide</a>.</p>
    <p>Before applying a workspace patch, launch and close your current GIMP release, back up its profile, and follow the patch’s version-specific instructions. Keep the backup until you have checked the shortcuts you normally use. PhotoGIMP changes the workspace rather than adding Photoshop’s filters. Find image effects in the <a href="/filters/">filters guide</a>.</p>
  </section>`,
  paint: `<section class="collection-intro docs">
    <h2>Try a brush before installing an entire preset pack</h2>
    <p>For clean outlines use a small hard brush. For shading compare a soft tip at low opacity, and for repeated texture try a GIH brush. Draw the same stroke on a separate layer with each tip so the test is easy to compare. The <a href="/guides/free-gimp-brushes/">free brushes guide</a> explains how to make that test sheet.</p>
    <p><a href="/plugins/paint-studio/">GIMP Paint Studio</a> was published for GIMP 2.8. If you use a newer release, try individual compatible brush files in your personal brush folder and refresh the Brushes dialog. Keep older tool presets and workspace files separate until you know they suit your setup.</p>
  </section>`,
  correct: `<section class="collection-intro docs">
    <h2>Choose between lens correction and sharpening</h2>
    <p>If straight lines bow near the edges of a photo, fix the geometry before cropping. For RAW files, check the camera and lens profile in your <a href="/guides/open-raw-images/">RAW developer</a>. For a JPEG, try the built-in <a href="https://docs.gimp.org/3.0/en/gimp-filter-lens-distortion.html">Lens Distortion filter</a> on a copy and check straight edges against a guide.</p>
    <p>If the problem is softness rather than distortion, compare a small area at full size before sharpening. <a href="/plugins/lensfun/">GIMP Lensfun</a> and <a href="/plugins/refocus-it/">Refocus-it</a> are older plug-ins. Use their listing details to check compatibility before installing.</p>
  </section>`,
  retouch: `<section class="collection-intro docs">
    <h2>Remove an object or retouch texture</h2>
    <p>Use <a href="/plugins/resynthesizer/">Resynthesizer</a> to fill a selection with nearby texture. The <a href="/remove-objects/">object removal guide</a> explains when to use Heal Selection and when to switch to GIMP’s built-in Clone or Heal tool.</p>
    <p>For adjusting skin texture while keeping broader tones separate, try the built-in <a href="/plugins/wavelet-decompose/">Wavelet Decompose</a> filter. Work on a copy of the layer so you can compare the result with the original.</p>
  </section>`,
  ai: `<section class="collection-intro docs">
    <h2>Choose a tool for the edit you need</h2>
    <p>For enlarging a small image, compare the local tools in the <a href="/guides/upscale-images/">upscaling guide</a>. <a href="/plugins/gimp-upscale/">GIMP Upscale</a> uses Real-ESRGAN and lists Windows and Linux support.</p>
    <p>For filling or extending a selection, <a href="/plugins/openfill/">OpenFill</a> requires GIMP 3.2 and a ComfyUI setup. <a href="/plugins/openvino/">OpenVINO AI Plugins</a> covers several tasks, including subject masks, and has separate Windows and Linux setup instructions.</p>
  </section>`,
  script: `<section class="collection-intro docs">
    <h2>Choose the script for your task and version</h2>
    <p>For labels and arrows, start with <a href="/plugins/akkana/">Akkana’s GIMP Scripts</a> and check the upstream instructions for the GIMP 3 version. For path and layer utilities, browse <a href="/plugins/ofnuts/">Ofnuts’ collection</a> and confirm what each individual script supports.</p>
    <p>Traditional Script-Fu files go in <code>scripts/</code>. GIMP 3 Python and standalone Script-Fu plug-ins use a matching subfolder under <code>plug-ins/</code>. Check the <a href="/install/">installation guide</a> for the path on your operating system.</p>
  </section>`
};
for (const c of cats) {
  const items = plugins.filter((p) => p.cat === c.id).sort((a, b) => a.featured - b.featured);
  const trail = categoryTrail(c.id);
  writeFile(`categories/${c.id}/index.html`, layout({
    title: `${c.name} — GIMP extensions | gimpplugins`,
    description: c.description,
    canonicalPath: catHref(c.id),
    nav: 'plugins',
    schema: collectionSchema(items),
    trail,
    body: renderDirectoryBody({ catId: c.id, heading: c.name, sub: c.description, items, trail, help: categoryHelp[c.id] })
  }));
  addUrl(catHref(c.id));
}

// 4. /plugins/<slug>/
for (const p of plugins) {
  const downloads = downloadAssets(p);
  const communityDownloads = p.communityDownloads || [];
  if (downloads.length) writeFile(`events/download/${p.slug}.txt`, 'ok');
  const communityButtonsHTML = communityDownloads.map(({ label, url }) =>
    `<a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${I('download')}${esc(label)}</a>`).join('');
  const communityTrustHTML = communityDownloads.map(({ url, source }) =>
    `<span class="dl-trust">Community build: <b>${esc(hostOf(url))}</b> &middot; <a class="link" href="${esc(source)}" target="_blank" rel="noopener noreferrer">source thread</a></span>`).join('');
  const upstreamButtonsHTML = communityDownloads.length
    ? downloads.map(({ label, url }) => `<a class="btn btn-secondary" data-event="download/${p.slug}" href="${esc(url)}">${I('download')}${esc(label)}</a>`).join('')
    : downloadButtonsHTML(p);
  const dlURL = p.dlUrl || p.url;
  const taskLinks = guides.filter(g => g.choices.some(([id]) => id === p.id))
    .map(g => `<p><a class="link" href="${guideHref(g)}">${esc(g.title)}</a></p>`).join('');
  const dlHost = hostOf(dlURL);
  const srcHost = hostOf(p.url);
  const kindCls = p.kind === 'GEGL' ? 'chip ok' : 'chip type';
  const sources = p.sources || [];
  const record = compatibilityRecords.get(p.slug);
  const migration = p.id === 'bimp'
    ? '<p class="callout info">Using GIMP 3+? Because of the GIMP 3 plug-in API change, original BIMP 2.6 only works below GIMP 3 (GIMP 2.10). <a class="link" href="/plugins/batcher/">Download Batcher instead</a> — manually tested and verified by us on GIMP 3.2.8 for Windows.</p>'
    : p.id === 'photogimp'
      ? '<p class="callout"><b>Compatibility issues on GIMP 3.2.8 (Windows).</b> During manual testing, the Photoshop-style layout and several keyboard shortcuts—including <b>B</b> (Brush Tool) and <b>V</b> (Move Tool)—did not work as expected. Back up your existing GIMP profile before installing.</p>'
      : p.id === 'export-layers' ? '<p><a class="link" href="/plugins/batcher/">Use Batcher for batch processing in GIMP 3</a>.</p>' : '';
  const canon = pluginHref(p);
  const trail = [HOME, { name: catName(p.cat), path: catHref(p.cat) }, { name: p.name, path: canon }];
  const ddsCalcSection = p.slug === 'dds' ? `<section class="det-article" id="dds-calculator"><h2>DDS Texture Size Calculator</h2>
    <p>Estimate raw DDS pixel storage right in your browser (client-side, no uploads). Excludes DDS headers — actual exported file sizes may differ slightly.</p>
    <div class="finder-card" id="ddsCalc">
      <div class="finder-controls">
        <label>Width (px)<input id="dcWidth" type="number" min="1" max="16384" value="4096"></label>
        <label>Height (px)<input id="dcHeight" type="number" min="1" max="16384" value="4096"></label>
        <label>Format<select id="dcFmt">
          <option value="bc1">BC1 / DXT1 (4 bpp, 8 B/block)</option>
          <option value="bc2">BC2 / DXT3 (8 bpp, 16 B/block)</option>
          <option value="bc3">BC3 / DXT5 (8 bpp, 16 B/block)</option>
          <option value="bc4">BC4 / ATI1 (4 bpp, 8 B/block)</option>
          <option value="bc5">BC5 / ATI2 (8 bpp, 16 B/block)</option>
          <option value="bc7" selected>BC7 / BPTC (8 bpp, 16 B/block)</option>
          <option value="rgb8">Uncompressed RGB8 (24 bpp)</option>
          <option value="rgba8">Uncompressed RGBA8 (32 bpp)</option>
        </select></label>
      </div>
      <label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;margin-bottom:14px"><input id="dcMip" type="checkbox" checked> Include full mipmap chain</label>
      <div class="home-table-wrap" id="dcOut"><table class="workflow-table"><tbody>
        <tr><td>Base texture size</td><td><strong id="dcBase">16.00 MiB</strong></td></tr>
        <tr><td>With selected mipmaps</td><td><strong id="dcTotal">21.33 MiB</strong></td></tr>
        <tr><td>Mipmap levels</td><td id="dcLevels">13</td></tr>
        <tr><td>Uncompressed RGBA8 base</td><td id="dcRgba">64.00 MiB</td></tr>
        <tr><td>Base storage reduction vs RGBA8</td><td id="dcSavings">75%</td></tr>
      </tbody></table></div>
    </div></section>` : '';
  const upscaleCalcSection = p.slug === 'gimp-upscale' ? `<section class="det-article" id="upscale-calculator"><h2>AI Upscale Resolution Calculator</h2>
    <p>Calculate output dimensions, megapixels and uncompressed pixel storage right in your browser (client-side, no uploads). Estimates cover one raw image buffer only and exclude AI processing memory.</p>
    <div class="finder-card" id="upscaleCalc">
      <div class="finder-controls">
        <label>Width (px)<input id="ucWidth" type="number" min="1" max="32768" value="1920"></label>
        <label>Height (px)<input id="ucHeight" type="number" min="1" max="32768" value="1080"></label>
        <label>Factor (0.1–8×)<input id="ucFactor" type="number" min="0.1" max="8" step="0.1" value="2"></label>
        <label>Format<select id="ucFmt">
          <option value="rgba8" selected>RGBA 8-bit (4 B/px)</option>
          <option value="rgb8">RGB 8-bit (3 B/px)</option>
        </select></label>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="1">1×</button>
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="1.5">1.5×</button>
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="2">2×</button>
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="3">3×</button>
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="4">4×</button>
        <button type="button" class="btn btn-secondary btn-sm" data-uc-factor="8">8×</button>
      </div>
      <div class="home-table-wrap"><table class="workflow-table"><tbody>
        <tr><td>Original resolution</td><td id="ucOrig">1920 × 1080 (2.07 MP)</td></tr>
        <tr><td>Output resolution</td><td><strong id="ucRes">3840 × 2160</strong></td></tr>
        <tr><td>Output megapixels</td><td id="ucMp">8.29 MP (4.0× pixels)</td></tr>
        <tr><td>Est. raw image storage</td><td><strong id="ucMem">31.64 MiB</strong></td></tr>
        <tr><td>Resolution category</td><td id="ucCat">4K UHD</td></tr>
      </tbody></table></div>
      <p class="install-note" id="ucWarn" hidden style="color:#b45309;font-weight:600;margin-top:10px"></p>
    </div></section>` : '';
  const arrowPreviewSection = p.slug === 'stroke-arrows' ? `<section class="det-article" id="arrow-preview"><h2>Interactive Arrow Settings Preview</h2>
    <p>Approximate browser preview of Stroke Arrows v0.8 settings (runs client-side; final pixel rendering happens inside GIMP). Pick a preset or tune sliders, then copy your settings into <strong>Edit → Stroke arrows</strong>.</p>
    <div class="finder-card" id="arrowPreview">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
        <button type="button" class="btn btn-secondary btn-sm" data-ap-preset="screenshot">1080p Screenshot</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ap-preset="thumb">YouTube Thumbnail</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ap-preset="diagram">Technical Diagram</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ap-preset="twoway">Measurement (Two-Way)</button>
        <button type="button" class="btn btn-secondary btn-sm" id="apReset">Reset</button>
      </div>
      <div id="apStage" style="border-radius:10px;border:1px solid var(--border);margin-bottom:14px;overflow:hidden;background:#f8fafc">
        <svg id="apSvg" viewBox="0 0 600 180" width="600" height="180" role="img" aria-label="Interactive arrow preview" style="display:block;width:100%;height:auto"></svg>
      </div>
      <div class="finder-controls">
        <label>Color<input id="apColor" type="color" value="#e53935" style="height:36px;padding:2px"></label>
        <label>Arrowhead<select id="apHead"><option value="filled" selected>Filled</option><option value="empty">Empty</option><option value="simple">Simple</option></select></label>
        <label>Tail type<select id="apTail"><option value="none" selected>None</option><option value="two-way">Two-way arrow</option><option value="bar">Bar</option></select></label>
        <label>Path<select id="apPath"><option value="straight" selected>Straight</option><option value="curved">Curved</option></select></label>
        <label>Background<select id="apBg"><option value="light" selected>Light</option><option value="dark">Dark</option><option value="grid">Transparent</option></select></label>
        <label>Stroke (px)<input id="apWidth" type="number" min="1" max="50" value="5"></label>
        <label>Wing (px)<input id="apWing" type="number" min="5" max="150" value="30"></label>
        <label>Tip angle (°)<input id="apAngle" type="number" min="10" max="120" value="35"></label>
      </div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:8px">
        <label style="display:inline-flex;align-items:center;gap:6px;font-size:13.5px"><input id="apFlip" type="checkbox"> Flip path direction</label>
        <button type="button" class="btn btn-primary btn-sm" id="apCopy">Copy Settings</button>
        <span id="apCopied" style="font-size:13px;color:var(--muted)" aria-live="polite"></span>
      </div>
    </div></section>` : '';
  const layerSimSection = p.slug === 'gimp-layer-workflow' ? `<section class="det-article" id="layer-sim"><h2>Interactive Layer Workflow Simulator</h2>
    <p>Try how <strong>Group Selected Layers</strong>, <strong>Ungroup Selected Layers</strong>, and <strong>Merge Selected Layers</strong> behave — and compare them side-by-side with GIMP's built-in <strong>Merge Down</strong>, <strong>Merge Visible</strong>, and <strong>Flatten Image</strong> — before installing anything. Click layer rows (or checkboxes) to multi-select, toggle eyes for visibility, and press <strong>Undo</strong> to test single-step undo groups.</p>
    <div class="finder-card" id="layerSim">
      <div class="layer-sim-toolbar" role="toolbar" aria-label="Layer operations">
        <button type="button" class="btn btn-primary btn-sm" data-ls-action="group" title="python-multigroup-layers">Group Selected</button>
        <button type="button" class="btn btn-primary btn-sm" data-ls-action="ungroup" title="python-multiungroup-layers">Ungroup Selected</button>
        <button type="button" class="btn btn-primary btn-sm" data-ls-action="mergeSelected" title="python-multimerge-layers">Merge Selected</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ls-action="mergeDown">Merge Down (native)</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ls-action="mergeVisible">Merge Visible (native)</button>
        <button type="button" class="btn btn-secondary btn-sm" data-ls-action="flatten">Flatten Image (native)</button>
      </div>
      <div class="layer-sim-subbar">
        <button type="button" class="btn btn-secondary btn-sm" id="lsSelectAll">Select All Top-Level</button>
        <button type="button" class="btn btn-secondary btn-sm" id="lsClear">Clear Selection</button>
        <button type="button" class="btn btn-secondary btn-sm" id="lsUndo" disabled>Undo</button>
        <button type="button" class="btn btn-secondary btn-sm" id="lsReset">Reset Stack</button>
      </div>
      <div class="layer-sim-list" id="lsList" role="listbox" aria-multiselectable="true" aria-label="Simulated GIMP Layers stack"></div>
      <div class="finder-output layer-sim-log" id="lsLog" aria-live="polite">Educational browser simulation of Ver1.0 script behavior. Select 2+ layers at the same level and click <strong>Group Selected</strong> or <strong>Merge Selected</strong>, or select <strong>Icons Group</strong> and click <strong>Ungroup Selected</strong>.</div>
      <p class="install-note" style="margin:10px 0 0">Note: Educational client-side simulation mirroring the exact logic of <code>group_layers.py</code>, <code>ungroup_layers.py</code>, and <code>multi_merge.py</code>. Actual pixel compositing runs inside GIMP 3.</p>
    </div></section>` : '';
  const fusionCalcSection = p.slug === 'gimp-fusion' ? `<section class="det-article" id="fusion-calc"><h2>Interactive Stack Planner, Auto Pyramid Levels &amp; RAM Estimator</h2>
    <p>Estimate raw GIMP layer memory, check the exact automatic <code>Pyramid levels = 0</code> count (<code>floor(log2(shorter side))</code>, capped at <code>FZ_MAX_LEVELS = 32</code>), get recommended dialog settings, and copy a ready-to-run <code>fusion-cli</code> command for your camera or microscope stack.</p>
    <div class="finder-card" id="fusionCalc">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
        <button type="button" class="btn btn-secondary btn-sm" data-fc-preset="24mp">24 MP Bracket (6000×4000)</button>
        <button type="button" class="btn btn-secondary btn-sm" data-fc-preset="12mp">12 MP Photo (4000×3000)</button>
        <button type="button" class="btn btn-secondary btn-sm" data-fc-preset="45mp">45 MP Macro (8192×5464)</button>
        <button type="button" class="btn btn-secondary btn-sm" data-fc-preset="micro">Microscopy (2048×2048 Gray)</button>
      </div>
      <div class="finder-controls">
        <label>Mode<select id="fcMode"><option value="focus" selected>Focus Stack</option><option value="exposures">Merge Exposures</option></select></label>
        <label>Width (px)<input id="fcW" type="number" min="64" max="24000" value="6000"></label>
        <label>Height (px)<input id="fcH" type="number" min="64" max="24000" value="4000"></label>
        <label>Bit depth<select id="fcBits"><option value="1">8-bit integer</option><option value="2" selected>16-bit integer</option><option value="4">32-bit float</option></select></label>
        <label>Color mode<select id="fcCh"><option value="3" selected>RGB (3 ch)</option><option value="1">Grayscale (1 ch)</option></select></label>
        <label>Layers (2–100)<input id="fcN" type="number" min="2" max="100" value="5"></label>
        <label>Alignment<select id="fcAlign"><option value="none">None (tripod/rail)</option><option value="translation">Shift</option><option value="scale" selected>Shift and scale</option><option value="similarity">Shift, rotation &amp; scale</option></select></label>
        <label>Output file<input id="fcOut" type="text" value="stacked.pfm" style="background:var(--sunken);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:9px 12px;font-size:14px;width:100%"></label>
        <label style="justify-content:flex-end"><span style="display:inline-flex;align-items:center;gap:6px;font-size:13.5px;padding-bottom:8px"><input id="fcDepth" type="checkbox" checked> Include depth map</span></label>
      </div>
      <div style="overflow-x:auto"><table class="workflow-table"><thead><tr><th>Calculated estimate</th><th>Value</th></tr></thead><tbody>
        <tr><td>Auto pyramid levels (setting = <code>0</code>)</td><td><strong id="fcLevels">11</strong></td></tr>
        <tr><td>Uncompressed GIMP layer buffers</td><td><strong id="fcLayerRam">720.0 MB</strong></td></tr>
        <tr><td>Output layer(s) size</td><td id="fcOutSize">144.0 MB (+ 48.0 MB depth)</td></tr>
        <tr><td>Recommended GIMP dialog starting point</td><td id="fcRec">Sharpest layer per pixel, blended · Energy of the Laplacian · Shift and scale</td></tr>
      </tbody></table></div>
      <div class="finder-output" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <span style="font-size:12px;font-weight:600;color:var(--text-2)">Generated <code>fusion-cli</code> command (PFM inputs)</span>
          <button type="button" class="btn btn-secondary copy-btn" id="fcCopy">Copy command</button>
        </div>
        <pre style="margin:0;white-space:pre-wrap;word-break:break-all"><code id="fcCmd"></code></pre>
      </div>
      <p class="install-note" id="fcNote" style="margin-top:10px">Formula-based raw buffer estimate (matching upstream's 5 × 24 MP 16-bit RGB = 720 MB GIMP layer calculation). Actual peak processing RAM adds working pyramid/alignment buffers (see upstream Ryzen 9 5900X benchmarks below).</p>
    </div></section>` : '';
  const gbCheckerSection = p.slug === 'tilemap-gb' ? `<section class="det-article" id="gb-checker"><h2>Free Game Boy Tileset Checker – Validate Your PNG Before Export</h2>
    <p>100% client-side checker (your PNG never leaves your device). Drop in a PNG to check tile divisibility, inspect an <code>8×8</code>–<code>32×32</code> pixel-crisp grid, highlight <strong>&gt;4-color tile violations</strong>, count duplicate tiles (with optional CGB flipped X/Y detection), download a <code>.pal</code> file, and copy the exact <code>png2gbtiles</code> command. Does not claim binary <code>.gbr</code>/<code>.gbm</code> export — use <code>png2gbtiles</code> for final conversion.</p>
    <div class="finder-card" id="gbChecker">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:12px">
        <label class="btn btn-primary btn-sm" style="cursor:pointer;margin:0">Upload PNG / Image<input id="gbFile" type="file" accept="image/png,image/gif,image/webp,image/bmp" hidden></label>
        <button type="button" class="btn btn-secondary btn-sm" id="gbDemo">Load Demo 160×144 Map</button>
        <button type="button" class="btn btn-secondary btn-sm" id="gbDlPal">Download .pal</button>
        <span id="gbFileMeta" style="font-size:12.5px;color:var(--text-3)">Dimension calculator active (upload PNG or load demo for pixel inspection)</span>
      </div>
      <div class="finder-controls">
        <label>Width (px)<input id="gbW" type="number" min="8" max="2048" step="1" value="160"></label>
        <label>Height (px)<input id="gbH" type="number" min="8" max="2048" step="1" value="144"></label>
        <label>Tile size<select id="gbTile"><option value="8x8" selected>8 × 8 (16 B / tile)</option><option value="8x16">8 × 16 (32 B / tile)</option><option value="16x16">16 × 16 (64 B / tile)</option><option value="32x32">32 × 32 (256 B / tile)</option></select></label>
        <label>Target system<select id="gbSys"><option value="dmg" selected>Game Boy — DMG (4 colors)</option><option value="cgb">Game Boy Color — CGB (32 colors)</option></select></label>
        <label>Export mode<select id="gbExport"><option value="-gbr" selected>Tileset (.gbr)</option><option value="-gbm">Map + Tileset (.gbm)</option><option value="-csource">GBDK C source (.c)</option></select></label>
        <label>CLI shell<select id="gbShell"><option value="win" selected>Windows (.\png2gbtiles.exe)</option><option value="linux">Linux (./png2gbtiles)</option></select></label>
      </div>
      <div class="gb-pal-row">
        <label style="font-size:12.5px;font-weight:600;color:var(--text-2)">4-color .pal preset
          <select id="gbPal" style="margin-left:6px;background:var(--sunken);color:var(--text);border:1px solid var(--border);border-radius:6px;padding:4px 8px;font-size:13px">
            <option value="soft" selected>Soft Green (CLI README)</option>
            <option value="classic">Classic DMG Green</option>
            <option value="gray">Grayscale</option>
            <option value="ocean">Ocean</option>
            <option value="amber">Warm Amber</option>
          </select>
        </label>
        <span id="gbSwatches" class="gb-swatches" aria-label="Selected palette swatches"></span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:14px;margin:10px 0 12px;font-size:13px">
        <label style="display:inline-flex;align-items:center;gap:5px"><input id="gbGrid" type="checkbox" checked> Grid overlay</label>
        <label style="display:inline-flex;align-items:center;gap:5px"><input id="gbBad" type="checkbox" checked> Highlight &gt;4-color tiles (red)</label>
        <label style="display:inline-flex;align-items:center;gap:5px"><input id="gbDedup" type="checkbox" checked> Pattern dedup</label>
        <label style="display:inline-flex;align-items:center;gap:5px"><input id="gbFlip" type="checkbox"> CGB Flip X/Y dedup</label>
      </div>
      <div class="gb-stage" id="gbStage" hidden>
        <canvas id="gbCanvas" aria-label="Pixel-crisp Game Boy tile validation preview"></canvas>
      </div>
      <div style="overflow-x:auto"><table class="workflow-table"><thead><tr><th>Validation metric</th><th>Result</th></tr></thead><tbody>
        <tr><td>Dimensions &amp; grid</td><td id="gbDims">20 × 18 = 360 tile positions · <strong>Valid</strong></td></tr>
        <tr><td>Unoptimized raw 2bpp graphics</td><td id="gbRawBytes">5,760 bytes</td></tr>
        <tr><td>Unique colors (whole image)</td><td id="gbColors">— (upload PNG or click Demo)</td></tr>
        <tr><td>Unique / duplicate tiles</td><td id="gbUnique">— (upload PNG or click Demo)</td></tr>
        <tr><td>Tiles exceeding 4 colors</td><td id="gbViol">— (upload PNG or click Demo)</td></tr>
        <tr><td>Estimated deduplicated 2bpp</td><td id="gbOptBytes">— (upload PNG or click Demo)</td></tr>
      </tbody></table></div>
      <div class="finder-output" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <span style="font-size:12px;font-weight:600;color:var(--text-2)">Generated <code>png2gbtiles</code> command</span>
          <button type="button" class="btn btn-secondary copy-btn" id="gbCopy">Copy command</button>
        </div>
        <pre style="margin:0;white-space:pre-wrap;word-break:break-all"><code id="gbCmd"></code></pre>
      </div>
      <p class="install-note" style="margin-top:10px">Note: CGB sub-palette checks count distinct colors per tile (&le;4) and total image colors (&le;32). Confirm strict consecutive 4-color index grouping inside GIMP's Colormap dialog before running <code>png2gbtiles</code>.</p>
    </div></section>` : '';
  const body = `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}<div class="det-head"><div class="det-info"><h1>${esc(p.pageH1 || p.name)}</h1>${listingCreditHTML(p)}<p class="det-summary">${esc(p.desc)}</p><div class="det-chips"><span class="${kindCls}">${esc(kindLabel(p))}</span><a class="chip" href="${catHref(p.cat)}">${esc(catName(p.cat))}</a>${p.v.map((v) => `${v === '2.8' ? '<span class="chip ok">GIMP 2.8</span>' : `<a class="chip ok" href="${versionPath(v)}">GIMP ${esc(gimpVersionLabel(v))}</a>`}`).join('')}${p.legacy ? '<span class="chip warn">legacy</span>' : ''}${p.builtIn ? '<span class="chip ok">Built in</span>' : ''}${p.verified ? `<span class="chip ok">GIMP ${esc(p.verified.gimp)} · Verified by us · ${esc(p.verified.os)}</span>` : ''}${p.verifiedIssue ? `<span class="chip warn">&#9888; GIMP ${esc(p.verifiedIssue.gimp)} · Tested by us · Compatibility issues</span>` : ''}</div></div><div class="det-actions" id="downloads">${communityButtonsHTML}${upstreamButtonsHTML}${p.builtIn ? `<a class="btn btn-primary btn-lg" href="#how-to-use">How to Use ${esc(p.name)}</a><a class="btn btn-secondary" href="${esc(dlURL)}" target="_blank" rel="noopener noreferrer">${I('external')}Official GIMP documentation</a>` : `<a class="btn ${downloads.length || communityDownloads.length ? 'btn-secondary' : 'btn-primary btn-lg'}" href="${esc(dlURL)}" target="_blank" rel="noopener noreferrer">${p.kind === 'Source' ? `${I('code')}View source` : `${I('external')}${downloads.length ? (p.dlLabel || 'Release notes') : (p.dlLabel || 'Get extension')}`}</a>`}${communityTrustHTML}<span class="dl-trust">Upstream: <b>${esc(dlHost)}</b></span><a class="dl-alt" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Official homepage / source ${I('external')}</a><div class="row"><button type="button" class="btn btn-secondary" data-action="save" data-save-id="${p.id}" aria-pressed="false" title="Bookmarks are saved locally in this browser">${I('heart')}<span class="save-lbl">Save</span></button><button type="button" class="btn btn-secondary" data-action="share" data-share-url="${SITE_URL}${canon}" aria-label="Copy link" title="Copy canonical link">${I('share')}</button></div></div><div class="det-stats"><div class="det-stat">${I('code')}<div><b>${esc(p.lic)}</b><span>license</span></div></div><div class="det-stat">${I('layers')}<div><b>${esc(kindLabel(p))}</b><span>plugin type</span></div></div><div class="det-stat">${I('globe')}<div><b>${esc(osNames(p).join(' / '))}</b><span>platforms</span></div></div><div class="det-stat">${I('clock')}<div><b><time datetime="${p.upd}">${formatDate(p.upd)}</time></b><span>catalog release date</span></div></div></div></div><div class="det-layout" style="margin-top:26px"><div class="det-content"><h2>About</h2><p>${esc(p.about)}</p>
    ${taskLinks}
    ${p.id === 'photogimp' ? '<p><a class="link" href="/photoshop-to-gimp/">PhotoGIMP setup and Photoshop tool equivalents</a></p>' : ''}
    ${tocHTML(record)}
    ${evidenceHTML(record)}
    ${installationHTML(p, record?.install)}
    ${ddsCalcSection}
    ${upscaleCalcSection}
    ${arrowPreviewSection}
    ${layerSimSection}
    ${fusionCalcSection}
    ${gbCheckerSection}
    ${articlesHTML(record)}
    ${migration}${workflowHTML(record)}<h2>Features</h2><ul class="feat-list">${p.feat.map((f) => `<li>${I('check')}<span>${esc(f)}</span></li>`).join('')}</ul>${faqHTML(record)}${p.legacy ? '<div class="callout"><b>Legacy project.</b> Upstream development has stalled; verify compatibility before relying on it in production.</div>' : ''}</div>
    <aside>${compatibilityHTML(p)}
    <div class="side-card"><h2>Details</h2><div class="side-row"><span class="l">Type</span><span class="v">${esc(kindLabel(p))}</span></div><div class="side-row"><span class="l">License</span><span class="v">${esc(p.lic)}</span></div><div class="side-row"><span class="l">Release date</span><span class="v">${esc(p.upd)}</span></div>${p.verified?.date ? `<div class="side-row"><span class="l">Last tested</span><span class="v">${esc(p.verified.date)}</span></div>` : ''}<div class="side-row"><span class="l">Host</span><span class="v">${esc(srcHost)}</span></div></div><div class="side-card"><h2>Links</h2><a class="side-link" href="${esc(dlURL)}" target="_blank" rel="noopener noreferrer">${p.kind === 'Source' ? 'Source project' : p.builtIn ? 'GIMP manual' : `${I('download')}Upstream downloads`} ${I('external')}</a><a class="side-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${I('globe')}Official homepage ${I('external')}</a><button type="button" class="side-link" data-action="report-open" data-name="${esc(p.name)}" style="width:100%;text-align:left">${I('flag')}Report Error / Request Removal</button></div>${sources.length ? `<section class="side-card"><h2>Compatibility sources</h2>${sources.map(({ label, url }) => `<a class="side-link" href="${esc(url)}">${esc(label)} ${I('external')}</a>`).join('')}</section>` : ''}<div class="side-card"><h2>Tags</h2><div class="tags">${cardTagsHTML(p, 8, false)}</div></div></aside></div>
    ${relatedHTML(p, byId, plugins)}
    </div></div>`;

  const software = p.type === 'plugin' || p.type === 'script';
  writeFile(`plugins/${p.slug}/index.html`, layout({
    title: p.pageTitle || `${p.name} for GIMP${p.v.length ? ' ' + p.v.map(gimpVersionLabel).join(' / ') : ''} | ${p.builtIn ? 'Usage guide' : downloads.length ? 'Downloads and installation' : 'Installation and compatibility'}`,
    description: p.desc,
    canonicalPath: canon,
    nav: p.type === 'script' ? 'scripts' : p.type === 'brush' ? 'brushes' : 'plugins',
    body,
    trail,
    schema: {
      '@type': 'WebPage',
      citation: [...new Set([p.url, ...sources.map(({ url }) => url)])], ...(faqSchema(record) ? { hasPart: faqSchema(record) } : {}),
      mainEntity: {
        '@type': software ? 'SoftwareApplication' : 'CreativeWork',
        name: p.name,
        description: p.desc,
        creditText: p.author,
        url: p.url,
        ...(software ? {
          applicationCategory: 'MultimediaApplication',
          ...(downloads.length ? { downloadUrl: downloads.map(asset => asset.url) } : {}),
          operatingSystem: osNames(p).join(', '),
          ...(p.v.length ? { softwareRequirements: `GIMP ${p.v.map(gimpVersionLabel).join(' / ')}` } : {})
        } : { genre: TYPES[p.type] }),
      }
    }
  }));
  addUrl(canon);
}

// 5. /install/
const guideTrail = [HOME, { name: 'Install guide', path: '/install/' }];
const docsBody = `<div class="page"><div class="wrap">${breadcrumbsHTML(guideTrail)}<article class="docs">
  <h1>How to install GIMP plugins</h1>
  <p class="lead">Choose the plug-in release for your GIMP version and operating system. Install it in the folder for its type, then restart GIMP or refresh the relevant dialog.</p>
  ${installLinks}
  <h2>Where is the GIMP plugins folder?</h2>
  <p>${esc(installAnswer)}</p>
  <h2>Check your GIMP version</h2>
  <p>Open <kbd>Help</kbd> → <kbd>About GIMP</kbd>. GIMP 3 introduced a new plug-in API. For an older plug-in, look for a GIMP 3 port or choose the release for GIMP 2.10. <a class="link" href="https://www.gimp.org/release-notes/gimp-3.0.html">GIMP 3.0 release notes</a></p>
  <p>Browse <a class="link" href="${versionPath('3.x')}">GIMP 3+ extensions</a> or <a class="link" href="${versionPath('2.10')}">GIMP 2.10 extensions</a> to find a release.</p>
  <h2>Find the installation folders</h2>
  <p>Use the folders listed in GIMP under <kbd>Preferences</kbd> → <kbd>Folders</kbd> for plug-ins, scripts, and brushes. GIMP 3.2 and 3.0 use different profile folders. GEGL filters use a separate directory. <a class="link" href="https://docs.gimp.org/3.2/en/gimp-fire-up.html">GIMP 3.2 profile locations</a> · <a class="link" href="https://docs.gimp.org/3.0/en/gimp-fire-up.html">GIMP 3.0 profile locations</a></p>
  <div class="det-install-card" id="installHelper">${Object.entries(PATHS).map(([os, { label }]) => `
    <details data-platform="${os}">
      <summary>${esc(label)} installation folders</summary>
      ${os === 'windows' ? windowsPathImageHTML() : ''}${installPathsHTML(guidePathsFor(os))}
    </details>`).join('')}
  </div>
  <div class="callout info"><b>Flatpak on Linux.</b> Official Flathub GIMP 3+ uses the standard profile folder <code>~/.config/GIMP/3.2/</code> (or <code>3.0/</code>). Since GIMP 3.2, <kbd>Preferences</kbd> → <kbd>Folders</kbd> reports the exact active path directly. For GEGL filters, use <code>~/.local/share/gegl-0.4/plug-ins/</code> (or <code>~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/</code> if your package isolates XDG data).</div>
  <h2>Install by extension type</h2>
  <dl class="install-types">
    <dt>Python and binary plug-ins</dt><dd>In GIMP 3, Python extensions are full plug-ins and belong in <code>plug-ins/</code>. Put each plug-in inside a subfolder with the same base name as its executable or script. For example, put <code>my-tool.py</code> in <code>plug-ins/my-tool/</code>. Make the file executable on Linux and macOS, then restart GIMP. <a class="link" href="https://developer.gimp.org/resource/writing-a-plug-in/tutorial-python/">GIMP plug-in guide</a></dd>
    <dt>GEGL filters</dt><dd>Copy the library into <code>gegl-0.4/plug-ins/</code> and restart GIMP. The file is typically <code>.dll</code> on Windows, <code>.so</code> on Linux, or <code>.dylib</code> on macOS. <a class="link" href="https://developer.gimp.org/resource/writing-a-filter/architecture-install/">GEGL installation reference</a></dd>
    <dt>Script-Fu</dt><dd>Traditional <code>.scm</code> scripts go in <code>scripts/</code>. Standalone Script-Fu plug-ins for GIMP 3 use a matching subfolder in <code>plug-ins/</code>. Follow the upstream instructions to identify the kind you downloaded. <a class="link" href="https://developer.gimp.org/resource/writing-a-plug-in/tutorial-script-fu/">GIMP Script-Fu guide</a></dd>
    <dt>Brushes and themes</dt><dd>Copy brush files into the personal <code>brushes/</code> folder and refresh the Brushes dialog. For a theme or workspace patch, back up your GIMP profile and follow the project’s install instructions.</dd>
  </dl>
  <h2 id="migration">Moving from GIMP 2.10 to GIMP 3</h2>
  <p>Look for an upstream release for GIMP 3. Use <a class="link" href="/plugins/batcher/">Batcher</a> for common BIMP or Export Layers workflows. See the <a class="link" href="/extensions/gimp-3/#migration">GIMP 3 migration options</a> for texture repair, DDS and wavelet decomposition.</p>
  <h2>A plug-in or filter is missing</h2>
  <p>Check the GIMP version, operating system, and CPU architecture supported by the download. For a GIMP 3 plug-in, check that the folder and file have the same base name. For a GEGL filter, check the GEGL directory above and restart GIMP.</p>
  ${disabledPluginHelp}
</article></div></div>`;
writeFile('install/index.html', layout({
  title: 'How to Install GIMP Plugins, Scripts and GEGL Filters | gimpplugins',
  description: 'Copy-paste install paths for GIMP 3+ plugins, GIMP 2.10 plugins, GEGL filters, Script-Fu scripts and brush packs on Windows, Linux and macOS.',
  canonicalPath: '/install/',
  nav: 'docs',
  body: docsBody,
  trail: guideTrail,
  schema: installFAQ(installAnswer)
}));
addUrl('/install/');

const landingCards = ids => `<div class="grid4 landing-cards">${ids.map(id => cardHTML(byId(id))).join('')}</div>`;
for (const { path, title, description, content, schema } of englishLandingPages(landingCards)) {
  const trail = [HOME, ...(path.startsWith('/install/') ? [{ name: 'Install guide', path: '/install/' }] : []), { name: title, path }];
  writeFile(`${path.slice(1)}index.html`, layout({
    title: `${title} | GIMP Plugins`, description, canonicalPath: path, trail, nav: 'docs',
    schema: schema || { '@type': 'WebPage' },
    body: `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
      <article class="docs task-guide"><h1>${esc(title)}</h1><p class="lead">${esc(description)}</p>
      ${content}</article></div></div>`
  }));
  addUrl(path);
}

for (const page of translatedPages) {
  const locale = locales[page.lang];
  writeFile(`${page.path.slice(1)}index.html`, layout({
    title: page.title, description: page.intro, canonicalPath: page.path, lang: page.lang,
    schema: { '@type': 'WebPage' }, body: renderLocale(page, locale, byId)
  }));
  addUrl(page.path);
}

// 6. /submit/
const submitBody = `<div class="page"><div class="wrap"><nav class="crumbs"><a href="/">Home</a><span>/</span><span>Submit</span></nav><div class="two-col"><div><h1 class="page-h1">Submit an extension</h1><p class="page-lead">Every listing links directly to the author\u2019s official upstream source. Submit a GIMP plugin, GEGL filter, Script-Fu pack, brush set, or theme below.</p><ul class="crit"><li>${I('check')}<span><b>Works today.</b> Runs on GIMP 2.10 or 3+ on at least one major OS.</span></li><li>${I('check')}<span><b>Direct official link.</b> A stable upstream repo, release page, or project site. No login walls or ad-wrapped mirrors.</span></li><li>${I('check')}<span><b>Clear license.</b> Open source preferred; redistribution terms clearly stated.</span></li><li>${I('check')}<span><b>Accurate metadata.</b> License, OS support, and plugin type (GEGL / Python / Source / Binary / Script-Fu).</span></li></ul><div class="submit-alt"><span>Prefer GitHub?</span><a class="btn btn-secondary btn-sm" href="${SUBMIT_ISSUE_URL}" target="_blank" rel="noopener noreferrer">Submit via GitHub Issue ${I('external')}</a></div></div><div class="form-card" id="uploadCard"><form id="uploadForm" novalidate><div class="field" id="wName"><label for="fName">Extension name</label><input type="text" id="fName" maxlength="60" placeholder="e.g. GEGL Drop Shadow Pro" autocomplete="off"><span class="err">Name required — at least 2 characters.</span></div><div class="field-row"><div class="field" id="wType"><label for="fType">Type</label><select id="fType"><option value="">Select…</option>${Object.keys(TYPES).map((t) => `<option value="${t}">${TYPES[t]}</option>`).join('')}<option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fTypeCustom" maxlength="32" placeholder="e.g. LUT pack, Palette, Pattern…" autocomplete="off" aria-label="Custom extension type" hidden><span class="err" id="errType">Pick a type.</span></div><div class="field" id="wCat"><label for="fCat">Category</label><select id="fCat"><option value="">Select…</option>${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fCatCustom" maxlength="32" placeholder="e.g. Color grading, Typography…" autocomplete="off" aria-label="Custom category" hidden><span class="err" id="errCat">Pick a category.</span></div></div><div class="field-row"><div class="field" id="wKind"><label for="fKind">Engine / Format</label><select id="fKind"><option value="Source">Source</option><option value="Binary">Binary (compiled download)</option><option value="GEGL">GEGL</option><option value="Python">Python plug-in</option><option value="Python + GEGL">Python + GEGL plug-in</option><option value="Script-Fu">Script-Fu</option><option value="Brushes">Brushes</option><option value="Theme">Theme</option><option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fKindCustom" maxlength="32" placeholder="e.g. Rust, Lua, Scheme, AppImage…" autocomplete="off" aria-label="Custom engine or format" hidden><span class="err" id="errKind">Enter an engine or format (min 2 chars).</span></div><div class="field" id="wLic"><label for="fLic">License</label><select id="fLic"><option value="">Select…</option>${['GPL-2.0', 'GPL-3.0', 'MIT', 'Apache-2.0', 'BSD-3-Clause', 'CeCILL v2.1', 'CC-BY-4.0', 'Other / see project'].map((l) => `<option>${l}</option>`).join('')}</select><input type="text" class="custom-input" id="fLicCustom" maxlength="40" placeholder="Optional: SPDX / license (e.g. LGPL-2.1)" autocomplete="off" aria-label="Custom license" hidden><span class="err">Pick a license.</span></div></div><div class="field" id="wVer"><label>GIMP versions (only if documented)</label><div class="checks"><label><input type="checkbox" id="v210">2.10</label><label><input type="checkbox" id="v3x">3+</label></div></div><div class="field" id="wUrl"><label for="fUrl">Official upstream / release URL</label><input type="url" id="fUrl" placeholder="https://github.com/you/your-extension" autocomplete="off"><span class="err">A valid http(s) URL is required.</span></div><div class="field" id="wDesc"><label for="fDesc">Short description</label><textarea id="fDesc" maxlength="160" placeholder="One clear sentence describing what it does."></textarea><div class="count"><span id="descCount">0</span> / 160 — min 20</div><span class="err">At least 20 characters.</span></div><div class="field" id="wImg"><label for="fImg">Screenshot from the upstream README or release <span class="opt">(optional · 16:9 recommended)</span></label><div class="img-drop" id="imgDrop"><input type="file" id="fImg" accept="image/png,image/jpeg,image/webp" aria-label="Upload screenshot image"><div id="imgDropEmpty">${I('upload')}<div class="drop-title">Click or drag &amp; drop an image</div><div class="drop-sub">PNG, JPG, or WebP · max 5 MB</div></div><div id="imgDropPrev" hidden><div class="img-prev-wrap"><img id="imgPrevEl" alt="Screenshot preview"></div><div class="img-prev-bar"><span class="img-prev-meta" id="imgPrevMeta"></span><button type="button" class="img-prev-remove" id="imgPrevRemove">Remove</button></div></div></div><span class="err" id="imgErr">Please choose a PNG, JPG, or WebP image under 5 MB.</span></div><div class="field" id="wConfirm"><label class="checks" style="padding:0"><input type="checkbox" id="fConfirm"><span style="font-size:13px;font-weight:500">I confirm this links to an official source free of adware.</span></label><span class="err">Please confirm before submitting.</span></div><button type="submit" class="btn btn-primary btn-block btn-lg">Submit extension</button><p class="form-note">Drafts are saved locally in this browser, or open the pre-filled GitHub issue to submit publicly.</p></form></div></div></div></div>`;
writeFile('submit/index.html', layout({
  title: 'Submit an extension — gimpplugins',
  description: 'Submit a free, open source GIMP plugin, GEGL filter, script, brush pack or theme with its official upstream link.',
  canonicalPath: '/submit/',
  noindex: true,
  body: submitBody
}));

// 7. 404.html
writeFile('404.html', layout({
  title: 'Page not found — gimpplugins',
  description: 'The requested page could not be found.',
  canonicalPath: '/404.html',
  noindex: true,
  body: '<div class="page"><div class="wrap"><div class="nf"><div class="code">404</div><h1>That page doesn\u2019t exist.</h1><p>The extension may have moved, or the URL is incorrect.</p><a class="btn btn-primary" href="/extensions/">Browse extensions</a></div></div></div>'
}));

// 8. sitemap.xml & robots.txt
writeFile('robots.txt', `# ============================================================
# robots.txt — gimpplugins.com
# Policy: FULL OPEN — every bot, every page, no restrictions.
# Last updated: 2026-12-25
# ============================================================

# ---------------- ALL BOTS: EVERYTHING ALLOWED ----------------
User-agent: *
Allow: /

# ---------------- AI SEARCH BOTS (explicit allow) ----------------
User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

# ---------------- AI TRAINING BOTS (explicit allow) ----------------
User-agent: GPTBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: CCBot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: Amazonbot
Allow: /

User-agent: Bytespider
Allow: /

# ---------------- GOOGLE TOOLS ----------------
User-agent: Googlebot
Allow: /

User-agent: Googlebot-Image
Allow: /

User-agent: Google-InspectionTool
Allow: /

User-agent: GoogleOther
Allow: /

# ---------------- OTHERS ----------------
User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

# ---------------- SITEMAPS ----------------
Sitemap: ${SITE_URL}/sitemap.xml
`);
writeFile(`${INDEXNOW_KEY}.txt`, `${INDEXNOW_KEY}\n`);

// 9. Hosting headers & redirects (Cloudflare Pages / Netlify compatible)
// Match only page routes so asset responses get a single Cache-Control policy.
// The site uses a manual analytics beacon. Prevent Cloudflare from injecting another one.
const htmlNoTransform = analyticsScript ? ', no-transform' : '';
const pageHeaders = ['/', '/compatibility/', '/extensions/*', '/categories/*', '/plugins/*', '/guides/*', '/submit/',
  '/install/*', '/ai-plugins/', '/remove-background/', '/remove-objects/', '/starter-pack/',
  '/registry/', '/photoshop-to-gimp/', '/filters/', ...Object.keys(locales).map(lang => `/${lang}/*`)]
  .map(route => `${route}
  Cache-Control: public, max-age=300, stale-while-revalidate=60${htmlNoTransform}
  Cloudflare-CDN-Cache-Control: public, max-age=3600, stale-while-revalidate=300${htmlNoTransform}
  Link: <${cssFile}>; rel=preload; as=style, <${fontFile}>; rel=preload; as=font; type="font/woff2"; crossorigin`)
  .join('\n\n');
writeFile('_headers', `/*
  X-Content-Type-Options: nosniff
  Cross-Origin-Opener-Policy: same-origin-allow-popups
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'self' 'sha256-${themeHash}' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://github.com

${pageHeaders}

/sitemap.xml
  Cache-Control: no-cache, max-age=0, must-revalidate
  Cloudflare-CDN-Cache-Control: no-store

/events/*
  Cache-Control: no-store
  X-Robots-Tag: noindex

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/images/*
  Cache-Control: public, max-age=604800

/site.webmanifest
  Cache-Control: public, max-age=86400

/favicon.ico
  Cache-Control: public, max-age=604800

/favicon.svg
  Cache-Control: public, max-age=604800

/data/*
  Cache-Control: public, max-age=300
  Access-Control-Allow-Origin: *
`);
writeFile('_redirects', `/plugins/deevad/ /categories/paint/ 301
/plugins/gmic/ /plugins/gmic-plugin/ 301
/plugins/gmic /plugins/gmic-plugin/ 301
/plugins/gmic%20plugin/ /plugins/gmic-plugin/ 301
/plugins/gmic%20plugin /plugins/gmic-plugin/ 301
/guides/install/ /install/ 301
/guides/remove-background/ /remove-background/ 301
/guides/remove-objects/ /remove-objects/ 301
/plugins/pspi/ /photoshop-to-gimp/#pspi 301
/plugins/separate-plus/ /photoshop-to-gimp/#cmyk 301
/plugins/normal-map/ /photoshop-to-gimp/#built-in 301
/plugins/webp/ /photoshop-to-gimp/#built-in 301
/plugins/avif/ /photoshop-to-gimp/#built-in 301
${localizedRedirects.map(([from, to]) => `${from} ${to} 301`).join('\n')}
/plugins/ufraw/ /guides/open-raw-images/ 301
/plugins/darktable/ /guides/open-raw-images/ 301
/plugins /extensions/?type=plugin 301
/scripts /extensions/?type=script 301
/brushes /extensions/?type=brush 301
/themes /extensions/?type=theme 301
/docs /install/ 301
/upload /submit/ 301
`);

const lastModified = JSON.parse(fs.readFileSync(path.join(root, 'data/sitemap-lastmod.json'), 'utf8'));
for (const plugin of plugins) {
  if (plugin.updated) lastModified[pluginHref(plugin)] = plugin.updated;
}
const readPage = route => fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8');
for (const route of ['install', 'install/linux']) {
  const html = readPage(route);
  if (!html.includes('~/.config/GIMP/3.2/') || html.includes('~/.var/app/org.gimp.GIMP/config/GIMP/')) {
    throw new Error(`${route}: check the GIMP 3 Flatpak profile path`);
  }
}
for (const plugin of plugins) {
  const html = readPage('plugins/' + plugin.slug);
  if ((plugin.kind === 'Python' && !html.includes('>Python plug-in')) || html.includes('Script (Python)')) {
    throw new Error(`${plugin.slug}: Python plug-in label missing`);
  }
  const standaloneScriptFu = plugin.kind === 'Script-Fu' && plugin.type === 'plugin';
  if (['puppet-warp', 'mesh-warp'].includes(plugin.slug) &&
      (!plugin.v.includes('3.2+') || !plugin.pythonFolder || plugin.kind !== 'GEGL')) {
    throw new Error(`${plugin.slug}: verify the GIMP 3.2+ requirement and both installation components`);
  }
  for (const os of plugin.os) {
    const platform = platforms[os];
    const section = html.split(`<details data-platform="${platform}">`)[1]?.split('</details>')[0] || '';
    const separator = platform === 'windows' ? '\\' : '/';
    if (standaloneScriptFu && (!section.includes(`plug-ins${separator}</code>`) || section.includes(`${separator}scripts${separator}</code>`))) {
      throw new Error(`${plugin.slug}: standalone Script-Fu belongs in the ${os} plug-ins directory`);
    }
    if ((plugin.kind === 'GEGL' || plugin.geglFilter) && !section.includes(plugin.geglPaths?.[platform] || PATHS[platform].gegl)) {
      throw new Error(`${plugin.slug}: missing ${os} GEGL directory`);
    }
    if (plugin.pythonFolder) {
      if (!section.includes(['plug-ins', plugin.pythonFolder, ''].join(separator))) {
        throw new Error(`${plugin.slug}: missing ${os} Python directory`);
      }
    }
  }
}
writeFile('sitemap.xml', renderSitemap({ dist, origin: SITE_URL, urls: sitemapUrls, lastModified }));
console.log(`Built ${sitemapUrls.length} static pages into dist/ (assets: ${cssFile}, ${jsFile})`);
