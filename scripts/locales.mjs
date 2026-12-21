import { PATHS, esc, guidePathsFor, pluginHref } from '../src/shared.mjs';
import { packagePluginPaths } from './landing-pages.mjs';

const englishPaths = {
  home: '/', install: '/install/', ai: '/ai-plugins/',
  batch: '/guides/batch-resize-images/', photoshop: '/photoshop-to-gimp/'
};
const cards = [
  ["G’MIC-Qt", '/plugins/gmic/'],
  ['Resynthesizer', '/plugins/resynthesizer/'],
  ['PhotoGIMP', '/plugins/photogimp/'],
  ['Batcher', '/plugins/batcher/'],
  ['OpenVINO', '/plugins/openvino/'],
  ['Rembg', 'https://github.com/ismdevteam/gimp3-rembg-plugin'],
  ['GEGL Effects', '/plugins/gegl-effects/'],
  ['OpenFill', '/plugins/openfill/']
];

export function localizedRoutes(locales, tier1) {
  const groups = Object.fromEntries(Object.entries(englishPaths).map(([topic, path]) => [topic, { en: path }]));
  const pages = [];
  const redirects = [];
  for (const [lang, locale] of Object.entries(locales)) {
    const { home, install, ai } = locale;
    const [oldInstall, installTitle, installHeading, installIntro] = install;
    const tier = tier1[lang];
    const [installSlug, aiSlug, batchSlug, photoshopSlug] = tier?.routes || [oldInstall, ai?.[0]];
    locale.navLabels = { home: locale.ui[0], install: locale.ui[1], ai: locale.ui[2] };
    locale.tier = tier;
    const routes = { home: `/${lang}/`, install: installSlug.startsWith('#') ? `/${lang}/${installSlug}` : `/${lang}/${installSlug}/` };
    pages.push({ lang, topic: 'home', path: routes.home, title: home[0], heading: home[1], intro: home[2] });
    if (installTitle) {
      pages.push({ lang, topic: 'install', path: routes.install, title: installTitle, heading: installHeading, intro: installIntro });
    }
    if (ai) {
      routes.ai = `/${lang}/${aiSlug}/`;
      pages.push({ lang, topic: 'ai', path: routes.ai, title: ai[1], heading: ai[2], intro: ai[3] });
    }
    if (tier) {
      if (!oldInstall.startsWith('#') && oldInstall !== installSlug) redirects.push([`/${lang}/${oldInstall}/`, routes.install]);
      if (ai[0] !== aiSlug) redirects.push([`/${lang}/${ai[0]}/`, routes.ai]);
      for (const [topic, slug, label] of [['batch', batchSlug, tier.nav[0]], ['photoshop', photoshopSlug, tier.nav[1]]]) {
        const [heading, intro] = tier[topic];
        routes[topic] = `/${lang}/${slug}/`;
        locale.navLabels[topic] = label;
        pages.push({ lang, topic, path: routes[topic], title: heading, heading, intro });
      }
    }
    locale.routes = routes;
  }
  for (const page of pages) {
    groups[page.topic][page.lang] = page.path;
    page.updated = tier1[page.lang]?.updated;
  }
  return { pages, groups, redirects };
}

export function renderLocale(page, locale, byId) {
  const { topic, heading, intro } = page;
  const tier = locale.tier;
  const [directory, install, ai, , , , , officialLabel, englishLabel] = locale.ui;
  const [folderHeading, folderIntro, stepsHeading] = locale.paths;
  const folder = (label, paths) => `<div class="path-block"><div class="lbl">${esc(label)}</div>
    ${paths.map(path => `<div class="code-row"><code>${esc(path)}</code></div>`).join('')}</div>`;
  const folderHTML = Object.entries(PATHS).map(([key, { label }]) => {
    const paths = guidePathsFor(key);
    return folder(key === 'linux' ? tier?.labels[0] || label : label, paths.slice(0, 3).map(row => row.path));
  }).join('') + ['flatpak', 'snap'].map(pkg =>
    folder(pkg === 'flatpak' ? 'Flatpak (Linux)' : 'Snap (Linux)', packagePluginPaths[pkg])).join('')
    + folder('GEGL', ['windows', 'linux', 'mac'].map(os => PATHS[os].gegl));
  const sections = (tier?.[`${topic}Sections`] || (topic === 'home' ? locale.hubSections : null) || []).map(([title, text]) =>
    `<section><h2>${esc(title)}</h2><p>${esc(text)}</p></section>`).join('');
  const installHTML = `<section id="${esc(locale.install[0].replace(/^#/, ''))}">
    ${topic === 'home' ? `<h2>${esc(locale.install[2])}</h2><p>${esc(locale.install[3])}</p>` : ''}
    <h2>${esc(folderHeading)}</h2><p>${esc(tier?.labels[1] || folderIntro)}</p>
    <div class="det-install-card">${folderHTML}</div>
    <h2>${esc(stepsHeading)}</h2><ol>${locale.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
  </section>`;
  const cardIndexes = {
    home: tier ? [0, 1, 3, 2, 6] : [0, 1, 2, 3, 4],
    ai: tier ? [4, 7, 5, 1] : [4, 5, 1],
    batch: [3], photoshop: [2, 0, 6, 3]
  }[topic] || [];
  const listings = cardIndexes.map(index => {
    const description = locale.cards[index] || tier?.extraCards[index - 6];
    if (!description?.trim()) throw new Error(`Missing ${page.lang} description for ${cards[index][0]}`);
    return [...cards[index], description];
  });
  if (topic === 'home' && tier) {
    for (const [id, description] of Object.entries(tier.hubPlugins)) {
      const plugin = byId(id);
      if (!plugin) throw new Error(`Unknown localized plugin: ${id}`);
      listings.push([plugin.name, pluginHref(plugin), description]);
    }
  }
  const selection = `<section class="localized-cards" aria-label="${esc(locale.navLabels[topic] || directory)}">
    ${listings.map(([name, href, description]) =>
      `<article class="card"><h2>${esc(name)}</h2><p class="card-desc">${esc(description)}</p>
        <a class="link" href="${esc(href)}"${href.startsWith('/') ? ' hreflang="en"' : ''}>${esc(href.startsWith('/') ? englishLabel : 'GitHub')}<span class="sr-only"> (${esc(name)})</span></a>
      </article>`).join('')}
  </section>`;
  return `<div class="page"><div class="wrap"><article class="docs task-guide">
    <h1>${esc(heading)}</h1><p class="lead">${esc(intro)}</p>
    ${topic === 'install' ? installHTML : ''}
    ${sections}
    ${topic !== 'install' ? selection : ''}
    ${topic === 'home' && locale.install[0].startsWith('#') ? (tier
      ? `<p id="${esc(locale.install[0].slice(1))}"><a href="${locale.routes.install}">${esc(locale.install[2])}</a></p>`
      : installHTML) : ''}
    <nav class="local-links" aria-label="${esc(locale.ui[5])}">
      ${topic !== 'install' ? `<a href="${locale.routes.install}">${esc(install)}</a>` : ''}
      ${topic !== 'ai' && locale.routes.ai ? `<a href="${locale.routes.ai}">${esc(ai)}</a>` : ''}
      ${topic === 'photoshop' ? '<a href="https://github.com/rodlie/cyan">Cyan</a><a href="https://www.darktable.org/">darktable</a><a href="https://rawtherapee.com/">RawTherapee</a><a href="https://hugin.sourceforge.io/">Hugin</a>' : ''}
      <a href="https://www.gimp.org/downloads/" hreflang="en">${esc(officialLabel)}</a>
    </nav>
  </article></div></div>`;
}
