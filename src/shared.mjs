export const SITE_URL = 'https://gimpplugins.com';
export const INDEXNOW_KEY = 'a68321a3376ef6c679f0bc6ba8a70d53';
export const ISSUE_URL = 'https://github.com/sailin0037/gimp-plugins/issues/new';
export const SUBMIT_ISSUE_URL = `${ISSUE_URL}?template=submit-extension.yml`;

export const TYPES = { plugin: 'Plugin', script: 'Script', brush: 'Brush pack', theme: 'Theme' };
export const KIND_LABEL = { GEGL: 'GEGL', Python: 'Python', Binary: 'Binary', 'Script-Fu': 'Script-Fu', Brushes: 'Brushes', Theme: 'Theme' };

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

export function cardTagsHTML(p, maxTags = 3, longVer = false) {
  const seen = new Set();
  const out = [];
  if (p.v.includes('3.x')) {
    seen.add('3.0'); seen.add('3.x'); seen.add('gimp 3.0'); seen.add('gimp 3.x');
    out.push(`<span class="tag ver">${longVer ? 'GIMP 3.x' : '3.x'}</span>`);
  }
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

export function cardFootHTML(p) {
  const kindCls = p.kind === 'GEGL' ? 'mbadge kind kind-gegl' : 'mbadge kind';
  const osHTML = (p.os || []).map((o) => `<span class="mbadge">${esc(o)}</span>`).join('');
  return `<div class="card-foot"><span class="meta-lic" title="License">${esc(p.lic)}</span><div class="meta-badges">${osHTML}<span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span></div></div>`;
}

export function titleCoverHTML(p, categoryLabel, extraCls = '') {
  const kindLabel = KIND_LABEL[p.kind] || p.kind;
  const verLabel = (p.v || []).map((v) => `GIMP ${v}`).join(' / ');
  const kicker = `${TYPES[p.type] || p.type} · ${categoryLabel}`;
  const meta = [kindLabel, verLabel, p.lic].filter(Boolean).join(' · ');
  return `<div class="thumb-title${extraCls ? ' ' + extraCls : ''}" aria-hidden="true"><span class="tt-kicker">${esc(kicker)}</span><div class="tt-name">${esc(p.name)}</div><span class="tt-meta">${esc(meta)}</span></div>`;
}

export function installInfoFor(p, osKey) {
  const set = PATHS[osKey] || PATHS.windows;
  const isV3 = p.v.includes('3.x');
  if (!isV3 && !p.v.includes('2.10')) return null;
  if (p.kind === 'GEGL') {
    const note = osKey === 'linux'
      ? 'GEGL plugins go into gegl-0.4/plug-ins (for Flatpak: ~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/). Restart GIMP after copying.'
      : `Copy the GEGL library file (${osKey === 'windows' ? '.dll' : '.so / .dylib'}) into your local gegl-0.4/plug-ins folder, then restart GIMP.`;
    return { label: `${set.label} — GEGL plug-ins folder`, path: set.gegl, note };
  }
  if (p.kind === 'Script-Fu') {
    return {
      label: `${set.label} — Scripts folder${isV3 ? ' (GIMP 3.x)' : ' (GIMP 2.10)'}`,
      path: isV3 ? set.scripts3 : set.scripts2,
      note: 'Traditional Script-Fu scripts (.scm) go here. For a standalone Script-Fu plug-in, follow the upstream installation instructions.'
    };
  }
  if (p.type === 'brush' || p.kind === 'Brushes') {
    return {
      label: `${set.label} — Brushes folder${isV3 ? ' (GIMP 3.x)' : ' (GIMP 2.10)'}`,
      path: isV3 ? set.brushes3 : set.brushes2,
      note: 'Copy the .gbr / .gih brush files here, then click Refresh in the Brushes dialog.'
    };
  }
  if (p.type === 'theme' || p.kind === 'Theme') {
    return {
      label: `${set.label} — GIMP config profile${isV3 ? ' (3.x)' : ' (2.10)'}`,
      path: isV3 ? set.theme3 : set.theme2,
      note: 'Back up your existing profile folder first, then follow the upstream README instructions.'
    };
  }
  if (isV3) {
    return {
      label: `${set.label} — GIMP 3.x plug-ins (matching subfolder required)`,
      path: set.v3.split('<plugin-folder>')[0],
      note: `Follow the project's install instructions. For a manual install, use a subfolder named after the plug-in file without its extension${osKey !== 'windows' ? ' and make the file executable.' : '.'}${osKey === 'linux' ? ' Flatpak: ~/.var/app/org.gimp.GIMP/config/GIMP/3.0/plug-ins/' : ''}`
    };
  }
  return {
    label: `${set.label} — GIMP 2.10 plug-ins folder`,
    path: set.v2,
    note: `Copy the plug-in files directly into your 2.10 plug-ins folder${osKey !== 'windows' ? ' and mark the executable with chmod +x' : ''}. Restart GIMP to load it.`
  };
}
