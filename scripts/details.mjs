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

export function workflowHTML(record) {
  const { workflow, knownIssues } = record || {};
  return `${knownIssues?.length ? `<section><h2>Known issues</h2><ul>${knownIssues.map(issue => `<li>${esc(issue)}</li>`).join('')}</ul></section>` : ''}
    ${workflow ? `<section><h2>${esc(workflow.title)}</h2><ol>${workflow.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol><p><strong>Expected result.</strong> ${esc(workflow.result)}</p></section>` : ''}`;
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

export function installationHTML(p, install) {
  if (p.builtIn) return `<h2>Where to find ${esc(p.name)}</h2><p>${esc(p.note)} No separate installation is needed.</p>`;
  const folders = (p.v.length ? p.os : []).map(os => {
    const key = platforms[os];
    return `<details data-platform="${key}"><summary>${esc(PATHS[key].label)}</summary>
      ${installPathsHTML(installOptionsFor(p, key))}
    </details>`;
  }).join('');
  const screenshot = p.screenshot
    ? `<figure class="plugin-screenshot" id="plugin-screenshot"><img src="/images/plugins/${p.slug}/screenshot.png" alt="${esc(p.screenshot.alt)}" width="${p.screenshot.width}" height="${p.screenshot.height}" loading="lazy">${p.screenshot.caption ? `<figcaption>${esc(p.screenshot.caption)}</figcaption>` : ''}</figure>`
    : '';
  return `${screenshot}<section class="det-install-card" id="installHelper">
    <h2>How to install ${esc(p.name)}</h2>
    ${install ? `<p class="install-lead"><strong>${esc(install.package)}</strong>. ${esc(install.requirements)}</p>
      ${install.downloadNote ? `<p class="install-sub">${esc(install.downloadNote)}</p>` : ''}
      ${install.prerequisite ? `<p><a class="link" href="${esc(install.prerequisite.url)}">${esc(install.prerequisite.label)}</a></p>` : ''}
      ${install.steps?.length ? `<ol class="install-steps">${install.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>` : ''}
      ${install.warning ? `<div class="callout install-warn"><b>Important:</b> ${esc(install.warning)}</div>` : ''}
      ${folders ? `<div class="install-folders-wrap"><div class="install-folders-label">Quick folder paths</div>${folders}</div>` : ''}
      ${install.sections?.length ? `<div class="install-sections">${install.sections.map(sec => `<div class="install-sec">
        <h3>${esc(sec.heading)}</h3>
        ${sec.image ? `<figure class="install-shot"><img src="${esc(sec.image.src)}" alt="${esc(sec.image.alt)}" width="${sec.image.width}" height="${sec.image.height}" loading="lazy"><figcaption>${esc(sec.image.caption)}</figcaption></figure>` : ''}
        ${(sec.paragraphs || []).map(txt => `<p>${esc(txt)}</p>`).join('')}
        ${sec.tree ? `<div class="code-row"><pre><code>${esc(sec.tree)}</code></pre></div>` : ''}
        ${sec.list?.length ? `<ul>${sec.list.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
      </div>`).join('')}</div>` : ''}
      ${install.check ? `<p class="install-check"><strong>Check the installation.</strong> ${esc(install.check)}</p>` : ''}` : `<p>${esc(p.note)}</p>`}
    ${p.kind === 'Source' && !install ? '<p>Follow the upstream build steps first. Only use these folders for compiled plug-ins that support manual installation.</p>' : ''}
    ${!p.v.length ? '<p>Check the upstream instructions for your GIMP version and installation folder.</p>' : ''}
    ${p.kind === 'Python' || p.pythonFolder ? '<p class="install-unix-note">On Unix systems, mark the Python entry file as executable for manual installs.</p>' : ''}
    ${p.kind === 'Script-Fu' && p.type === 'plugin' ? '<p class="install-unix-note">Keep each .scm file in its matching plug-in folder. On Unix systems, make the .scm file executable.</p>' : ''}
    ${!install ? folders : ''}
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
