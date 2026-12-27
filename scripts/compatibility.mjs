import { esc, pluginHref, platforms, PATHS, supportsGimp30, supportsGimp32 } from '../src/shared.mjs';

// Dates record reviews of published requirements, separate from plugin release dates.
const reviews = {
  gmic: { date: '2026-12-21', note: 'The Windows download notes reference GIMP 3.2.8. Check the package for your platform.' },
  resynthesizer: { date: '2026-12-21', note: 'The 3.0.1 source release supports GIMP 3.0 and later. Heal Selection also needs the companion scripts.' },
  'smart-objects': { date: '2026-12-21', note: 'Uses the LinkLayer API introduced in 3.2.' },
  'mesh-warp': { date: '2026-12-21', note: 'Use matching Python and GEGL files. The macOS build is untested.' },
  'puppet-warp': { date: '2026-12-21', note: 'Windows x64 and Linux x86_64. Restart GIMP after first use to register GEGL.' },
  openfill: { date: '2026-12-21', note: 'Beta.9 adds BiRefNet cutouts with ComfyUI 0.39 or later.' },
  batcher: { date: '2026-12-21', note: 'Use Batcher 1.2.2 or later for GIMP 3.2.' },
  'wavelet-decompose': { date: '2026-12-21', note: 'Open Filters → Enhance → Wavelet Decompose.' },
  dds: { date: '2026-12-21', note: 'DDS is built in since 2.10.10. BC7 export arrived in 3.2.' }
};

function status(plugin, version) {
  const { id, v } = plugin;
  if (plugin.builtIn) return version === '2.10' && id === 'dds' ? 'Since 2.10.10' : 'Built in';
  if (version === '2.10') return plugin.status210 || (v.includes(version) ? 'Supported' : 'Unverified');
  if (id === 'bimp' || id === 'export-layers') return 'Use Batcher';
  if (id === 'mesh-warp' && version === '3.0') return 'Limited, experimental';
  if (id === 'batcher') return version === '3.2' ? '1.2.2 or later' : 'Supported';
  if (version === '3.0' && v.includes('3.2+')) return 'Requires 3.2+';
  if (v.includes(version) || plugin.confirmedVersions?.includes(version) || (version === '3.2' && v.includes('3.2+'))) return 'Supported';
  if (v.includes('3.x')) return plugin.status3 || '3+ listed';
  return 'Unverified';
}

function row(plugin) {
  const review = reviews[plugin.id];
  const names = plugin.os.map(os => PATHS[platforms[os]].label);
  const sources = plugin.sources?.length ? plugin.sources : [{ url: plugin.url, label: 'Project' }];
  const replacement = ['bimp', 'export-layers'].includes(plugin.id)
    ? '<a href="/plugins/batcher/">Switch to Batcher</a>' : '';
  const versions = ['2.10', '3.0', '3.2'];
  const supported = versions.filter(version => {
    if (version === '3.2') return supportsGimp32(plugin);
    if (version === '3.0') return supportsGimp30(plugin);
    return plugin.v.includes(version);
  });
  return `<tr data-versions="${supported.join(' ')}" data-platforms="${plugin.os.join(' ')}">
    <th scope="row"><a href="${pluginHref(plugin)}">${esc(plugin.name)}</a>
      <small>${esc(names.join(' · '))}</small></th>
    ${versions.map(version => `<td data-label="GIMP ${version}">${esc(status(plugin, version))}</td>`).join('')}
    <td class="review">${replacement || esc(review?.note || plugin.desc)}
      <small>${sources.map((source, i) => `<a href="${esc(source.url)}" title="${esc(source.label)}">${i ? 'Source ' + (i + 1) : 'Source'}</a>`).join(' · ')}${review ? ` · Reviewed <time datetime="${review.date}">${review.date}</time>` : ''}</small>
    </td></tr>`;
}

export function trackerHTML(plugins) {
  const sorted = [...plugins].sort((a, b) => a.name.localeCompare(b.name, 'en'));
  return `<section id="tracker">
    <p class="page-lead">Compare ${plugins.length} listings. “3+ listed” means the source names the GIMP 3 series. Version filters show entries with release-specific support. “Unverified” means the catalog has no confirmation for that version.</p>
    <p>Review dates refer to published requirements. Check the author’s package for your operating system before installing.</p>
    <div class="tracker-controls" hidden>
      <label>Find a plugin<input type="search" name="plugin" placeholder="Search by name or task"></label>
      <label>GIMP version<select name="version"><option value="">All versions</option><option>3.2</option><option>3.0</option><option>2.10</option></select></label>
      <label>Platform<select name="platform"><option value="">All platforms</option><option value="Win">Windows</option><option>Linux</option><option>macOS</option></select></label>
      <button type="button" class="btn btn-secondary" id="resetTracker">Reset</button>
    </div>
    <p id="trackerCount" role="status"></p>
    <div class="table-scroll"><table class="workflow-table"><thead><tr><th scope="col">Plugin and platforms</th><th scope="col">GIMP 2.10</th><th scope="col">GIMP 3.0</th><th scope="col">GIMP 3.2</th><th scope="col">Notes and sources</th></tr></thead>
      <tbody>${sorted.map(row).join('')}</tbody>
    </table></div>
    <p>Maintaining a plugin? <a class="link" href="/submit/">Submit your project</a> or use Report Error on its listing to share a version correction and upstream source.</p>
  </section>`;
}

export function gimp32HTML(plugins, cardHTML) {
  const items = plugins.filter(supportsGimp32);
  const groups = [
    ['Plugins targeting GIMP 3.2', items.filter(p => !p.builtIn && !p.v.includes('3.x'))],
    ['Upgrading an existing workflow', items.filter(p => !p.builtIn && p.v.includes('3.x'))],
    ['Already included in GIMP', items.filter(p => p.builtIn)]
  ];
  return `<div class="collection-intro docs">
    <p class="lead">GIMP 3.2 keeps the 3.0 plug-in API and adds new functions. That lets existing plugins keep working while new tools can require 3.2. Check the package, dependencies and exact version before moving your workflow.</p>
    <p><a href="https://www.gimp.org/release-notes/gimp-3.2.html">GIMP 3.2 release notes</a> · <a href="/compatibility/">Compare all versions</a> · <a href="/install/">Find your 3.2 plug-ins folder</a></p>
    <h2>What’s new in GIMP plugins</h2>
    <p><a href="/plugins/openfill/">OpenFill beta.9</a> adds background removal with an editable layer mask. <a href="/plugins/smart-objects/">Smart Objects</a> uses linked layers for reusable artwork. For an editable distortion, choose <a href="/plugins/puppet-warp/">Puppet Warp</a> to pin joints or <a href="/plugins/mesh-warp/">Mesh Warp</a> to bend a grid.</p>
    <p>Moving from BIMP or Export Layers? Install <a href="/plugins/batcher/">Batcher 1.2.2 or newer</a> for GIMP 3.2, then <a href="/guides/batch-resize-images/">try a two-file batch</a>. For GIMP 3 ports of older scripts, check <a href="/plugins/akkana/">Akkana’s collection</a> for the individual script’s requirements.</p>
  </div>
  ${groups.map(([title, group]) => `<section class="section"><div class="sec-head"><h2>${title}</h2></div>
    <div class="grid4">${group.map(cardHTML).join('')}</div></section>`).join('')}`;
}
