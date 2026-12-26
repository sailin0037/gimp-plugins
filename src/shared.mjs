export const SITE_URL = 'https://gimpplugins.com';
export const INDEXNOW_KEY = 'a68321a3376ef6c679f0bc6ba8a70d53';
export const ISSUE_URL = 'https://github.com/sailin0037/gimp-plugins/issues/new';
export const SUBMIT_ISSUE_URL = `${ISSUE_URL}?template=submit-extension.yml`;

export const TYPES = { plugin: 'Plugin', script: 'Script', brush: 'Brush pack', theme: 'Theme' };
export const KIND_LABEL = { GEGL: 'GEGL', Python: 'Python plug-in', Binary: 'Binary', Source: 'Source', 'Built-in': 'Built-in', 'Script-Fu': 'Script (Script-Fu)', Brushes: 'Brushes', Theme: 'Theme' };

export function kindLabel(p) {
  if (p.kind === 'Script-Fu' && p.type === 'plugin') return 'Script-Fu plug-in';
  if (p.kind === 'GEGL' && p.pythonFolder) return 'Python + GEGL plug-in';
  if (p.geglFilter) return 'Python plug-in + optional GEGL';
  return KIND_LABEL[p.kind] || p.kind;
}

export const PATHS = {
  windows: { label: 'Windows', v3: '%APPDATA%\\GIMP\\3.0\\plug-ins\\<plugin-folder>\\', v2: '%APPDATA%\\GIMP\\2.10\\plug-ins\\', gegl: '%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\', scripts3: '%APPDATA%\\GIMP\\3.0\\scripts\\', scripts2: '%APPDATA%\\GIMP\\2.10\\scripts\\', brushes3: '%APPDATA%\\GIMP\\3.0\\brushes\\', brushes2: '%APPDATA%\\GIMP\\2.10\\brushes\\', theme3: '%APPDATA%\\GIMP\\3.0\\', theme2: '%APPDATA%\\GIMP\\2.10\\' },
  linux: { label: 'Linux', v3: '~/.config/GIMP/3.0/plug-ins/<plugin-folder>/', v2: '~/.config/GIMP/2.10/plug-ins/', gegl: '~/.local/share/gegl-0.4/plug-ins/', scripts3: '~/.config/GIMP/3.0/scripts/', scripts2: '~/.config/GIMP/2.10/scripts/', brushes3: '~/.config/GIMP/3.0/brushes/', brushes2: '~/.config/GIMP/2.10/brushes/', theme3: '~/.config/GIMP/3.0/', theme2: '~/.config/GIMP/2.10/' },
  mac: { label: 'macOS', v3: '~/Library/Application Support/GIMP/3.0/plug-ins/<plugin-folder>/', v2: '~/Library/Application Support/GIMP/2.10/plug-ins/', gegl: '~/Library/Application Support/gegl-0.4/plug-ins/', scripts3: '~/Library/Application Support/GIMP/3.0/scripts/', scripts2: '~/Library/Application Support/GIMP/2.10/scripts/', brushes3: '~/Library/Application Support/GIMP/3.0/brushes/', brushes2: '~/Library/Application Support/GIMP/2.10/brushes/', theme3: '~/Library/Application Support/GIMP/3.0/', theme2: '~/Library/Application Support/GIMP/2.10/' }
};

export const IC = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  heart: '<path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 018-3.1 4.6 4.6 0 018 3.1c0 6.1-8 11-8 11z"/>',
  sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  arrowR: '<path d="M4 12h16M13 5l7 7-7 7"/>',
  external: '<path d="M14 4h6v6M20 4L10 14M20 14v6H4V4h6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V4h12"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  list: '<path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11"/>',
  filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.3 3.9 5.2 3.9 8.5s-1.3 6.2-3.9 8.5c-2.6-2.3-3.9-5.2-3.9-8.5s1.3-6.2 3.9-8.5z"/>',
  code: '<path d="M8 6l-5 6 5 6M16 6l5 6-5 6"/>',
  flag: '<path d="M5 21V4c4-2.5 7 2.5 14 0v11c-7 2.5-10-2.5-14 0"/>',
  share: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="5.5" r="2.5"/><circle cx="17.5" cy="18.5" r="2.5"/><path d="M8.3 10.8l7-4M8.3 13.2l7 4"/>',
  alert: '<path d="M12 3L2.5 20h19L12 3z"/><path d="M12 9.5v4.5M12 17.2v.3"/>',
  box: '<path d="M12 3l9 5v8l-9 5-9-5V8l9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  wand: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 3v4M17 5h4"/>',
  heal: '<circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  layers: '<path d="M12 3L3 8l9 5 9-5-9-5Z"/><path d="M3 13l9 5 9-5"/>',
  aperture: '<circle cx="12" cy="12" r="9"/><path d="M12 3l4.5 7.8M21 12h-9M16.5 19.8L12 12M12 21l-4.5-7.8M3 12h9M7.5 4.2L12 12"/>',
  crop: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="1"/><rect x="10.5" y="10.5" width="3" height="3"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
  export: '<path d="M12 14V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  brush: '<path d="M14 4l6 6-9 9H5v-6l9-9Z"/><path d="M12 6l6 6"/>',
  sliders: '<path d="M6 4v16M12 4v16M18 4v16"/><circle cx="6" cy="14" r="2.2"/><circle cx="12" cy="8" r="2.2"/><circle cx="18" cy="16" r="2.2"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.5-2.5H18a3.5 3.5 0 003.5-3.5C21.5 7 17.2 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="11" cy="7.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/>',
  minus: '<path d="M5 12h14"/>'
};

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const I = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.box}</svg>`;
export const pluginHref = (p) => `/plugins/${encodeURIComponent(p.slug || p.id)}/`;
export const catHref = (id) => `/categories/${encodeURIComponent(id)}/`;
export const hostOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'upstream source'; } };
export const formatDate = (iso) => {
  try {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  } catch {
    return iso;
  }
};

export function supportsGimp3(p) {
  return p.v.some(version => version.startsWith('3.'));
}

export function supportsGimp32(p) {
  return p.v.includes('3.2') || p.v.includes('3.2+') || p.confirmedVersions?.includes('3.2') ||
    (p.builtIn && supportsGimp3(p));
}

export function supportsGimp30(p) {
  return p.v.includes('3.0') || p.confirmedVersions?.includes('3.0') || (p.builtIn && supportsGimp3(p));
}

export const gimpVersionLabel = version => /^3\.x\+?$/.test(version) ? '3+' : version;

export function cardTagsHTML(p, maxTags = 3, longVer = false) {
  const seen = new Set();
  const out = [];
  for (const version of p.v) {
    out.push(`<span class="tag ver">${longVer ? 'GIMP ' : ''}${esc(gimpVersionLabel(version))}</span>`);
  }
  if (!p.v.length) out.push('<span class="tag">Unverified / Check Repo</span>');
  if (p.kind === 'GEGL') {
    seen.add('gegl');
    out.push('<span class="tag gegl">GEGL</span>');
  }
  if (p.legacy) {
    seen.add('legacy');
    out.push('<span class="tag legacy">legacy</span>');
  }
  let added = 0;
  for (const raw of p.tags || []) {
    const key = String(raw).trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(`<span class="tag">${esc(raw)}</span>`);
    if (++added >= maxTags) break;
  }
  return out.join('');
}

export function reportURL(p) {
  const report = new URL(ISSUE_URL);
  report.searchParams.set('title', 'Correction or removal: ' + p.name);
  report.searchParams.set('body', 'Listing: ' + SITE_URL + pluginHref(p) + '\nUpstream: ' + p.url + '\n\nRequested correction or removal:\n');
  return report.href;
}

export function listingCreditHTML(p) {
  return `<div class="listing-credit">
    <span>by <b>${esc(p.author)}</b> &middot; ${esc(p.lic)}</span>
    <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(hostOf(p.url))} ${I('external')}</a>
    <a class="report-link" href="${esc(reportURL(p))}" target="_blank" rel="noopener noreferrer">Report Error / Request Removal</a>
  </div>`;
}

export function downloadAssets(p) {
  return p.releaseAssets || (p.binaryDownloadLabel ? [{ label: p.binaryDownloadLabel, url: p.binaryUrl }] : []);
}

export function downloadButtonsHTML(p) {
  return downloadAssets(p).map(({ label, url }) =>
    `<a class="btn btn-primary" data-event="download/${p.slug}" href="${esc(url)}">${I('download')}${esc(label)}</a>`).join('');
}

export function listingViews({ catName, saved = new Set(), dateLabel = formatDate }) {
  function saveButton(p, row) {
    const on = saved.has(p.id);
    return `<button type="button" class="${row ? 'row-save' : 'heart'}${on ? ' on' : ''}" data-action="save" data-save-id="${p.id}" aria-pressed="${on}" ${row ? '' : `aria-label="Bookmark ${esc(p.name)} locally"`} title="${on ? 'Bookmarked locally — click to remove' : 'Bookmark locally in this browser'}">${row ? `<span class="save-lbl">${on ? 'Saved' : 'Save'}</span><span class="sr-only"> ${esc(p.name)}</span>` : I('heart')}</button>`;
  }
  function listingHTML(p, row) {
    const platforms = p.os.map(os => os === 'Win' ? 'Windows' : os);
    const downloads = downloadAssets(p);
    const status = p.verified ? `GIMP ${p.verified.gimp}` : p.verifiedIssue ? `GIMP ${p.verifiedIssue.gimp}` : p.v.length ? p.v.map(gimpVersionLabel).join(' \u00b7 ') : p.kind === 'GEGL' ? 'GEGL' : '';
    const topics = p.tags.slice(0, status || p.legacy || p.verifiedIssue ? 2 : 3);
    return `<article class="card${row ? ' row-card' : ''}" data-action="open" data-href="${pluginHref(p)}">
      <small class="eyebrow">${esc(catName(p.cat))}</small>
      ${row ? `<div class="row-controls"><time datetime="${p.upd}">${dateLabel(p.upd)}</time>${saveButton(p, true)}</div>` : saveButton(p, false)}
      <h3><a href="${pluginHref(p)}">${esc(p.name)}</a></h3>
      <p class="card-desc">${esc(p.cardDescription || p.desc)}</p>
      <p class="card-credit">By ${esc(p.author)}<span>${esc(p.lic)}${p.v.length || p.legacy ? '' : ' &middot; Compatibility unverified'}</span></p>
      <div class="tags">
        ${status ? `<span class="tag ver">${esc(status)}</span>` : ''}
        ${p.verified ? `<span class="tag ver">Verified by us · ${esc(p.verified.os)}</span>` : ''}
        ${p.verifiedIssue ? '<span class="tag legacy">Compatibility issues</span>' : ''}
        ${p.legacy ? '<span class="tag legacy">Legacy</span>' : ''}
        ${topics.map(tag => `<span class="tag">${esc(tag.replaceAll('-', ' '))}</span>`).join('')}
      </div>
      <div class="card-foot">
        ${esc([...platforms, kindLabel(p)].join(' \u00b7 '))}
        <div class="card-actions">
          ${p.cardActionHref
            ? `<a href="${esc(p.cardActionHref)}">${esc(p.cardActionLabel || 'View Details')}</a>`
            : downloads.length === 1
              ? `<a data-event="download/${p.slug}" href="${esc(downloads[0].url)}" aria-label="${esc(downloads[0].label)} for ${esc(p.name)}">${esc(p.cardActionLabel || (p.kind === 'Source' ? 'Download source' : 'Download'))}</a>`
              : downloads.length > 1
                ? `<a href="${pluginHref(p)}#downloads">${esc(p.cardActionLabel || 'Downloads')}</a>`
                : p.cardActionLabel
                  ? `<a href="${pluginHref(p)}">${esc(p.cardActionLabel)}</a>`
                  : ''}
          <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">View project${row ? '' : ' <span aria-hidden="true">&nearr;</span>'}</a>
          <a class="report-link" href="${esc(reportURL(p))}" title="Report Error / Request Removal" aria-label="Report issue or request removal of ${esc(p.name)}" target="_blank" rel="noopener noreferrer">Report issue</a>
        </div>
      </div>
    </article>`;
  }
  const cardHTML = p => listingHTML(p, false);
  const rowHTML = p => listingHTML(p, true);
  return { cardHTML, rowHTML };
}

export const platforms = { Win: 'windows', Linux: 'linux', macOS: 'mac' };

export function installOptionsFor(p, osKey) {
  if (p.builtIn || !p.os.some(os => platforms[os] === osKey)) return [];
  const set = PATHS[osKey];
  const windows = osKey === 'windows';
  const separator = windows ? '\\' : '/';
  const rows = [];
  const refPaths = {
    windows: { '3.2': '%APPDATA%\\GIMP\\3.2\\plug-ins\\', '3.0': '%APPDATA%\\GIMP\\3.0\\plug-ins\\' },
    linux: { '3.2': '~/.config/GIMP/3.2/plug-ins/', '3.0': '~/.config/GIMP/3.0/plug-ins/' },
    mac: { '3.2': '~/Library/Application Support/GIMP/3.2/plug-ins/', '3.0': '~/Library/Application Support/GIMP/3.0/plug-ins/' }
  };
  const isRegularPlugin = p.kind !== 'Theme' && p.kind !== 'Brushes' && !(p.kind === 'Script-Fu' && p.type !== 'plugin');
  const addRefPluginPaths = () => {
    const ref = refPaths[osKey];
    if (!ref || !isRegularPlugin || !supportsGimp3(p)) return;
    const versionsToAdd = ['3.2'];
    if (p.v.includes('3.x') || p.v.includes('3.0') || p.confirmedVersions?.includes('3.0')) versionsToAdd.push('3.0');
    for (const ver of versionsToAdd) {
      if (!rows.some(r => r.path.includes(ref[ver]))) {
        rows.push({ label: `GIMP ${ver} plug-ins folder (reference only)`, path: ref[ver] });
      }
    }
  };
  if (p.kind === 'GEGL' || p.geglFilter) {
    rows.push({ label: p.geglFilter ? 'GEGL operation (optional)' : 'GEGL operation', path: p.geglPaths?.[osKey] || set.gegl });
    if (osKey === 'windows' && !p.geglPaths?.windows) {
      rows.push({ label: 'Expanded AppData path (GEGL)', path: 'C:\\Users\\%USERNAME%\\AppData\\Local\\gegl-0.4\\plug-ins\\' });
    }
    if (osKey === 'linux') {
      rows.push({ label: 'GEGL operation (Flatpak with isolated data)', path: '~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/' });
    }
    if (!p.pythonFolder) {
      addRefPluginPaths();
      return rows;
    }
  }

  const versions = [];
  if (p.v.includes('3.x')) versions.push('3.2', '3.0');
  else {
    if (p.v.includes('3.2') || p.v.includes('3.2+')) versions.push('3.2');
    if (p.v.includes('3.0')) versions.push('3.0');
  }
  if (p.v.includes('2.10')) versions.push('2.10');
  if (p.v.includes('2.8')) versions.push('2.8');
  const classic = { windows: '%USERPROFILE%\\.gimp-2.8\\', linux: '~/.gimp-2.8/', mac: '~/Library/Application Support/GIMP/2.8/' };
  for (const version of versions) {
    const profile = version === '2.8' ? classic[osKey] : set.theme3.replace('3.0', version);
    const label = 'GIMP ' + version;
    if (p.kind === 'Theme') {
      rows.push({ label: label + ' profile', path: profile });
    } else if (p.kind === 'Script-Fu' && p.type !== 'plugin') {
      rows.push({ label: label + ' scripts (.scm)', path: profile + 'scripts' + separator });
    } else if (p.kind === 'Brushes') {
      rows.push({ label: label + ' brushes', path: profile + 'brushes' + separator });
    } else {
      const subfolder = p.pythonFolder ? p.pythonFolder + separator : '';
      const winPath = profile + 'plug-ins' + separator + subfolder;
      rows.push({ label: label + (p.pythonFolder ? ' Python plug-in' : ' plug-ins'), path: winPath });
      if (windows && winPath.startsWith('%APPDATA%\\')) {
        rows.push({ label: `Expanded AppData path (${version})`, path: winPath.replace('%APPDATA%\\', 'C:\\Users\\%USERNAME%\\AppData\\Roaming\\') });
      }
    }
  }
  addRefPluginPaths();
  return rows;
}

export function guidePathsFor(osKey) {
  const set = PATHS[osKey] || PATHS.windows;
  const plugins3 = set.v3.split('<plugin-folder>')[0];
  return [
    { label: 'GIMP 3.2 plug-ins', path: plugins3.replace('3.0', '3.2') },
    { label: 'GIMP 3.0 plug-ins', path: plugins3 },
    { label: 'GIMP 2.10 plug-ins', path: set.v2 },
    { label: 'GEGL filters (.dll / .so / .dylib)', path: set.gegl },
    { label: 'Traditional Script-Fu (.scm) for GIMP 3.2', path: set.scripts3.replace('3.0', '3.2') },
    { label: 'Traditional Script-Fu (.scm) for GIMP 3.0', path: set.scripts3 },
    { label: 'Traditional Script-Fu (.scm) for GIMP 2.10', path: set.scripts2 },
    { label: 'Brushes for GIMP 3.2', path: set.brushes3.replace('3.0', '3.2') },
    { label: 'Brushes for GIMP 3.0', path: set.brushes3 },
    { label: 'Brushes for GIMP 2.10', path: set.brushes2 }
  ];
}

export function installPathsHTML(rows) {
  if (!rows.length) return '<p class="install-note">Check upstream for platform availability.</p>';
  return rows.map(({ label, path, note }) => `<div class="path-block">
    <div class="lbl">${esc(label)}</div>
    <div class="code-row"><code>${esc(path)}</code><button type="button" class="copy-btn" data-action="copy" data-copy="${esc(path)}" aria-label="Copy ${esc(label)} path">${I('copy')}</button></div>
    ${note ? `<p class="install-note">${esc(note)}</p>` : ''}
  </div>`).join('');
}
