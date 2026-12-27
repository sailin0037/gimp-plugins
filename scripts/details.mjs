import { PATHS, platforms, esc, pluginHref, installOptionsFor, installPathsHTML } from '../src/shared.mjs';

export function compatibilityHTML(p) {
  const v3 = p.v.find(v => v.startsWith('3.'));
  const current = v3 === '3.x' ? 'Documented by upstream' : v3 ? 'GIMP ' + v3 : 'Unverified';
  const classic = p.v.includes('2.10') ? 'Documented by upstream' : 'Unverified';
  const row = (label, value) => `<div class="side-row"><span class="l">${esc(label)}</span><span class="v">${esc(value)}</span></div>`;
  return `<section class="side-card"><h2>Compatibility</h2>
    ${row('GIMP 3+', p.status3 || current)}
    ${row('GIMP 2.10', p.status210 || classic)}
    ${p.v.includes('2.8') ? row('GIMP 2.8', 'Documented by upstream') : ''}
    ${row('Listed platforms', p.os.map(os => PATHS[platforms[os]].label).join(', '))}
    <a class="side-link" href="/compatibility/">Compare plugin compatibility</a>
    ${!p.v.length ? '<a class="side-link" href="' + esc(p.url) + '">Check upstream requirements</a>' : ''}
  </section>`;
}

export function evidenceHTML(record) {
  const labels = { tested: 'Tested by us', upstream: 'Documented upstream', community: 'Community reported' };
  const tested = [...(record?.tested || [])].sort((a, b) => b.date.localeCompare(a.date));
  const entries = [...tested.map(entry => ({ ...entry, type: 'tested' })), ...(record?.evidence || [])];
  if (!entries.length) return '';
  return `<section id="compatibility-evidence"><h2>Compatibility evidence</h2>
    <ul>${entries.map(entry => `<li>
      <strong>${labels[entry.type]}</strong> · ${esc(entry.release)} · GIMP ${esc(entry.gimp)} · ${esc(entry.os)}
      ${entry.date ? ` · <time datetime="${esc(entry.date)}">${esc(entry.date)}</time>` : ''}
      <p>${esc(entry.result)}${entry.source ? ` <a class="link" href="${esc(entry.source)}">Source</a>` : ''}</p>
    </li>`).join('')}</ul></section>`;
}

function renderSectionBody(sec) {
  return `${(sec.paragraphs || []).map(txt => `<p>${esc(txt)}</p>`).join('')}
        ${sec.callout ? `<div class="callout">${esc(sec.callout)}</div>` : ''}
        ${sec.table ? `<div style="overflow-x:auto"><table class="workflow-table"><thead><tr>${sec.table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${sec.table.rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
        ${sec.ordered?.length ? `<ol>${sec.ordered.map(item => `<li>${esc(item)}</li>`).join('')}</ol>` : ''}
        ${sec.list?.length ? `<ul>${sec.list.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
        ${sec.tree ? `<div class="code-row"><pre><code>${esc(sec.tree)}</code></pre></div>` : ''}
        ${sec.images?.length ? sec.images.map(im => `<figure class="plugin-screenshot"><a href="${esc(im.src)}" target="_blank" rel="noopener"><img src="${esc(im.src)}" alt="${esc(im.alt)}" width="${im.width}" height="${im.height}" loading="lazy"></a>${im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''}</figure>`).join('') : ''}
        ${sec.subsections?.length ? sec.subsections.map(sub => `<h3${sub.id ? ` id="${esc(sub.id)}"` : ''}>${esc(sub.heading)}</h3>${renderSectionBody(sub)}`).join('') : ''}
        ${sec.links?.length ? `<p>${sec.links.map(l => `<a class="link" href="${esc(l.url)}"${/^https?:\/\//.test(l.url) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(l.label)}</a>`).join(' · ')}</p>` : ''}`;
}

export function tocHTML(record) {
  const items = record?.toc;
  if (!items?.length) return '';
  return `<nav class="det-toc" aria-label="On this page"><h2>On this page</h2><ol>${items.map(i => `<li><a href="#${esc(i.id)}">${esc(i.label)}</a></li>`).join('')}</ol></nav>`;
}

export function articlesHTML(record) {
  const articles = record?.articles;
  if (!articles?.length) return '';
  return articles.map(sec => `<section class="det-article" id="${esc(sec.id || '')}"><h2>${esc(sec.heading)}</h2>${renderSectionBody(sec)}</section>`).join('');
}

export function workflowHTML(record) {
  const { workflow, knownIssues } = record || {};
  return `${knownIssues?.length ? `<section id="known-issues"><h2>Known issues</h2><ul>${knownIssues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul></section>` : ''}
    ${workflow ? `<section id="workflow"><h2>${esc(workflow.title)}</h2><ol>${workflow.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol><p><strong>Expected result.</strong> ${esc(workflow.result)}</p></section>` : ''}`;
}

export function faqHTML(record) {
  const groups = record?.faq;
  if (!groups?.length) return '';
  return `<section class="faq-section" id="faq">
    <h2>Frequently Asked Questions</h2>
    ${groups.map(group => `<div class="faq-group">
      <div class="faq-group-head"><h3>${esc(group.group)}</h3><span class="faq-cnt">${group.items.length}</span></div>
      <div class="faq-list">${group.items.map(item =>
        `<details class="faq-item"><summary><span>${esc(item.q)}</span><span class="faq-chev" aria-hidden="true"></span></summary><div class="faq-answer"><p>${esc(item.a)}</p></div></details>`
      ).join('')}</div>
    </div>`).join('')}
  </section>`;
}

export function faqSchema(record) {
  const items = record?.faq?.flatMap(group => group.items || []) || [];
  if (!items.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a }
    }))
  };
}

const DEFAULT_WIN_PLUGINS_IMAGE = {
  src: '/images/install/windows-plugins-path.png',
  width: 1919,
  height: 175,
  alt: 'Windows File Explorer address bar showing %APPDATA%\\GIMP\\3.2\\plug-ins\\',
  caption: 'Paste %APPDATA%\\GIMP\\3.2\\plug-ins\\ into the Windows File Explorer address bar and press Enter to open your GIMP 3.2 plug-ins folder.'
};

export function windowsPathImageHTML(img = DEFAULT_WIN_PLUGINS_IMAGE) {
  return `<figure class="install-shot"><img src="${esc(img.src)}" alt="${esc(img.alt)}" width="${img.width}" height="${img.height}" loading="lazy"><figcaption>${esc(img.caption)}</figcaption></figure>`;
}

export function installationHTML(p, install) {
  const screenshot = p.screenshot
    ? `<figure class="plugin-screenshot" id="plugin-screenshot"><img src="/images/plugins/${p.slug}/screenshot.png" alt="${esc(p.screenshot.alt)}" width="${p.screenshot.width}" height="${p.screenshot.height}" loading="lazy">${p.screenshot.caption ? `<figcaption>${esc(p.screenshot.caption)}</figcaption>` : ''}</figure>`
    : '';
  if (p.builtIn) return `${screenshot}<section class="det-install-card" id="how-to-use"><h2>Where to find ${esc(p.name)}</h2><p>${esc(p.note)} No separate installation or download is needed.</p></section>`;
  const winOptions = installOptionsFor(p, 'windows');
  const usesGimp32Plugins = winOptions.some(row => /\\GIMP\\3\.2\\plug-ins\\/i.test(row.path));
  const winImage = install?.sections?.find(sec => /^Windows\b/i.test(sec.heading))?.image || (usesGimp32Plugins ? DEFAULT_WIN_PLUGINS_IMAGE : null);
  const folders = (p.v.length ? p.os : []).map(os => {
    const key = platforms[os];
    const shotHTML = key === 'windows' && winImage ? windowsPathImageHTML(winImage) : '';
    return `<details data-platform="${key}"><summary>${esc(PATHS[key].label)}</summary>
      ${shotHTML}${installPathsHTML(installOptionsFor(p, key))}
    </details>`;
  }).join('');
  return `${screenshot}<section class="det-install-card" id="installHelper">
    <h2>How to install ${esc(p.name)}</h2>
    ${install ? `<p><strong>${esc(install.package)}</strong>. ${esc(install.requirements)}</p>
      ${install.downloadNote ? `<p>${esc(install.downloadNote)}</p>` : ''}
      ${install.prerequisite ? `<p><a class="link" href="${esc(install.prerequisite.url)}">${esc(install.prerequisite.label)}</a></p>` : ''}
      ${install.steps?.length ? `<ol>${install.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}
      ${install.sections?.length ? install.sections.map(sec => `<h3>${esc(sec.heading)}</h3>${renderSectionBody(sec)}`).join('') : ''}
      ${install.warning ? `<div class="callout">${esc(install.warning)}</div>` : ''}
      ${install.check ? `<p><strong>Check the installation.</strong> ${esc(install.check)}</p>` : ''}` : `<p>${esc(p.note)}</p>`}
    ${p.kind === 'Source' && !install ? '<p>Follow the upstream build steps first. Only use these folders for compiled plug-ins that support manual installation.</p>' : ''}
    ${!p.v.length ? '<p>Check the upstream instructions for your GIMP version and installation folder.</p>' : ''}
    ${p.kind === 'Python' || p.pythonFolder ? '<p>On Unix systems, mark the Python entry file as executable for manual installs.</p>' : ''}
    ${p.kind === 'Script-Fu' && p.type === 'plugin' ? '<p>Keep each .scm file in its matching plug-in folder. On Unix systems, make the .scm file executable.</p>' : ''}
    ${folders}
    <p class="install-note">Check Preferences &rarr; Folders in GIMP for custom paths. <a class="link" href="/install/">Installation guide</a></p>
  </section>`;
}

export function relatedHTML(p, byId, plugins) {
  const related = p.related || plugins.filter(other => other.cat === p.cat && other.id !== p.id).slice(0, 3).map(other => other.id);
  if (!related.length) return '';
  const items = related.map(id => {
    const other = byId(id);
    return `<a href="${pluginHref(other)}"><strong>${esc(other.name)}</strong><span>${esc(other.desc)}</span></a>`;
  });
  return `<section class="related-plugins"><h2>Similar plugins</h2><div>${items.join('')}</div></section>`;
}
