import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL as DEFAULT_SITE_URL, INDEXNOW_KEY, SUBMIT_ISSUE_URL, TYPES, KIND_LABEL,
  esc, I, pluginHref, catHref, hostOf, formatDate, PATHS,
  supportsGimp3, downloadButtonsHTML, cardTagsHTML, listingViews, listingCreditHTML, guidePathsFor, installPathsHTML
} from '../src/shared.mjs';
import { installationHTML, relatedHTML } from './details.mjs';
import { disabledPluginHelp, englishLandingPages, installAnswer, installFAQ, installLinks, taskExtras } from './landing-pages.mjs';
import { localizedRoutes, renderLocale } from './locales.mjs';
import { renderSitemap } from './sitemap.mjs';
import { gimp32HTML } from './compatibility.mjs';
import { readCompatibility } from './compatibility-data.mjs';
import { compatibilityHTML, trackerHTML } from './compatibility-results.mjs';
import { loadPluginGuide } from './plugin-guides.mjs';
import { troubleshootingPath, troubleshootHTML, troubleshootList, validateTroubleshooting } from './troubleshooting.mjs';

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
const compatibility = readCompatibility(root, plugins);
const guides = JSON.parse(fs.readFileSync(path.join(root, 'data/guides.json'), 'utf8'));
const troubleshooting = JSON.parse(fs.readFileSync(path.join(root, 'data/troubleshooting.json'), 'utf8'));
for (const entry of troubleshooting) entry.path ??= troubleshootingPath(entry.slug);
const troubleshootingByPath = new Map(troubleshooting.map(entry => [entry.path, entry]));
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
    type: p.type, kind: p.kind, cat: p.cat, lic: p.lic, os: p.os, v: p.v, confirmedVersions: p.confirmedVersions,
    desc: p.desc, about: p.about, tags: p.tags, feat: p.feat,
    legacy: p.legacy, builtIn: p.builtIn, featured: p.featured, upd: p.upd, releaseAssets: p.releaseAssets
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
const HOME = { name: 'Home', path: '/' };
const DIRECTORY = { name: 'Extensions', path: '/extensions/' };
const versionPath = (version) => version.startsWith('3.') ? '/extensions/gimp-3/' : '/extensions/gimp-2-10/';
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
      name: 'gimpplugins',
      url: canonical,
      logo: { '@type': 'ImageObject', ...SITE_LOGO }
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
<meta name="viewport" content="width=device-width, initial-scale=1">
<script>${themeScript}</script>
<link rel="stylesheet" href="${cssFile}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${canonicalPath === '/' ? '<meta name="yandex-verification" content="1652c874eace6e18" />\n' : ''}<link rel="canonical" href="${esc(canonical)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
${alternateTags}
<meta name="theme-color" content="#1a1a1c">
<meta property="og:type" content="website">
<meta property="og:locale" content="${locale?.og || 'en_US'}">
<meta property="og:site_name" content="gimpplugins">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage.url)}">
<meta property="og:image:alt" content="${esc(locale ? title : ogImage.alt)}">${dimensions}
<meta name="twitter:card" content="summary_large_image">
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
      <a href="/extensions/?type=plugin"${nav === 'plugins' ? ' class="active"' : ''}>Plugins</a>
      <a href="/extensions/?type=script"${nav === 'scripts' ? ' class="active"' : ''}>Scripts</a>
      <a href="/extensions/?type=brush"${nav === 'brushes' ? ' class="active"' : ''}>Brushes</a>
      <a href="/install/"${nav === 'docs' ? ' class="active"' : ''}>Docs</a>
      <a class="nav-link" href="/compatibility/"${canonicalPath === '/compatibility/' ? ' aria-current="page"' : ''}>Compatibility</a>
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
  <a class="mlink" href="/extensions/?type=plugin">Plugins</a>
  <a class="mlink" href="/extensions/?type=script">Scripts</a>
  <a class="mlink" href="/extensions/?type=brush">Brushes</a>
  <a class="mlink" href="/install/">Docs</a>
  <a class="mlink" href="/compatibility/">Compatibility</a>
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
        <a href="${versionPath('3.x')}">GIMP 3.x extensions</a>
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
        <a href="/guides/">All GIMP tutorials</a>
        <a href="/starter-pack/">GIMP 3 starter pack</a>
        <a href="/ai-plugins/">AI plugins</a>
        <a href="/filters/">GIMP filters</a>
        <a href="/photoshop-to-gimp/">Switch from Photoshop</a>
        <a href="/registry/">GIMP Plugin Registry</a>
        ${guides.slice(0, 3).map(g => `<a href="${guideHref(g)}">${esc(g.label)}</a>`).join('\n        ')}
        <a href="/install/#migration">GIMP 3.x migration</a>
        <a href="/submit/">Submit an extension</a>
        <a href="https://docs.gimp.org" target="_blank" rel="noopener noreferrer">GIMP documentation ↗</a>
      </div>
      <div class="foot-col">
        <h2>Community</h2>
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

const sitemapPages = [];
const addUrl = (route, source = 'scripts/build.mjs', updated) => {
  sitemapPages.push({ route, source, updated });
};

// 1. Home page
const counts = {};
plugins.forEach((p) => { counts[p.cat] = (counts[p.cat] || 0) + 1; });
const tc = {};
plugins.forEach((p) => { tc[p.type] = (tc[p.type] || 0) + 1; });
const feat = plugins.filter((p) => p.type === 'plugin').sort((a, b) => a.featured - b.featured).slice(0, 4);
const scripts = plugins.filter((p) => p.type === 'script').sort((a, b) => a.featured - b.featured).slice(0, 4);
const v3 = plugins.filter((p) => supportsGimp3(p)).sort((a, b) => a.featured - b.featured).slice(0, 4);
const recent = plugins.slice().sort((a, b) => (b.upd > a.upd ? 1 : -1)).slice(0, 5);
const v3n = plugins.filter((p) => supportsGimp3(p)).length;
const geglN = plugins.filter((p) => p.kind === 'GEGL').length;
const byId = (id) => plugins.find((p) => p.id === id);
validateTroubleshooting(troubleshooting, byId);
const guideHref = guide => Object.hasOwn(taskExtras, guide.slug) ? `/${guide.slug}/` : `/guides/${guide.slug}/`;
const guideLinks = guides.slice(0, 3).map(g => `<a class="pop-chip" href="${guideHref(g)}">${esc(g.label)}</a>`).join('')
  + '<a class="pop-chip" href="/guides/">All tutorials</a>';
const homeVersionHelp = `<section class="section collection-intro">
  <h2>Find extensions for your GIMP version</h2>
  <p>Open <strong>Help → About GIMP</strong> to check which version you have. Start with the <a href="${versionPath('3.x')}">GIMP 3.x directory</a> or the <a href="${versionPath('2.10')}">GIMP 2.10 directory</a>, then check the listing for builds for your operating system. The <a href="/install/">installation guide</a> shows where to put plug-ins, scripts, filters, and brushes.</p>
  <p>Start with the <a href="/starter-pack/">essential free plugins for beginners</a>, then find tools for <a href="/guides/photography-plugins/">photography</a>, <a href="/filters/">graphic design</a> and <a href="/guides/digital-painting/">digital painting</a>.</p>
</section>`;

const homeBody = `<section class="hero"><div class="wrap"><h1>GIMP Plugins</h1><p class="sub">Find a plugin for GIMP 3 or 2.10, check your operating system and download from the author.</p><form class="hero-search" id="heroSearch" role="search">${I('search')}<input id="heroQ" type="text" placeholder="Search by plugin or task…" autocomplete="off" aria-label="Search extensions"><button class="btn btn-primary btn-sm" type="submit">Search</button></form><div class="hero-actions"><a class="btn btn-contrast btn-lg" href="/extensions/">Browse extensions</a><a class="btn btn-secondary btn-lg" href="/compatibility/">Check compatibility</a><a class="btn btn-secondary btn-lg" href="/install/">Install guide</a></div><div class="hero-stats"><div><b>${plugins.length}</b>extensions</div><div><b>${v3n}</b>for GIMP 3.x</div><div><b>${geglN}</b>GEGL filter${geglN === 1 ? '' : 's'}</div></div><div class="hero-pop"><span>How to</span>${guideLinks}</div></div></section><div class="home-sections"><section class="section"><div class="sec-head"><div><h2>GIMP 3 plugin compatibility</h2><p class="sub">Compare test results by GIMP version and operating system.</p></div><a class="see-all" href="/compatibility/">Explore the compatibility tracker</a></div></section><section class="section" id="featured"><div class="sec-head"><div><h2>Featured plugins</h2><p class="sub">Explore community tools for GIMP and visit their project pages.</p></div><a class="see-all" href="/extensions/?type=plugin">See all ${I('arrowR')}</a></div><div class="grid4">${feat.map(cardHTML).join('')}</div></section><section class="section"><div class="sec-head"><div><h2>Compatible with GIMP 3.x</h2><p class="sub"><a class="link" href="/extensions/gimp-3-2/">See GIMP 3.2 plugins and upgrade notes</a></p></div><a class="see-all" href="${versionPath('3.x')}">See all ${I('arrowR')}</a></div><div class="grid4">${v3.map(cardHTML).join('')}</div></section><section class="section"><div class="sec-head"><div><h2>Scripts</h2><p class="sub">Script-Fu and Python automation for repeatable work.</p></div><a class="see-all" href="/extensions/?type=script">See all ${I('arrowR')}</a></div><div class="grid4">${scripts.map(cardHTML).join('')}</div></section><section class="section" id="recent"><div class="sec-head"><div><h2>What&#8217;s new in GIMP plugins</h2><p class="sub">Recent releases in the directory. <a class="link" href="/extensions/gimp-3-2/">Explore GIMP 3.2 changes</a></p></div><a class="see-all" href="/extensions/?sort=updated">See all</a></div><div class="rows">${recent.map(rowHTML).join('')}</div></section><section class="section"><div class="sec-head"><div><h2>Browse by category</h2></div></div><div class="cat-grid">${cats.map((c) => `<a class="cat-tile" href="${catHref(c.id)}">${I(c.icon)}<b>${esc(c.name)}</b><span>${counts[c.id] || 0}</span></a>`).join('')}</div></section>${homeVersionHelp}<section class="cta"><div><h3>Built something for GIMP?</h3><p>Submit it to the directory. Every listing links directly to your official upstream source.</p></div><a class="btn btn-primary" href="/submit/">${I('upload')}Submit an extension</a></section></div>`;
writeFile('index.html', layout({
  title: 'GIMP Plugins Directory | Downloads for GIMP 3.2, 3.0 & 2.10',
  description: 'Compare GIMP plugin compatibility across 3.2, 3.0 and 2.10. Find filters, scripts and brushes, download from the authors and check installation paths.',
  canonicalPath: '/',
  body: homeBody,
  schema: {
    '@type': 'WebSite',
    name: 'gimpplugins',
    inLanguage: 'en',
    publisher: { '@id': PUBLISHER_ID }
  }
}));
addUrl('/', 'gimpplugins.html');

for (const page of [
  {
    path: '/compatibility/', title: 'GIMP plugin compatibility tracker',
    description: 'Check GIMP 3 plugin compatibility by version, operating system and test status. Compare dated results and report what works on your setup.',
    content: trackerHTML(plugins, compatibility)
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
  addUrl(page.path, 'scripts/compatibility.mjs');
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
    </div></section>${troubleshootList(troubleshooting)}</div></div>`
}));
addUrl(guideIndex.path, 'data/guides.json');

for (const guide of guides) {
  const path = guideHref(guide);
  const troubleshootingEntry = troubleshootingByPath.get(path);
  const extras = (taskExtras[guide.slug] || '') + (guide.slug === 'missing-plugins' ? disabledPluginHelp : '');
  const guidePlugins = [...new Set([
    ...guide.choices.map(([id]) => id),
    ...plugins.filter(p => extras.includes(`href="${pluginHref(p)}"`)).map(p => p.id)
  ])];
  const names = new Map(guidePlugins.map(byId).flatMap(p => [[esc(p.name), p],
    ...(p.slug === 'gmic' ? [[esc('G’MIC'), p], [esc("G'MIC"), p]] : [])]));
  const alternation = [...names.keys()].sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const pluginNames = new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternation})(?![\\p{L}\\p{N}])`, 'gu');
  const linked = new Set();
  const inline = value => esc(value).replace(pluginNames, name => {
    const plugin = names.get(name);
    if (linked.has(plugin.id)) return name;
    linked.add(plugin.id);
    return `<a href="${pluginHref(plugin)}">${name}</a>`;
  });
  const lead = inline(guide.answer);
  const steps = guide.steps.map(step => `<li>${inline(step)}</li>`).join('');
  const additional = guidePlugins.map(byId)
    .filter(plugin => !linked.has(plugin.id) && !extras.includes(`href="${pluginHref(plugin)}"`));
  const trail = [...guideTrailRoot, { name: guide.label, path }];
  writeFile(`events/guide/${guide.slug}.txt`, 'ok');
  const options = guidePlugins.map(id => {
    const plugin = byId(id);
    if (!plugin) throw new Error(`Unknown plugin ${id} in ${path}`);
    const reason = guide.choices.find(([choice]) => choice === id)?.[1] || plugin.desc;
    return `<a href="${pluginHref(plugin)}" data-event="guide/${guide.slug}"><strong>${esc(plugin.name)}</strong><span>${esc(reason)}</span></a>`;
  });
  const body = `<div class="page"><div class="wrap">
    ${breadcrumbsHTML(trail)}
    <article class="docs task-guide">
      <h1>${esc(guide.title)}</h1>
      <p class="lead">${lead}</p>
      <ol>${steps}</ol>
      ${extras}
      ${troubleshootingEntry ? troubleshootHTML(troubleshootingEntry, byId) : ''}
      ${additional.length ? `<p>Also compare ${additional.map(plugin => `<a href="${pluginHref(plugin)}">${esc(plugin.name)}</a>`).join(', ')}.</p>` : ''}
      <section class="related-plugins"><h2>${troubleshootingEntry ? 'More tools to check' : 'Tools mentioned'}</h2><p>${esc(guide.question)}</p><div>${options.join('')}</div></section>
      <p><a class="link" href="/install/">Find the installation folder for your operating system</a></p>
      ${guide.slug === 'missing-plugins' ? '<p><a href="/install/linux/">Check Linux, Flatpak and Snap plugin folders</a></p>' : ''}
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
      mentions: guidePlugins.map(id => ({ name: byId(id).name, url: SITE_URL + pluginHref(byId(id)), '@type': byId(id).type === 'brush' ? 'CreativeWork' : 'SoftwareApplication' }))
    }
  }));
  addUrl(path, troubleshootingEntry ? 'data/troubleshooting.json' : 'data/guides.json', troubleshootingEntry?.updated || guide.updated);
}

for (const entry of troubleshooting.filter(item => item.path === troubleshootingPath(item.slug))) {
  const trail = [...guideTrailRoot, { name: entry.title, path: entry.path }];
  writeFile(`${entry.path.slice(1)}index.html`, layout({
    title: `${entry.title} | GIMP Plugins`, description: entry.description,
    canonicalPath: entry.path, nav: 'docs', trail,
    schema: { '@type': 'TechArticle', headline: entry.title },
    body: `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
      <article class="docs task-guide"><h1>${esc(entry.title)}</h1>${troubleshootHTML(entry, byId)}</article></div></div>`
  }));
  addUrl(entry.path, 'data/troubleshooting.json', entry.updated);
}

// Helper for directory pages (/extensions/ and /categories/<slug>/)
function renderDirectoryBody({ catId = '', heading, sub, items, trail = null, help = '' }) {
  const sidebar = `<aside class="home-nav" id="sidebar" aria-label="Browse and filter"><div class="home-nav-head"><strong>${I('filter')}Browse</strong><button type="button" class="icon-btn sb-close" data-action="filters-close" aria-label="Close menu">${I('x')}</button></div><div class="nav-caption">DISCOVER</div><a href="/">${I('grid')} Overview</a><a class="${!catId ? 'home-active' : ''}" href="/extensions/">${I('search')} All extensions <small>${plugins.length}</small></a><a href="/extensions/?type=plugin">${I('layers')} Plugins <small>${tc.plugin || 0}</small></a><a href="/extensions/?type=script">${I('terminal')} Scripts <small>${tc.script || 0}</small></a><a href="/extensions/?type=brush">${I('brush')} Brushes <small>${tc.brush || 0}</small></a><a href="/extensions/?type=theme">${I('palette')} Themes <small>${tc.theme || 0}</small></a><div class="nav-caption">CATEGORIES</div>${cats.map((c) => `<a class="${catId === c.id ? 'home-active' : ''}" href="${catHref(c.id)}">${I(c.icon)} ${esc(c.name)} <small>${counts[c.id] || 0}</small></a>`).join('')}<div class="nav-caption">FILTERS</div><div class="browse-filters"><div class="seg" role="group" aria-label="GIMP version or engine"><button type="button" data-action="ver" data-ver="all" class="on">Any</button><button type="button" data-action="ver" data-ver="3.x">3.x</button><button type="button" data-action="ver" data-ver="2.10">2.10</button><button type="button" data-action="ver" data-ver="GEGL">GEGL</button></div><label class="sb-check"><input type="checkbox" data-filter-oss>Open source license</label><label class="sb-check" title="Bookmarks are saved locally in this browser"><input type="checkbox" data-filter-saved>Saved locally<span class="cnt">0</span></label><button type="button" class="sb-clear" data-action="clear-filters">Clear filters</button></div><div class="nav-caption">RESOURCES</div><a href="/install/">${I('box')} Installation guide</a><a href="/submit/">${I('upload')} Submit an extension</a></aside>`;
  return `<div class="browse-shell" data-limit="${items.length}"${catId ? ` data-cat="${esc(catId)}"` : ''}>${sidebar}<div class="home-main">${trail ? breadcrumbsHTML(trail) : ''}<div class="home-intro"><div class="intro-copy"><div class="intro-kicker">THE COMMUNITY DIRECTORY</div><h1>${esc(heading)}</h1><p>${esc(sub)}</p><form class="home-search" id="discSearchForm" role="search">${I('search')}<input id="discSearch" type="text" autocomplete="off" aria-label="Search directory" placeholder="Search plugins, GEGL filters, scripts…"><button class="btn btn-primary btn-sm" type="submit">Search</button></form><div class="quick-links" id="quickLinks"><button type="button" data-action="quick-ver" data-ver="3.x">GIMP 3.x</button><button type="button" data-action="quick-ver" data-ver="2.10">GIMP 2.10</button><button type="button" data-action="quick-ver" data-ver="GEGL">GEGL</button><button type="button" data-action="quick-saved" title="Bookmarks are saved locally in this browser">Saved locally</button><a href="/install/">Install guide \u2197</a></div></div><div class="intro-art" aria-hidden="true"><svg viewBox="0 0 260 200" fill="none"><rect x="36" y="26" width="188" height="148" rx="9" fill="#202b3c" stroke="#64748b"/><path d="M36 51h188" stroke="#64748b"/><circle cx="49" cy="39" r="3" fill="#94a3b8"/><circle cx="60" cy="39" r="3" fill="#94a3b8"/><rect x="49" y="63" width="25" height="98" rx="3" fill="#344258"/><rect x="85" y="63" width="125" height="98" rx="3" fill="#c4cddd"/><path d="M85 142l43-54 31 35 22-24 29 43v19H85z" fill="#6783ad"/><circle cx="181" cy="84" r="10" fill="#f1d6a0"/><path d="M101 73h93v77h-93z" stroke="white" stroke-dasharray="4 4"/><rect x="159" y="119" width="80" height="62" rx="7" fill="#182337" stroke="#8298ba"/><path d="M174 136h50m-50 14h50m-50 14h50" stroke="#8298ba" stroke-width="2"/><circle cx="190" cy="136" r="4" fill="#e0eaff"/><circle cx="211" cy="150" r="4" fill="#e0eaff"/><circle cx="184" cy="164" r="4" fill="#e0eaff"/></svg></div></div>${help}<div class="browse-bar"><button type="button" class="btn btn-secondary btn-sm" id="btnFilters" data-action="filters-open">${I('filter')}Filters</button><span class="disc-count" id="discCount">Showing ${items.length} of ${items.length} extensions</span><div class="sel-wrap"><select id="sortSel" aria-label="Sort by"><option value="featured" selected>Featured</option><option value="updated">Recently updated</option><option value="v3">GIMP 3.x first</option><option value="az">Name (A\u2013Z)</option></select></div><div class="view-toggle" role="group" aria-label="View"><button type="button" data-action="view" data-view="grid" class="on" aria-label="Grid view">${I('grid')}</button><button type="button" data-action="view" data-view="list" aria-label="List view">${I('list')}</button></div></div><h2 class="sr-only">Extension results</h2><div id="results"><div class="home-cards">${items.map(cardHTML).join('')}</div></div><section class="cta"><div><h3>Built something for GIMP?</h3><p>Submit an extension to the community directory with its official upstream link.</p></div><a class="btn btn-secondary" href="/submit/">Submit an extension</a></section></div></div>`;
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
    <li><a href="/plugins/gmic/">G’MIC</a> adds a library of image effects. Pick a GIMP 2.10 build for your platform from upstream.</li>
    <li><a href="/plugins/export-layers/">Export Layers</a> saves layers as separate files. Check the upstream release notes for the older GIMP 2.10 branch and its Python requirements.</li>
    <li><a href="/plugins/wavelet-decompose/">Wavelet Decompose</a> is built in. Open <strong>Filters → Enhance → Wavelet Decompose</strong> to separate texture and tones without downloading a plug-in.</li>
  </ul>
</section>`;
for (const collection of [
  {
    version: '3.x',
    heading: 'GIMP 3.x plugins and extensions',
    summary: 'Browse extensions listed for GIMP 3.x, including Python plugins and workspace themes.',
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
  const trail = [HOME, DIRECTORY, { path, name: `GIMP ${version}` }];
  const items = allSorted.filter((p) => version === '3.x' ? supportsGimp3(p) : p.v.includes(version));
  const body = `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
    <header class="collection-intro">
      <h1 class="page-h1">${esc(heading)}</h1>
      <p class="page-lead">${esc(summary)}</p>
      <p>${esc(guidance)}</p>
      <p><a href="${source}">${esc(sourceName)}</a> · <a href="/install/">Installation guide</a> · <a href="${versionPath(other)}">GIMP ${other} extensions</a></p>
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
    body: renderDirectoryBody({ catId: c.id, heading: c.name, sub: c.description, items, trail, help: `${categoryHelp[c.id] || ''}<p><a class="link" href="/compatibility/">Compare GIMP versions and platforms</a></p>` })
  }));
  addUrl(catHref(c.id), 'data/categories.json', c.updated);
}

// 4. /plugins/<slug>/
for (const p of plugins) {
  if (p.releaseAssets?.length) writeFile(`events/download/${p.slug}.txt`, 'ok');
  const record = compatibility.get(p.slug);
  const deepGuide = loadPluginGuide(root, p, record, byId);
  const dlURL = p.dlUrl || p.url;
  const directGuides = guides.filter(g => g.choices.some(([id]) => id === p.id));
  const categoryGuides = guides.filter(g => g.choices.some(([id]) => byId(id).cat === p.cat));
  const relatedGuides = [...new Map([...directGuides, ...categoryGuides,
    { title: 'How to install GIMP plugins', path: '/install/' },
    ...guides.filter(g => ['missing-plugins', 'gimp-3-vs-2-10'].includes(g.slug))
  ].map(g => [g.path || guideHref(g), g.title])).entries()].slice(0, 2);
  const dlHost = hostOf(dlURL);
  const srcHost = hostOf(p.url);
  const kindCls = p.kind === 'GEGL' ? 'chip ok' : 'chip type';
  const sources = p.sources || [];
  const migration = p.id === 'bimp'
    ? '<p class="callout info">Using GIMP 3? <a class="link" href="/plugins/batcher/">Install Batcher for batch processing</a>. BIMP was built for the GIMP 2 plug-in API.</p>'
    : p.id === 'export-layers' ? '<p><a class="link" href="/plugins/batcher/">Use Batcher for batch processing in GIMP 3</a>.</p>' : '';
  const canon = pluginHref(p);
  const trail = [...categoryTrail(p.cat), { name: p.name, path: canon }];
  const body = `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}<div class="det-head"><div class="det-info"><h1>${esc(p.name)}</h1>${listingCreditHTML(p)}<p class="det-summary">${esc(p.desc)}</p><div class="det-chips"><span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span><a class="chip" href="${catHref(p.cat)}">${esc(catName(p.cat))}</a>${p.v.map((v) => `${v === '2.8' ? '<span class="chip ok">GIMP 2.8</span>' : `<a class="chip ok" href="${versionPath(v)}">GIMP ${esc(v)}</a>`}`).join('')}${p.legacy ? '<span class="chip warn">legacy</span>' : ''}${p.builtIn ? '<span class="chip ok">Built in</span>' : ''}</div></div><div class="det-actions" id="downloads">${downloadButtonsHTML(p)}<a class="btn ${p.releaseAssets?.length ? 'btn-secondary' : 'btn-primary btn-lg'}" href="${esc(dlURL)}" target="_blank" rel="noopener noreferrer">${p.kind === 'Source' ? `${I('code')}View source` : p.builtIn ? `${I('external')}Read GIMP manual` : `${I('external')}${p.releaseAssets?.length ? 'Release notes' : 'Get extension'}`}</a><span class="dl-trust">Upstream: <b>${esc(dlHost)}</b></span><a class="dl-alt" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Official homepage / source ${I('external')}</a><div class="row"><button type="button" class="btn btn-secondary" data-action="save" data-save-id="${p.id}" aria-pressed="false" title="Bookmarks are saved locally in this browser">${I('heart')}<span class="save-lbl">Save</span></button><button type="button" class="btn btn-secondary" data-action="share" data-share-url="${SITE_URL}${canon}" aria-label="Copy link" title="Copy canonical link">${I('share')}</button></div></div><div class="det-stats"><div class="det-stat">${I('code')}<div><b>${esc(p.lic)}</b><span>license</span></div></div><div class="det-stat">${I('layers')}<div><b>${esc(KIND_LABEL[p.kind] || p.kind)}</b><span>plugin type</span></div></div><div class="det-stat">${I('globe')}<div><b>${esc(osNames(p).join(' / '))}</b><span>platforms</span></div></div><div class="det-stat">${I('clock')}<div><b><time datetime="${p.upd}">${formatDate(p.upd)}</time></b><span>catalog release date</span></div></div></div></div>${compatibilityHTML(record, { showIssues: !deepGuide })}<div class="det-layout" style="margin-top:26px"><div class="det-content">${deepGuide?.html || `<h2>About</h2><p>${esc(p.about)}</p>
    ${p.id === 'photogimp' ? '<p><a class="link" href="/photoshop-to-gimp/">PhotoGIMP setup and Photoshop tool equivalents</a></p>' : ''}
    ${installationHTML(p)}
    ${migration}<h2>Features</h2><ul class="feat-list">${p.feat.map((f) => `<li>${I('check')}<span>${esc(f)}</span></li>`).join('')}</ul>${p.legacy ? '<div class="callout"><b>Legacy project.</b> Upstream development has stalled; verify compatibility before relying on it in production.</div>' : ''}`}</div>
    <aside>
    <div class="side-card"><h2>Details</h2><div class="side-row"><span class="l">Type</span><span class="v">${esc(KIND_LABEL[p.kind] || p.kind)}</span></div><div class="side-row"><span class="l">License</span><span class="v">${esc(p.lic)}</span></div><div class="side-row"><span class="l">Updated</span><span class="v">${esc(p.upd)}</span></div><div class="side-row"><span class="l">Host</span><span class="v">${esc(srcHost)}</span></div></div><div class="side-card"><h2>Links</h2><a class="side-link" href="${esc(dlURL)}" target="_blank" rel="noopener noreferrer">${p.kind === 'Source' ? 'Source project' : p.builtIn ? 'GIMP manual' : `${I('download')}Upstream downloads`} ${I('external')}</a><a class="side-link" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${I('globe')}Official homepage ${I('external')}</a><button type="button" class="side-link" data-action="report-open" data-name="${esc(p.name)}" style="width:100%;text-align:left">${I('flag')}Report Error / Request Removal</button></div>${sources.length ? `<section class="side-card"><h2>Compatibility sources</h2>${sources.map(({ label, url }) => `<a class="side-link" href="${esc(url)}">${esc(label)} ${I('external')}</a>`).join('')}</section>` : ''}<div class="side-card"><h2>Tags</h2><div class="tags">${cardTagsHTML(p, 8, false)}</div></div></aside></div>
    ${relatedHTML(p, byId, plugins, relatedGuides)}
    </div></div>`;

  const software = p.type === 'plugin' || p.type === 'script';
  writeFile(`plugins/${p.slug}/index.html`, layout({
    title: `${p.name} for GIMP${p.v.length ? ' ' + p.v.join(' / ') : ''} | ${p.builtIn ? 'Usage guide' : p.releaseAssets ? 'Downloads and installation' : 'Installation and compatibility'}`,
    description: p.desc,
    canonicalPath: canon,
    nav: p.type === 'script' ? 'scripts' : p.type === 'brush' ? 'brushes' : 'plugins',
    body,
    trail,
    schema: {
      '@type': 'WebPage',
      citation: [...new Set([p.url, ...sources.map(({ url }) => url)])],
      mainEntity: {
        '@type': software ? 'SoftwareApplication' : 'CreativeWork',
        name: p.name,
        description: p.desc,
        creditText: p.author,
        url: p.url,
        ...(software ? {
          applicationCategory: 'MultimediaApplication',
          ...(p.releaseAssets ? { downloadUrl: p.releaseAssets.map(asset => asset.url) } : {}),
          operatingSystem: osNames(p).join(', '),
          ...(p.v.length ? { softwareRequirements: `GIMP ${p.v.join(' / ')}` } : {})
        } : { genre: TYPES[p.type] }),
      }
    }
  }));
  addUrl(canon, deepGuide?.source || 'data/plugins.json', deepGuide?.updated || p.updated);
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
  <p>Browse <a class="link" href="${versionPath('3.x')}">GIMP 3.x extensions</a> or <a class="link" href="${versionPath('2.10')}">GIMP 2.10 extensions</a> to find a release.</p>
  <h2>Find the installation folders</h2>
  <p>Use the folders listed in GIMP under <kbd>Preferences</kbd> → <kbd>Folders</kbd> for plug-ins, scripts, and brushes. GIMP 3.2 and 3.0 use different profile folders. GEGL filters use a separate directory. <a class="link" href="https://docs.gimp.org/3.2/en/gimp-fire-up.html">GIMP 3.2 profile locations</a> · <a class="link" href="https://docs.gimp.org/3.0/en/gimp-fire-up.html">GIMP 3.0 profile locations</a></p>
  <div class="det-install-card" id="installHelper">${Object.entries(PATHS).map(([os, { label }]) => `
    <details data-platform="${os}">
      <summary>${esc(label)} installation folders</summary>
      ${installPathsHTML(guidePathsFor(os))}
    </details>`).join('')}
  </div>
  <div class="callout info"><b>Flatpak on Linux.</b> The GIMP profile is usually under <code>~/.var/app/org.gimp.GIMP/config/GIMP/</code>. The GEGL filters folder is <code>~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/</code>.</div>
  <h2>Install by extension type</h2>
  <dl class="install-types">
    <dt>Python and binary plug-ins</dt><dd>For GIMP 3, put each plug-in inside a subfolder with the same base name as its executable or script. For example, put <code>my-tool.py</code> in <code>plug-ins/my-tool/</code>. Make the file executable on Linux and macOS, then restart GIMP. <a class="link" href="https://developer.gimp.org/resource/writing-a-plug-in/tutorial-python/">GIMP plug-in guide</a></dd>
    <dt>GEGL filters</dt><dd>Copy the library into <code>gegl-0.4/plug-ins/</code> and restart GIMP. The file is typically <code>.dll</code> on Windows, <code>.so</code> on Linux, or <code>.dylib</code> on macOS. <a class="link" href="https://developer.gimp.org/resource/writing-a-filter/architecture-install/">GEGL installation reference</a></dd>
    <dt>Script-Fu</dt><dd>Traditional <code>.scm</code> scripts go in <code>scripts/</code>. Standalone Script-Fu plug-ins for GIMP 3 use a matching subfolder in <code>plug-ins/</code>. Follow the upstream instructions to identify the kind you downloaded. <a class="link" href="https://developer.gimp.org/resource/writing-a-plug-in/tutorial-script-fu/">GIMP Script-Fu guide</a></dd>
    <dt>Brushes and themes</dt><dd>Copy brush files into the personal <code>brushes/</code> folder and refresh the Brushes dialog. For a theme or workspace patch, back up your GIMP profile and follow the project’s install instructions.</dd>
  </dl>
  <h2 id="migration">Moving from GIMP 2.10 to GIMP 3</h2>
  <p>Look for an upstream release for GIMP 3. Use <a class="link" href="/plugins/batcher/">Batcher</a> for common BIMP or Export Layers workflows. See the <a class="link" href="/extensions/gimp-3/#migration">GIMP 3 migration options</a> for texture repair, DDS and wavelet decomposition.</p>
  <h2>A plug-in or filter is missing</h2>
  <p>Check the GIMP version, operating system, and CPU architecture supported by the download. For a GIMP 3 plug-in, check that the folder and file have the same base name. For a GEGL filter, check the GEGL directory above and restart GIMP.</p>
  ${disabledPluginHelp}
  ${troubleshootList(troubleshooting)}
</article></div></div>`;
writeFile('install/index.html', layout({
  title: 'How to Install GIMP Plugins, Scripts and GEGL Filters | gimpplugins',
  description: 'Copy-paste install paths for GIMP 3.x plugins, GIMP 2.10 plugins, GEGL filters, Script-Fu scripts and brush packs on Windows, Linux and macOS.',
  canonicalPath: '/install/',
  nav: 'docs',
  body: docsBody,
  trail: guideTrail,
  schema: installFAQ(installAnswer)
}));
addUrl('/install/');

const landingCards = ids => `<div class="grid4 landing-cards">${ids.map(id => cardHTML(byId(id))).join('')}</div>`;
for (const { path, title, description, content, schema } of englishLandingPages(landingCards)) {
  const troubleshootingEntry = troubleshootingByPath.get(path);
  const trail = [HOME, ...(path.startsWith('/install/') ? [{ name: 'Install guide', path: '/install/' }] : []), { name: title, path }];
  writeFile(`${path.slice(1)}index.html`, layout({
    title: `${title} | GIMP Plugins`, description, canonicalPath: path, trail, nav: 'docs',
    schema: schema || { '@type': 'WebPage' },
    body: `<div class="page"><div class="wrap">${breadcrumbsHTML(trail)}
      <article class="docs task-guide"><h1>${esc(title)}</h1><p class="lead">${esc(description)}</p>
      ${content}
      ${troubleshootingEntry ? troubleshootHTML(troubleshootingEntry, byId) : ''}</article></div></div>`
  }));
  addUrl(path, troubleshootingEntry ? 'data/troubleshooting.json' : 'scripts/landing-pages.mjs', troubleshootingEntry?.updated);
}

for (const page of translatedPages) {
  const locale = locales[page.lang];
  const noindex = ['nl', 'pl'].includes(page.lang) && !tier1[page.lang];
  writeFile(`${page.path.slice(1)}index.html`, layout({
    title: page.title, description: page.intro, canonicalPath: page.path, lang: page.lang,
    noindex, schema: { '@type': 'WebPage' }, body: renderLocale(page, locale, byId)
  }));
  if (!noindex) addUrl(page.path, tier1[page.lang] ? 'data/tier1.json' : 'data/locales.json', page.updated);
}

// 6. /submit/
const submitBody = `<div class="page"><div class="wrap"><nav class="crumbs"><a href="/">Home</a><span>/</span><span>Submit</span></nav><div class="two-col"><div><h1 class="page-h1">Submit an extension</h1><p class="page-lead">Every listing links directly to the author\u2019s official upstream source. Submit a GIMP plugin, GEGL filter, Script-Fu pack, brush set, or theme below.</p><ul class="crit"><li>${I('check')}<span><b>Works today.</b> Runs on GIMP 2.10 or 3.x on at least one major OS.</span></li><li>${I('check')}<span><b>Direct official link.</b> A stable upstream repo, release page, or project site. No login walls or ad-wrapped mirrors.</span></li><li>${I('check')}<span><b>Clear license.</b> Open source preferred; redistribution terms clearly stated.</span></li><li>${I('check')}<span><b>Accurate metadata.</b> License, OS support, and plugin type (GEGL / Python / Source / Binary / Script-Fu).</span></li></ul><div class="submit-alt"><span>Prefer GitHub?</span><a class="btn btn-secondary btn-sm" href="${SUBMIT_ISSUE_URL}" target="_blank" rel="noopener noreferrer">Submit via GitHub Issue ${I('external')}</a></div></div><div class="form-card" id="uploadCard"><form id="uploadForm" novalidate><div class="field" id="wName"><label for="fName">Extension name</label><input type="text" id="fName" maxlength="60" placeholder="e.g. GEGL Drop Shadow Pro" autocomplete="off"><span class="err">Name required — at least 2 characters.</span></div><div class="field-row"><div class="field" id="wType"><label for="fType">Type</label><select id="fType"><option value="">Select…</option>${Object.keys(TYPES).map((t) => `<option value="${t}">${TYPES[t]}</option>`).join('')}<option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fTypeCustom" maxlength="32" placeholder="e.g. LUT pack, Palette, Pattern…" autocomplete="off" aria-label="Custom extension type" hidden><span class="err" id="errType">Pick a type.</span></div><div class="field" id="wCat"><label for="fCat">Category</label><select id="fCat"><option value="">Select…</option>${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}<option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fCatCustom" maxlength="32" placeholder="e.g. Color grading, Typography…" autocomplete="off" aria-label="Custom category" hidden><span class="err" id="errCat">Pick a category.</span></div></div><div class="field-row"><div class="field" id="wKind"><label for="fKind">Engine / Format</label><select id="fKind"><option value="Source">Source</option><option value="Binary">Binary (compiled download)</option><option value="GEGL">GEGL</option><option value="Python">Python</option><option value="Script-Fu">Script-Fu</option><option value="Brushes">Brushes</option><option value="Theme">Theme</option><option value="other">Other (custom…)</option></select><input type="text" class="custom-input" id="fKindCustom" maxlength="32" placeholder="e.g. Rust, Lua, Scheme, AppImage…" autocomplete="off" aria-label="Custom engine or format" hidden><span class="err" id="errKind">Enter an engine or format (min 2 chars).</span></div><div class="field" id="wLic"><label for="fLic">License</label><select id="fLic"><option value="">Select…</option>${['GPL-2.0', 'GPL-3.0', 'MIT', 'Apache-2.0', 'BSD-3-Clause', 'CeCILL v2.1', 'CC-BY-4.0', 'Other / see project'].map((l) => `<option>${l}</option>`).join('')}</select><input type="text" class="custom-input" id="fLicCustom" maxlength="40" placeholder="Optional: SPDX / license (e.g. LGPL-2.1)" autocomplete="off" aria-label="Custom license" hidden><span class="err">Pick a license.</span></div></div><div class="field" id="wVer"><label>GIMP versions (only if documented)</label><div class="checks"><label><input type="checkbox" id="v210">2.10</label><label><input type="checkbox" id="v3x">3.x</label></div></div><div class="field" id="wUrl"><label for="fUrl">Official upstream / release URL</label><input type="url" id="fUrl" placeholder="https://github.com/you/your-extension" autocomplete="off"><span class="err">A valid http(s) URL is required.</span></div><div class="field" id="wDesc"><label for="fDesc">Short description</label><textarea id="fDesc" maxlength="160" placeholder="One clear sentence describing what it does."></textarea><div class="count"><span id="descCount">0</span> / 160 — min 20</div><span class="err">At least 20 characters.</span></div><div class="field" id="wImg"><label for="fImg">Screenshot from the upstream README or release <span class="opt">(optional · 16:9 recommended)</span></label><div class="img-drop" id="imgDrop"><input type="file" id="fImg" accept="image/png,image/jpeg,image/webp" aria-label="Upload screenshot image"><div id="imgDropEmpty">${I('upload')}<div class="drop-title">Click or drag &amp; drop an image</div><div class="drop-sub">PNG, JPG, or WebP · max 5 MB</div></div><div id="imgDropPrev" hidden><div class="img-prev-wrap"><img id="imgPrevEl" alt="Screenshot preview"></div><div class="img-prev-bar"><span class="img-prev-meta" id="imgPrevMeta"></span><button type="button" class="img-prev-remove" id="imgPrevRemove">Remove</button></div></div></div><span class="err" id="imgErr">Please choose a PNG, JPG, or WebP image under 5 MB.</span></div><div class="field" id="wConfirm"><label class="checks" style="padding:0"><input type="checkbox" id="fConfirm"><span style="font-size:13px;font-weight:500">I confirm this links to an official source free of adware.</span></label><span class="err">Please confirm before submitting.</span></div><button type="submit" class="btn btn-primary btn-block btn-lg">Submit extension</button><p class="form-note">Drafts are saved locally in this browser, or open the pre-filled GitHub issue to submit publicly.</p></form></div></div></div></div>`;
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
writeFile('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`);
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

${['sitemap', 'sitemap-pages', 'sitemap-plugins'].map(name => `/${name}.xml
  Cache-Control: no-cache, max-age=0, must-revalidate
  Cloudflare-CDN-Cache-Control: no-store`).join('\n\n')}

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
/guides/install/ /install/ 301
/guides/remove-background/ /remove-background/ 301
/guides/remove-objects/ /remove-objects/ 301
/plugins/pspi/ /photoshop-to-gimp/#pspi 301
/plugins/separate-plus/ /photoshop-to-gimp/#cmyk 301
/plugins/normal-map/ /photoshop-to-gimp/#built-in 301
/plugins/webp/ /photoshop-to-gimp/#built-in 301
/plugins/avif/ /photoshop-to-gimp/#built-in 301
${localizedRedirects.map(([from, to]) => `${from} ${to} 301`).join('\n')}
${troubleshooting.filter(entry => entry.path !== troubleshootingPath(entry.slug))
  .map(entry => `${troubleshootingPath(entry.slug)} ${entry.path} 301`).join('\n')}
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
for (const [file, xml] of renderSitemap({ root, dist, origin: SITE_URL, pages: sitemapPages, lastModified })) {
  writeFile(file, xml);
}
console.log(`Built ${sitemapPages.length} indexable pages into dist/ (assets: ${cssFile}, ${jsFile})`);
