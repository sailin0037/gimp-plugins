import { PATHS, esc, guidePathsFor } from '../src/shared.mjs';
import { flatpakPath } from './landing-pages.mjs';

const englishPaths = { home: '/', install: '/install/', ai: '/ai-plugins/' };
const cards = [
  ["G’MIC-Qt", '/plugins/gmic/'],
  ['Resynthesizer', '/plugins/resynthesizer/'],
  ['PhotoGIMP', '/plugins/photogimp/'],
  ['Batcher', '/plugins/batcher/'],
  ['OpenVINO', '/plugins/openvino/'],
  ['Rembg', 'https://github.com/ismdevteam/gimp3-rembg-plugin']
];

export function localizedRoutes(locales) {
  const groups = Object.fromEntries(Object.entries(englishPaths).map(([topic, path]) => [topic, { en: path }]));
  const pages = [];
  for (const [lang, locale] of Object.entries(locales)) {
    const { home, install, ai } = locale;
    const [installSlug, installTitle, installHeading, installIntro] = install;
    const routes = { home: `/${lang}/`, install: installSlug.startsWith('#') ? `/${lang}/${installSlug}` : `/${lang}/${installSlug}/` };
    pages.push({ lang, topic: 'home', path: routes.home, title: home[0], heading: home[1], intro: home[2] });
    if (installTitle) {
      pages.push({ lang, topic: 'install', path: routes.install, title: installTitle, heading: installHeading, intro: installIntro });
    }
    if (ai) {
      routes.ai = `/${lang}/${ai[0]}/`;
      pages.push({ lang, topic: 'ai', path: routes.ai, title: ai[1], heading: ai[2], intro: ai[3] });
    }
    locale.routes = routes;
  }
  for (const { lang, topic, path } of pages) groups[topic][lang] = path;
  return { pages, groups };
}

export function renderLocale(page, locale) {
  const { lang, topic, heading, intro } = page;
  const [directory, install, ai, , , , , officialLabel, englishLabel] = locale.ui;
  const [folderHeading, folderIntro, stepsHeading] = locale.paths;
  const folderHTML = Object.entries(PATHS).map(([key, { label }]) =>
    `<div class="path-block"><div class="lbl">${esc(label)}</div><div class="code-row"><code>${esc(guidePathsFor(key)[1].path)}</code></div></div>`).join('');
  const installHTML = `<section id="${esc(locale.install[0].replace(/^#/, ''))}">
    ${topic === 'home' ? `<h2>${esc(locale.install[2])}</h2><p>${esc(locale.install[3])}</p>` : ''}
    <h2>${esc(folderHeading)}</h2><p>${esc(folderIntro)}</p>
    <div class="det-install-card">${folderHTML}
      <div class="path-block"><div class="lbl">Flatpak (Linux)</div><div class="code-row"><code>${esc(flatpakPath)}</code></div></div>
    </div>
    <h2>${esc(stepsHeading)}</h2><ol>${locale.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
  </section>`;
  const cardIndexes = topic === 'ai' ? [4, 5, 1] : [0, 1, 2, 3, 4];
  const selection = `<section class="localized-cards" aria-label="${esc(topic === 'ai' ? ai : directory)}">
    ${cardIndexes.map(index => {
      const [name, href] = cards[index];
      return `<article class="card"><h2>${esc(name)}</h2><p class="card-desc">${esc(locale.cards[index])}</p>
        <a class="link" href="${esc(href)}"${href.startsWith('/') ? ' hreflang="en"' : ''}>${esc(href.startsWith('/') ? englishLabel : 'GitHub')}<span class="sr-only"> (${esc(name)})</span></a>
      </article>`;
    }).join('')}
  </section>`;
  return `<div class="page"><div class="wrap"><article class="docs task-guide">
    <h1>${esc(heading)}</h1><p class="lead">${esc(intro)}</p>
    ${topic === 'install' ? installHTML : selection}
    ${topic === 'home' && locale.install[0].startsWith('#') ? installHTML : ''}
    <nav class="local-links" aria-label="${esc(locale.ui[5])}">
      ${topic !== 'install' ? `<a href="${locale.routes.install}">${esc(install)}</a>` : ''}
      ${topic !== 'ai' && locale.routes.ai ? `<a href="${locale.routes.ai}">${esc(ai)}</a>` : ''}
      <a href="https://www.gimp.org/downloads/" hreflang="en">${esc(officialLabel)}</a>
    </nav>
  </article></div></div>`;
}
