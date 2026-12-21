import { PATHS, platforms, esc, pluginHref, installOptionsFor, installPathsHTML } from '../src/shared.mjs';

export function installationHTML(p) {
  if (p.builtIn) return `<h2>Where to find ${esc(p.name)}</h2><p>${esc(p.note)} No separate installation is needed.</p>`;
  const folders = p.os.map(os => {
    const key = platforms[os];
    return `<details data-platform="${key}"><summary>${esc(PATHS[key].label)}</summary>
      ${installPathsHTML(installOptionsFor(p, key))}
    </details>`;
  }).join('');
  return `<section class="det-install-card" id="installHelper">
    <h2>How to install ${esc(p.name)}</h2>
    <p>${esc(p.note)}</p>
    ${p.kind === 'Source' ? '<p>Follow the upstream build steps first. Only use these folders for compiled plug-ins that support manual installation.</p>' : ''}
    ${!p.v.length ? '<p>Compatibility is unverified. These are reference paths only. Confirm the version with the author before installing.</p>' : ''}
    ${p.kind === 'Python' || p.pythonFolder ? '<p>On Unix systems, mark the Python entry file as executable for manual installs.</p>' : ''}
    ${folders}
    <p class="install-note">Check Preferences &rarr; Folders in GIMP for custom paths. <a class="link" href="/install/">Installation guide</a></p>
  </section>`;
}

export function relatedHTML(p, byId, plugins, guides) {
  const candidates = [...new Set([...(p.related || []).map(byId), ...plugins])].filter(other => other.id !== p.id);
  const siblings = candidates.filter(other => other.cat === p.cat);
  const alternatives = candidates.filter(other => other.cat !== p.cat && ((p.related || []).includes(other.id) || other.kind === p.kind));
  const related = [...siblings, ...alternatives, ...candidates.filter(other => !siblings.includes(other) && !alternatives.includes(other))].slice(0, 3);
  const items = related.map(other => {
    return `<a href="${pluginHref(other)}"><strong>${esc(other.name)}</strong><span>${esc(other.desc)}</span></a>`;
  });
  const guideLinks = guides.map(([href, title]) => `<a href="${href}"><strong>${esc(title)}</strong></a>`);
  return `<section class="related-plugins"><h2>Related</h2><div>${[...items, ...guideLinks].join('')}</div></section>`;
}
