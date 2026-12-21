import { PATHS, platforms, esc, pluginHref, installOptionsFor, installPathsHTML } from '../src/shared.mjs';

export function compatibilityHTML(p) {
  const v3 = p.v.find(v => v.startsWith('3.'));
  const current = v3 === '3.x' ? 'Documented by upstream' : v3 ? 'GIMP ' + v3 : 'Unverified';
  const classic = p.v.includes('2.10') ? 'Documented by upstream' : 'Unverified';
  const row = (label, value) => `<div class="side-row"><span class="l">${esc(label)}</span><span class="v">${esc(value)}</span></div>`;
  return `<section class="side-card"><h2>Compatibility</h2>
    ${row('GIMP 3.x', p.status3 || current)}
    ${row('GIMP 2.10', p.status210 || classic)}
    ${p.v.includes('2.8') ? row('GIMP 2.8', 'Documented by upstream') : ''}
    ${row('Listed platforms', p.os.map(os => PATHS[platforms[os]].label).join(', '))}
    <a class="side-link" href="/compatibility/">Compare plugin compatibility</a>
    ${!p.v.length ? '<a class="side-link" href="' + esc(p.url) + '">Check upstream requirements</a>' : ''}
  </section>`;
}

export function installationHTML(p) {
  if (p.builtIn) return `<h2>Where to find ${esc(p.name)}</h2><p>${esc(p.note)} No separate installation is needed.</p>`;
  const folders = (p.v.length ? p.os : []).map(os => {
    const key = platforms[os];
    return `<details data-platform="${key}"><summary>${esc(PATHS[key].label)}</summary>
      ${installPathsHTML(installOptionsFor(p, key))}
    </details>`;
  }).join('');
  const screenshot = p.screenshot
    ? `<figure class="plugin-screenshot"><img src="/images/plugins/${p.slug}/screenshot.png" alt="${esc(p.screenshot.alt)}" width="${p.screenshot.width}" height="${p.screenshot.height}" loading="lazy"></figure>`
    : '';
  return `${screenshot}<section class="det-install-card" id="installHelper">
    <h2>How to install ${esc(p.name)}</h2>
    <p>${esc(p.note)}</p>
    ${p.kind === 'Source' ? '<p>Follow the upstream build steps first. Only use these folders for compiled plug-ins that support manual installation.</p>' : ''}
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
