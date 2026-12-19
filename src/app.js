(function () {
  'use strict';

  const SITE_URL = 'https://gimpplugins.com';
  const SUBMIT_ISSUE_URL = 'https://github.com/sailin0037/gimp-plugins/issues/new?template=submit-extension.yml';
  const TYPES = { plugin: 'Plugin', script: 'Script', brush: 'Brush pack', theme: 'Theme' };
  const KIND_LABEL = { GEGL: 'GEGL', Python: 'Python', Binary: 'Binary', 'Script-Fu': 'Script-Fu', Brushes: 'Brushes', Theme: 'Theme' };
  const PATHS = {
    windows: { label: 'Windows', v3: '%APPDATA%\\GIMP\\3.0\\plug-ins\\<plugin-folder>\\', v2: '%APPDATA%\\GIMP\\2.10\\plug-ins\\', gegl: '%LOCALAPPDATA%\\gegl-0.4\\plug-ins\\', scripts3: '%APPDATA%\\GIMP\\3.0\\scripts\\', scripts2: '%APPDATA%\\GIMP\\2.10\\scripts\\', brushes3: '%APPDATA%\\GIMP\\3.0\\brushes\\', brushes2: '%APPDATA%\\GIMP\\2.10\\brushes\\', theme3: '%APPDATA%\\GIMP\\3.0\\', theme2: '%APPDATA%\\GIMP\\2.10\\' },
    linux: { label: 'Linux', v3: '~/.config/GIMP/3.0/plug-ins/<plugin-folder>/', v2: '~/.config/GIMP/2.10/plug-ins/', gegl: '~/.local/share/gegl-0.4/plug-ins/', scripts3: '~/.config/GIMP/3.0/scripts/', scripts2: '~/.config/GIMP/2.10/scripts/', brushes3: '~/.config/GIMP/3.0/brushes/', brushes2: '~/.config/GIMP/2.10/brushes/', theme3: '~/.config/GIMP/3.0/', theme2: '~/.config/GIMP/2.10/' },
    mac: { label: 'macOS', v3: '~/Library/Application Support/GIMP/3.0/plug-ins/<plugin-folder>/', v2: '~/Library/Application Support/GIMP/2.10/plug-ins/', gegl: '~/Library/Application Support/gegl-0.4/plug-ins/', scripts3: '~/Library/Application Support/GIMP/3.0/scripts/', scripts2: '~/Library/Application Support/GIMP/2.10/scripts/', brushes3: '~/Library/Application Support/GIMP/3.0/brushes/', brushes2: '~/Library/Application Support/GIMP/2.10/brushes/', theme3: '~/Library/Application Support/GIMP/3.0/', theme2: '~/Library/Application Support/GIMP/2.10/' }
  };
  const IC = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
    heart: '<path d="M12 20.5s-8-4.9-8-11a4.6 4.6 0 018-3.1 4.6 4.6 0 018 3.1c0 6.1-8 11-8 11z"/>',
    sun: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.5z"/>',
    x: '<path d="M5 5l14 14M19 5L5 19"/>',
    check: '<path d="M4.5 12.5l5 5 10-11"/>',
    arrowR: '<path d="M4 12h16M13 5l7 7-7 7"/>',
    external: '<path d="M14 4h6v6M20 4L10 14M20 14v6H4V4h6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V4h12"/>',
    filter: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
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
    palette: '<path d="M12 3a9 9 0 100 18c1.5 0 2-1 1.5-2-.6-1.2.2-2.5 1.5-2.5H18a3.5 3.5 0 003.5-3.5C21.5 7 17.2 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="11" cy="7.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/>'
  };

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = (n, cls) => `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.box}</svg>`;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const pluginHref = (p) => `/plugins/${encodeURIComponent(p.slug || p.id)}/`;
  const extHref = (params) => { const q = new URLSearchParams(params || {}).toString(); return '/extensions/' + (q ? '?' + q : ''); };
  const rel = (iso) => {
    const d = Math.floor((Date.now() - new Date(`${iso}T00:00:00`).getTime()) / 864e5);
    if (d <= 0) return 'today';
    if (d === 1) return 'yesterday';
    if (d < 30) return `${d} days ago`;
    if (d < 365) { const m = Math.floor(d / 30); return `${m}${m === 1 ? ' month ago' : ' months ago'}`; }
    return new Date(`${iso}T00:00:00`).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };
  const isNew = (p) => (Date.now() - new Date(`${p.upd}T00:00:00`).getTime()) / 864e5 <= 60;
  const detectOS = () => {
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/mac|iphone|ipad/i.test(p)) return 'mac';
    if (/win/i.test(p)) return 'windows';
    return 'linux';
  };

  let CATS = [];
  let P = [];
  let catalogPromise = null;
  const loadCatalog = () => {
    if (catalogPromise) return catalogPromise;
    catalogPromise = Promise.all([
      fetch('/data/categories.json').then((r) => r.json()),
      fetch('/data/plugins.json').then((r) => r.json())
    ]).then(([c, p]) => { CATS = c; P = p; return { CATS, P }; });
    return catalogPromise;
  };
  const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || id;
  const catIcon = (id) => (CATS.find((c) => c.id === id) || {}).icon || 'box';
  const byId = (id) => P.find((p) => p.id === id || p.slug === id);

  const S = {
    theme: document.documentElement.dataset.theme || LS.get('gp_theme', 'dark'),
    saved: new Set(LS.get('gp_saved', [])),
    subs: LS.get('gp_subs', []),
    os: detectOS(),
    sugIdx: -1,
    uploadImg: null,
    disc: { q: '', types: new Set(), cats: new Set(), ver: 'all', oss: false, saved: false, sort: 'featured', view: LS.get('gp_view', 'grid'), limit: 12 }
  };

  function applyTheme() {
    document.documentElement.dataset.theme = S.theme;
    const btn = $('#btnTheme');
    if (btn) btn.innerHTML = I(S.theme === 'dark' ? 'sun' : 'moon');
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = S.theme === 'dark' ? '#1a1a1c' : '#f6f6f7';
  }
  function syncSavedUI() {
    const n = S.saved.size;
    const nb = $('#navSavedCnt'); if (nb) nb.textContent = n ? String(n) : '';
    const mb = $('#mSavedCnt'); if (mb) mb.textContent = n ? `(${n})` : '';
    $$('[data-save-id]').forEach((b) => {
      const on = S.saved.has(b.dataset.saveId);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      b.title = on ? 'Bookmarked locally — click to remove' : 'Bookmark locally in this browser';
      const lbl = b.querySelector('.save-lbl');
      if (lbl) lbl.textContent = on ? 'Saved' : 'Save';
    });
    const sv = $('[data-filter-saved]');
    if (sv && sv.parentElement) {
      const c = sv.parentElement.querySelector('.cnt');
      if (c) c.textContent = n;
    }
  }
  function toast(msg, warn) {
    const box = $('#toasts'); if (!box) return;
    while (box.children.length >= 3) box.firstChild.remove();
    const t = document.createElement('div');
    t.className = `toast${warn ? ' warn' : ''}`;
    t.innerHTML = `${I(warn ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 260); };
    t.addEventListener('click', kill);
    box.appendChild(t);
    setTimeout(kill, 3200);
  }
  async function copyText(text, label) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch {}
    }
    toast(ok ? `Copied ${label || ''}`.trim() : 'Copy failed — select manually', !ok);
  }
  function toggleSave(id) {
    const on = !S.saved.has(id);
    if (on) S.saved.add(id); else S.saved.delete(id);
    LS.set('gp_saved', Array.from(S.saved));
    syncSavedUI();
    toast(on ? 'Bookmarked locally in this browser' : 'Removed from local bookmarks');
    if ($('#results') && S.disc.saved) renderResults();
  }

  function cardTagsHTML(p, maxTags, longVer) {
    const seen = new Set(), out = [];
    if (p.v.includes('3.x')) {
      seen.add('3.0'); seen.add('3.x'); seen.add('gimp 3.0'); seen.add('gimp 3.x');
      out.push(`<span class="tag ver">${longVer ? 'GIMP 3.x' : '3.x'}</span>`);
    }
    if (p.kind === 'GEGL') { seen.add('gegl'); out.push('<span class="tag gegl">GEGL</span>'); }
    if (p.legacy) { seen.add('legacy'); out.push('<span class="tag legacy">legacy</span>'); }
    let added = 0;
    for (const raw of p.tags || []) {
      const k = String(raw).trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(`<span class="tag">${esc(raw)}</span>`);
      if (++added >= maxTags) break;
    }
    return out.join('');
  }
  function titleCoverHTML(p, extraCls = '') {
    const kindLabel = KIND_LABEL[p.kind] || p.kind;
    const verLabel = (p.v || []).map((v) => `GIMP ${v}`).join(' / ');
    const kicker = `${TYPES[p.type] || p.type} · ${catName(p.cat)}`;
    const meta = [kindLabel, verLabel, p.lic].filter(Boolean).join(' · ');
    return `<div class="thumb-title${extraCls ? ' ' + extraCls : ''}" aria-hidden="true"><span class="tt-kicker">${esc(kicker)}</span><div class="tt-name">${esc(p.name)}</div><span class="tt-meta">${esc(meta)}</span></div>`;
  }
  function cardMediaHTML(p) {
    const cover = titleCoverHTML(p);
    if (p.img) {
      return `<img class="shot" src="${esc(p.img)}" alt="${esc(p.name)} screenshot" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">${cover.replace('aria-hidden="true"', 'aria-hidden="true" style="display:none"')}`;
    }
    return cover;
  }
  function heartBtn(p, cls = '') {
    const on = S.saved.has(p.id);
    return `<button type="button" class="heart ${cls}${on ? ' on' : ''}" data-action="save" data-save-id="${p.id}" aria-pressed="${on}" aria-label="Bookmark ${esc(p.name)} locally" title="${on ? 'Bookmarked locally — click to remove' : 'Bookmark locally in this browser'}">${I('heart')}</button>`;
  }
  function cardHTML(p) {
    const kindCls = p.kind === 'GEGL' ? 'mbadge kind kind-gegl' : 'mbadge kind';
    const osHTML = (p.os || []).map((o) => `<span class="mbadge">${esc(o)}</span>`).join('');
    return `<article class="card" data-action="open" data-href="${pluginHref(p)}" tabindex="0" role="link" aria-label="${esc(p.name)}"><div class="card-media">${cardMediaHTML(p)}${isNew(p) ? '<span class="badge-new">NEW</span>' : ''}${heartBtn(p)}</div><div class="card-body"><span class="eyebrow">${TYPES[p.type]} · ${esc(catName(p.cat))}</span><h3>${esc(p.name)}</h3><p class="card-desc">${esc(p.desc)}</p><div class="tags">${cardTagsHTML(p, 3, false)}</div><div class="card-author">by ${esc(p.author)}</div><div class="card-foot"><span class="meta-lic" title="License">${esc(p.lic)}</span><div class="meta-badges">${osHTML}<span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span></div></div></div></article>`;
  }
  function rowHTML(p) {
    const kindCls = p.kind === 'GEGL' ? 'mbadge kind kind-gegl' : 'mbadge kind';
    return `<article class="row-card" data-action="open" data-href="${pluginHref(p)}" tabindex="0" role="link" aria-label="${esc(p.name)}"><div class="row-icon thumb-icon" aria-hidden="true">${I(catIcon(p.cat))}</div><div class="row-main"><div class="row-title"><h3>${esc(p.name)}</h3><span class="by">by ${esc(p.author)}</span></div><p class="row-desc">${esc(p.desc)}</p><div class="row-tags"><span class="tag">${TYPES[p.type]}</span><span class="tag">${esc(catName(p.cat))}</span>${cardTagsHTML(p, 2, true)}</div></div><div class="row-side"><div class="row-meta"><span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span><span class="meta-lic">${esc(p.lic)}</span></div><div class="os-row">${(p.os || []).map((o) => `<span class="mbadge">${esc(o)}</span>`).join('')}</div><span class="upd">${I('clock')}${rel(p.upd)}</span>${heartBtn(p, 'row-heart')}</div></article>`;
  }

  function installInfoFor(p, osKey) {
    const set = PATHS[osKey] || PATHS.windows;
    const isV3 = p.v.includes('3.x');
    if (p.kind === 'GEGL') {
      const note = osKey === 'linux'
        ? 'GEGL plugins go into gegl-0.4/plug-ins (for Flatpak: ~/.var/app/org.gimp.GIMP/data/gegl-0.4/plug-ins/). Restart GIMP after copying.'
        : `Copy the GEGL library file (${osKey === 'windows' ? '.dll' : '.so / .dylib'}) into your local gegl-0.4/plug-ins folder, then restart GIMP.`;
      return { label: `${set.label} — GEGL plug-ins folder`, path: set.gegl, note };
    }
    if (p.type === 'script' || p.kind === 'Script-Fu') {
      return { label: `${set.label} — Scripts folder${isV3 ? ' (GIMP 3.x)' : ' (GIMP 2.10)'}`, path: isV3 ? set.scripts3 : set.scripts2, note: 'Copy the .scm or .py script file here, then run Filters \u2192 Script-Fu \u2192 Refresh Scripts in GIMP.' };
    }
    if (p.type === 'brush' || p.kind === 'Brushes') {
      return { label: `${set.label} — Brushes folder${isV3 ? ' (GIMP 3.x)' : ' (GIMP 2.10)'}`, path: isV3 ? set.brushes3 : set.brushes2, note: 'Copy the .gbr / .gih brush files here, then click Refresh in the Brushes dialog.' };
    }
    if (p.type === 'theme' || p.kind === 'Theme') {
      return { label: `${set.label} — GIMP config profile${isV3 ? ' (3.x)' : ' (2.10)'}`, path: isV3 ? set.theme3 : set.theme2, note: 'Back up your existing profile folder first, then follow the upstream README instructions.' };
    }
    if (isV3) {
      const folder = p.slug || p.id;
      return { label: `${set.label} — GIMP 3.x plug-ins (matching subfolder required)`, path: set.v3.replace('<plugin-folder>', folder), note: `GIMP 3.x requires each plug-in to live inside a subfolder whose name matches its executable (${folder}/)${osKey !== 'windows' ? ' — run chmod +x on the executable.' : '.'}${osKey === 'linux' ? ` Flatpak: ~/.var/app/org.gimp.GIMP/config/GIMP/3.0/plug-ins/${folder}/` : ''}` };
    }
    return { label: `${set.label} — GIMP 2.10 plug-ins folder`, path: set.v2, note: `Copy the plug-in files directly into your 2.10 plug-ins folder${osKey !== 'windows' ? ' and mark the executable with chmod +x' : ''}. Restart GIMP to load it.` };
  }

  function updateInstallHelper() {
    const ih = $('#installHelper');
    if (ih && ih.dataset.pluginId) {
      const p = byId(ih.dataset.pluginId);
      if (p) {
        const info = installInfoFor(p, S.os);
        ih.querySelectorAll('.os-tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.os === S.os); b.setAttribute('aria-selected', b.dataset.os === S.os); });
        const lbl = ih.querySelector('.lbl'); if (lbl) lbl.textContent = info.label;
        const code = ih.querySelector('code'); if (code) code.textContent = info.path;
        const copy = ih.querySelector('[data-copy]'); if (copy) copy.dataset.copy = info.path;
        const note = ih.querySelector('.install-note'); if (note) note.textContent = info.note;
      }
    }
    $$('[data-os-paths]').forEach((el) => {
      const set = PATHS[S.os];
      const rows = [
        ['GIMP 3.x plug-ins (matching subfolder required)', set.v3],
        ['GIMP 2.10 plug-ins', set.v2],
        ['GEGL plug-ins (.dll / .so)', set.gegl],
        ['Scripts (.scm / .py) — GIMP 3.x', set.scripts3],
        ['Scripts (.scm / .py) — GIMP 2.10', set.scripts2],
        ['Brushes (.gbr / .gih) — GIMP 3.x', set.brushes3]
      ];
      el.innerHTML = rows.map((r) => `<div class="path-block"><div class="lbl">${r[0]}</div><div class="code-row"><code>${esc(r[1])}</code><button type="button" class="copy-btn" data-action="copy" data-copy="${esc(r[1])}" aria-label="Copy path">${I('copy')}</button></div></div>`).join('');
    });
    $$('.os-tabs button').forEach((b) => { b.classList.toggle('on', b.dataset.os === S.os); b.setAttribute('aria-selected', b.dataset.os === S.os); });
  }

  function discFiltered() {
    const d = S.disc, q = d.q.trim().toLowerCase();
    const list = P.filter((p) => {
      if (d.types.size && !d.types.has(p.type)) return false;
      if (d.cats.size && !d.cats.has(p.cat)) return false;
      if (d.ver === '3.x' && !p.v.includes('3.x')) return false;
      if (d.ver === '2.10' && !p.v.includes('2.10')) return false;
      if (d.ver === 'GEGL' && p.kind !== 'GEGL') return false;
      if (d.oss && !/GPL|MIT|Apache|CeCILL|BSD|CC/.test(p.lic)) return false;
      if (d.saved && !S.saved.has(p.id)) return false;
      if (q) {
        const hay = `${p.name} ${p.author} ${p.desc} ${p.kind} ${p.lic} ${(p.os || []).join(' ')} ${(p.tags || []).join(' ')} ${catName(p.cat)} ${TYPES[p.type]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (d.sort === 'updated') list.sort((a, b) => (b.upd > a.upd ? 1 : b.upd < a.upd ? -1 : a.featured - b.featured));
    else if (d.sort === 'v3') list.sort((a, b) => (b.v.includes('3.x') ? 1 : 0) - (a.v.includes('3.x') ? 1 : 0) || a.featured - b.featured);
    else if (d.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (q) {
      list.sort((a, b) => {
        const sc = (p) => (p.name.toLowerCase().includes(q) ? 3 : 0) + ((p.tags || []).join(' ').toLowerCase().includes(q) ? 2 : 0) + (p.desc.toLowerCase().includes(q) ? 1 : 0);
        return sc(b) - sc(a) || a.featured - b.featured;
      });
    } else list.sort((a, b) => a.featured - b.featured);
    return list;
  }

  function syncBrowseControls() {
    const d = S.disc;
    $$('.seg [data-ver]').forEach((b) => b.classList.toggle('on', b.dataset.ver === d.ver));
    $$('#quickLinks [data-ver]').forEach((b) => b.classList.toggle('on', b.dataset.ver === d.ver));
    const qs = $('#quickLinks [data-action="quick-saved"]'); if (qs) qs.classList.toggle('on', d.saved);
    const o = $('[data-filter-oss]'); if (o) o.checked = d.oss;
    const sv = $('[data-filter-saved]'); if (sv) sv.checked = d.saved;
    const sel = $('#sortSel'); if (sel) sel.value = d.sort;
    $$('.view-toggle button').forEach((b) => b.classList.toggle('on', b.dataset.view === d.view));
  }

  function renderResults() {
    const box = $('#results'); if (!box || !P.length) return;
    const d = S.disc, list = discFiltered(), shown = list.slice(0, d.limit);
    const emptyHTML = d.saved && !S.saved.size
      ? `<div class="empty">${I('heart')}<h3>No saved bookmarks yet</h3><p>Click the heart on any extension to bookmark it. Bookmarks are saved locally in this browser — no sign-in required.</p><button type="button" class="btn btn-secondary" data-action="clear-filters">Browse all extensions</button></div>`
      : `<div class="empty">${I('search')}<h3>No results${d.q.trim() ? ` for \u201C${esc(d.q.trim())}\u201D` : ''}</h3><p>Try a different search or clear the active filters.</p><button type="button" class="btn btn-secondary" data-action="clear-filters">Clear all filters</button></div>`;
    box.innerHTML = list.length
      ? (d.view === 'grid' ? `<div class="home-cards">${shown.map(cardHTML).join('')}</div>` : `<div class="rows">${shown.map(rowHTML).join('')}</div>`) +
        (list.length > shown.length ? `<div class="load-row"><button type="button" class="btn btn-secondary" data-action="load-more">Load ${Math.min(12, list.length - shown.length)} more</button></div>` : '')
      : emptyHTML;
    const cnt = $('#discCount'); if (cnt) cnt.textContent = `Showing ${shown.length} of ${list.length} extensions`;
    const bf = $('#btnFilters');
    if (bf) {
      const active = (d.types.size ? 1 : 0) + (d.cats.size ? 1 : 0) + (d.ver !== 'all' ? 1 : 0) + (d.oss ? 1 : 0) + (d.saved ? 1 : 0);
      bf.innerHTML = `${I('filter')}Filters${active ? `<span class="f-badge">${active}</span>` : ''}`;
    }
    syncBrowseControls();
  }

  function hydrateDirectoryFromURL() {
    const shell = $('.browse-shell'); if (!shell) return;
    const q = new URLSearchParams(location.search);
    const d = S.disc;
    d.types = new Set(shell.dataset.preset ? [shell.dataset.preset] : (TYPES[q.get('type')] ? [q.get('type')] : []));
    d.cats = new Set(shell.dataset.cat ? [shell.dataset.cat] : (q.get('cat') ? [q.get('cat')] : []));
    const rawVer = q.get('ver') || q.get('kind') || '';
    d.ver = rawVer === '3.0' ? '3.x' : (['3.x', '2.10', 'GEGL'].includes(rawVer) ? rawVer : 'all');
    d.q = q.get('q') || '';
    d.saved = q.get('saved') === '1';
    d.oss = q.get('oss') === '1';
    d.sort = ['featured', 'updated', 'v3', 'az'].includes(q.get('sort')) ? q.get('sort') : 'featured';
    d.limit = 12;
    const ds = $('#discSearch'); if (ds) ds.value = d.q;
    renderResults();
  }

  let navSearchObs = null;
  function syncNavSearchObserver() {
    if (navSearchObs) { navSearchObs.disconnect(); navSearchObs = null; }
    const target = $('#heroSearch') || $('#discSearchForm');
    if (!target) {
      document.body.classList.remove('has-page-search');
      document.body.classList.add('show-nav-search');
      return;
    }
    document.body.classList.add('has-page-search');
    const check = () => {
      const rect = target.getBoundingClientRect();
      document.body.classList.toggle('show-nav-search', !(rect.bottom > 64 && rect.top < window.innerHeight));
    };
    if ('IntersectionObserver' in window) {
      navSearchObs = new IntersectionObserver((entries) => {
        document.body.classList.toggle('show-nav-search', !entries[0].isIntersecting);
      }, { rootMargin: '-64px 0px 0px 0px', threshold: 0 });
      navSearchObs.observe(target);
    }
    check();
  }

  function closeSuggest() { const s = $('#suggest'); if (s) s.classList.remove('show'); S.sugIdx = -1; }
  async function renderSuggest() {
    const input = $('#navSearch'), box = $('#suggest');
    if (!input || !box) return;
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { closeSuggest(); return; }
    await loadCatalog();
    const hits = P.filter((p) => `${p.name} ${(p.tags || []).join(' ')} ${p.author} ${p.kind}`.toLowerCase().includes(q)).slice(0, 5);
    box.innerHTML = hits.length
      ? hits.map((p, i) => `<a class="sug-item${i === S.sugIdx ? ' sel' : ''}" href="${pluginHref(p)}" role="option"><div class="sug-icon" aria-hidden="true">${I(catIcon(p.cat))}</div><div><div class="n">${esc(p.name)}</div><div class="t">${esc(KIND_LABEL[p.kind] || p.kind)} · ${esc(catName(p.cat))}</div></div></a>`).join('') +
        `<a class="sug-all" href="${extHref({ q })}">${I('arrowR')}All results for \u201C${esc(q)}\u201D</a>`
      : `<a class="sug-all" href="${extHref({ q })}">${I('search')}Search for \u201C${esc(q)}\u201D</a>`;
    box.classList.add('show');
  }

  function closeMenu() { const m = $('#mobileMenu'); if (m) m.classList.remove('show'); const b = $('#btnMenu'); if (b) b.setAttribute('aria-expanded', 'false'); }
  function openFilters() { const sb = $('#sidebar'); if (sb) { sb.classList.add('open'); $('#scrim').classList.add('show'); } }
  function closeFilters() { const sb = $('#sidebar'); if (sb) sb.classList.remove('open'); $('#scrim').classList.remove('show'); }

  let lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    $('#modalRoot').innerHTML = `<div class="modal-scrim" data-action="modal-scrim"><div class="modal" role="dialog" aria-modal="true"><button type="button" class="icon-btn modal-x" data-action="modal-close" aria-label="Close">${I('x')}</button>${html}</div></div>`;
    const f = $('#modalRoot').querySelector('input,select,textarea,button:not(.modal-x)'); if (f) f.focus();
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; if (lastFocus && lastFocus.focus) { lastFocus.focus({ preventScroll: true }); lastFocus = null; } }
  function reportModal(name) {
    openModal(`<h2>Report a broken link</h2><p class="m-sub">${esc(name || 'This listing')} — let maintainers know if the upstream URL or compatibility badge is outdated.</p><form id="reportForm"><div class="field"><label for="rReason">Reason</label><select id="rReason"><option>Broken download link</option><option>Wrong compatibility info</option><option>Wrong license or OS tag</option><option>Other</option></select></div><div class="field"><label for="rText">Details <span class="opt">(optional)</span></label><textarea id="rText" maxlength="400" placeholder="What did you see?"></textarea></div><button type="submit" class="btn btn-primary btn-block">Open GitHub Issue</button></form>`);
  }

  // Events
  document.addEventListener('pointermove', (e) => {
    const hero = e.target && e.target.closest ? e.target.closest('.hero') : null;
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (!document.body.classList.contains('has-page-search')) return;
    const target = $('#heroSearch') || $('#discSearchForm'); if (!target) return;
    document.body.classList.toggle('show-nav-search', target.getBoundingClientRect().bottom <= 64);
  }, { passive: true });

  document.addEventListener('click', async (e) => {
    if (!e.target.closest('.nav-search')) closeSuggest();
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const a = t.dataset.action;
    if (a === 'open') { location.href = t.dataset.href; }
    else if (a === 'save') { e.preventDefault(); e.stopPropagation(); toggleSave(t.dataset.saveId); }
    else if (a === 'copy') { copyText(t.dataset.copy, 'path'); }
    else if (a === 'share') { copyText(t.dataset.shareUrl || location.href, 'link'); }
    else if (a === 'ver') { await loadCatalog(); S.disc.ver = t.dataset.ver; S.disc.limit = 12; renderResults(); }
    else if (a === 'quick-ver') { await loadCatalog(); S.disc.ver = S.disc.ver === t.dataset.ver ? 'all' : t.dataset.ver; S.disc.limit = 12; renderResults(); }
    else if (a === 'quick-saved') { await loadCatalog(); S.disc.saved = !S.disc.saved; S.disc.limit = 12; renderResults(); }
    else if (a === 'view') { await loadCatalog(); S.disc.view = t.dataset.view; LS.set('gp_view', S.disc.view); renderResults(); }
    else if (a === 'load-more') { await loadCatalog(); S.disc.limit += 12; renderResults(); }
    else if (a === 'clear-filters') {
      await loadCatalog();
      const d = S.disc; d.q = ''; d.types = new Set(); d.cats = new Set(); d.ver = 'all'; d.oss = false; d.saved = false; d.limit = 12;
      const ds = $('#discSearch'); if (ds) ds.value = '';
      renderResults();
    }
    else if (a === 'filters-open') { openFilters(); }
    else if (a === 'filters-close') { closeFilters(); }
    else if (a === 'os') { await loadCatalog(); S.os = t.dataset.os; updateInstallHelper(); }
    else if (a === 'report-open') { reportModal(t.dataset.name); }
    else if (a === 'modal-close') { closeModal(); }
    else if (a === 'modal-scrim' && e.target === t) { closeModal(); }
  });

  const btnTheme = $('#btnTheme');
  if (btnTheme) btnTheme.addEventListener('click', () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; LS.set('gp_theme', S.theme); applyTheme(); });
  const btnMenu = $('#btnMenu');
  if (btnMenu) btnMenu.addEventListener('click', () => {
    const open = !$('#mobileMenu').classList.contains('show');
    $('#mobileMenu').classList.toggle('show', open);
    btnMenu.setAttribute('aria-expanded', open);
  });
  $$('#mobileMenu a').forEach((a) => a.addEventListener('click', closeMenu));
  const scrim = $('#scrim'); if (scrim) scrim.addEventListener('click', closeFilters);

  const searchForm = $('#searchForm');
  if (searchForm) searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = $$('#suggest .sug-item');
    if (S.sugIdx >= 0 && items[S.sugIdx]) location.href = items[S.sugIdx].getAttribute('href');
    else { const q = $('#navSearch').value.trim(); location.href = q ? extHref({ q }) : '/extensions/'; }
  });
  const mSearchForm = $('#mSearchForm');
  if (mSearchForm) mSearchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#mSearch').value.trim();
    location.href = q ? extHref({ q }) : '/extensions/';
  });
  const navSearch = $('#navSearch');
  if (navSearch) {
    const sugInput = debounce(renderSuggest, 90);
    navSearch.addEventListener('input', () => { S.sugIdx = -1; sugInput(); });
    navSearch.addEventListener('keydown', (e) => {
      const items = $$('#suggest .sug-item');
      if (e.key === 'ArrowDown') { e.preventDefault(); S.sugIdx = Math.min(items.length - 1, S.sugIdx + 1); items.forEach((it, i) => it.classList.toggle('sel', i === S.sugIdx)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); S.sugIdx = Math.max(-1, S.sugIdx - 1); items.forEach((it, i) => it.classList.toggle('sel', i === S.sugIdx)); }
      else if (e.key === 'Escape') { closeSuggest(); e.target.blur(); }
    });
  }

  const discInput = debounce(async () => {
    const ds = $('#discSearch');
    if (ds) { await loadCatalog(); S.disc.q = ds.value; S.disc.limit = 12; renderResults(); }
  }, 140);
  document.addEventListener('input', (e) => {
    if (e.target.id === 'discSearch') discInput();
    if (e.target.id === 'fDesc') { const c = $('#descCount'); if (c) c.textContent = e.target.value.length; }
    const f = e.target.closest('.field'); if (f) f.classList.remove('bad');
  });
  const MAX_IMG_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMG_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const fmtBytes = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  function clearUploadImg() {
    S.uploadImg = null;
    const f = $('#fImg'), drop = $('#imgDrop'), empty = $('#imgDropEmpty'), prev = $('#imgDropPrev'), el = $('#imgPrevEl');
    if (f) f.value = '';
    if (drop) drop.classList.remove('has-img', 'drag');
    if (empty) empty.hidden = false;
    if (prev) prev.hidden = true;
    if (el) el.removeAttribute('src');
    const w = $('#wImg'); if (w) w.classList.remove('bad');
  }
  function handleUploadFile(file) {
    const w = $('#wImg'), err = $('#imgErr');
    if (!file) return;
    if (!ALLOWED_IMG_TYPES.has(file.type)) {
      if (err) err.textContent = 'Unsupported format — please choose a PNG, JPG, or WebP image.';
      if (w) w.classList.add('bad');
      toast('Only PNG, JPG, or WebP images allowed', true);
      return;
    }
    if (file.size > MAX_IMG_BYTES) {
      if (err) err.textContent = `File is ${fmtBytes(file.size)} — max allowed size is 5 MB.`;
      if (w) w.classList.add('bad');
      toast('Image exceeds 5 MB limit', true);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const probe = new Image();
      probe.onload = () => {
        S.uploadImg = { name: file.name, type: file.type, size: file.size, width: probe.naturalWidth, height: probe.naturalHeight, dataUrl };
        if (w) w.classList.remove('bad');
        const drop = $('#imgDrop'), empty = $('#imgDropEmpty'), prev = $('#imgDropPrev'), el = $('#imgPrevEl'), meta = $('#imgPrevMeta');
        if (el) el.src = dataUrl;
        if (meta) meta.textContent = `${file.name} · ${probe.naturalWidth}×${probe.naturalHeight} · ${fmtBytes(file.size)}`;
        if (empty) empty.hidden = true;
        if (prev) prev.hidden = false;
        if (drop) drop.classList.add('has-img');
      };
      probe.onerror = () => {
        if (err) err.textContent = 'Could not read that image file. Try another PNG, JPG, or WebP.';
        if (w) w.classList.add('bad');
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#imgPrevRemove')) { e.preventDefault(); clearUploadImg(); }
  });
  document.addEventListener('dragover', (e) => {
    const drop = e.target.closest && e.target.closest('#imgDrop');
    if (!drop || drop.classList.contains('has-img')) return;
    e.preventDefault();
    drop.classList.add('drag');
  });
  document.addEventListener('dragleave', (e) => {
    const drop = e.target.closest && e.target.closest('#imgDrop');
    if (drop && !drop.contains(e.relatedTarget)) drop.classList.remove('drag');
  });
  document.addEventListener('drop', (e) => {
    const drop = e.target.closest && e.target.closest('#imgDrop');
    if (!drop) return;
    e.preventDefault();
    drop.classList.remove('drag');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleUploadFile(file);
  });

  const CUSTOM_FIELDS = {
    fType: { input: 'fTypeCustom', match: 'other', wrap: 'wType' },
    fCat: { input: 'fCatCustom', match: 'other', wrap: 'wCat' },
    fKind: { input: 'fKindCustom', match: 'other', wrap: 'wKind' },
    fLic: { input: 'fLicCustom', match: 'Other / see project', wrap: 'wLic' }
  };
  document.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.id === 'fImg') { handleUploadFile(t.files && t.files[0]); return; }
    if (CUSTOM_FIELDS[t.id]) {
      const cfg = CUSTOM_FIELDS[t.id], inp = $('#' + cfg.input), wrap = $('#' + cfg.wrap);
      const show = t.value === cfg.match;
      if (inp) { inp.hidden = !show; if (show) inp.focus(); else inp.value = ''; }
      if (wrap) wrap.classList.remove('bad');
      return;
    }
    if (t.dataset.filterOss !== undefined) { await loadCatalog(); S.disc.oss = t.checked; S.disc.limit = 12; renderResults(); }
    else if (t.dataset.filterSaved !== undefined) { await loadCatalog(); S.disc.saved = t.checked; S.disc.limit = 12; renderResults(); }
    else if (t.id === 'sortSel') { await loadCatalog(); S.disc.sort = t.value; S.disc.limit = 12; renderResults(); }
  });
  document.addEventListener('submit', async (e) => {
    const id = e.target.id;
    if (id === 'heroSearch') { e.preventDefault(); const q = $('#heroQ').value.trim(); location.href = q ? extHref({ q }) : '/extensions/'; }
    else if (id === 'discSearchForm') { e.preventDefault(); await loadCatalog(); S.disc.q = $('#discSearch').value; S.disc.limit = 12; renderResults(); }
    else if (id === 'reportForm') {
      e.preventDefault();
      const reason = $('#rReason').value, text = $('#rText').value.trim();
      const url = `${SUBMIT_ISSUE_URL}&title=${encodeURIComponent(`Report: ${reason}`)}&body=${encodeURIComponent(`Page: ${location.href}\nReason: ${reason}\n\n${text}`)}`;
      closeModal(); window.open(url, '_blank', 'noopener,noreferrer'); toast('Opened GitHub report template');
    } else if (id === 'uploadForm') {
      e.preventDefault();
      const name = $('#fName').value.trim(), typeRaw = $('#fType').value, typeCustom = ($('#fTypeCustom') || {}).value?.trim() || '',
        catRaw = $('#fCat').value, catCustom = ($('#fCatCustom') || {}).value?.trim() || '',
        kindRaw = $('#fKind').value, kindCustom = ($('#fKindCustom') || {}).value?.trim() || '',
        licRaw = $('#fLic').value, licCustom = ($('#fLicCustom') || {}).value?.trim() || '',
        url = $('#fUrl').value.trim(), desc = $('#fDesc').value.trim(),
        vers = [$('#v210').checked ? '2.10' : null, $('#v3x').checked ? '3.x' : null].filter(Boolean),
        confirm = $('#fConfirm').checked;
      const typeOk = !!typeRaw && (typeRaw !== 'other' || typeCustom.length >= 2);
      const catOk = !!catRaw && (catRaw !== 'other' || catCustom.length >= 2);
      const kindOk = !!kindRaw && (kindRaw !== 'other' || kindCustom.length >= 2);
      const errType = $('#errType'); if (errType) errType.textContent = typeRaw === 'other' ? 'Enter a custom type (at least 2 characters).' : 'Pick a type.';
      const errCat = $('#errCat'); if (errCat) errCat.textContent = catRaw === 'other' ? 'Enter a custom category (at least 2 characters).' : 'Pick a category.';
      const type = typeRaw === 'other' ? typeCustom : typeRaw;
      const typeLabel = typeRaw === 'other' ? typeCustom : (TYPES[typeRaw] || typeRaw);
      const cat = catRaw === 'other' ? catCustom : catRaw;
      const catLabel = catRaw === 'other' ? catCustom : catName(catRaw);
      const kind = kindRaw === 'other' ? kindCustom : kindRaw;
      const lic = licRaw === 'Other / see project' && licCustom ? licCustom : licRaw;
      let firstBad = null;
      const checks = [['wName', name.length >= 2], ['wType', typeOk], ['wCat', catOk], ['wKind', kindOk], ['wVer', vers.length > 0], ['wLic', !!licRaw],
        ['wUrl', /^https?:\/\/[^\s]+\.[^\s]{2,}/.test(url)], ['wDesc', desc.length >= 20], ['wConfirm', confirm]];
      checks.forEach((c) => { $('#' + c[0]).classList.toggle('bad', !c[1]); if (!c[1] && !firstBad) firstBad = c[0]; });
      if (firstBad) {
        const w = $('#' + firstBad);
        const vis = Array.from(w.querySelectorAll('input,select,textarea')).find((x) => !x.hidden);
        if (vis) vis.focus();
        toast('Fix the marked fields', true); return;
      }
      const imgMeta = S.uploadImg ? { name: S.uploadImg.name, size: S.uploadImg.size, width: S.uploadImg.width, height: S.uploadImg.height } : null;
      S.subs.push({ name, type, cat, kind, lic, url, desc, vers, img: imgMeta, ts: Date.now() });
      LS.set('gp_subs', S.subs);
      const shotHTML = S.uploadImg ? `<img class="success-shot" src="${S.uploadImg.dataUrl}" alt="${esc(name)} preview"><p style="font-size:12px;color:var(--text-3);margin-bottom:12px">Screenshot ready: <b>${esc(S.uploadImg.name)}</b> — drag &amp; drop this file into the GitHub Issue after it opens.</p>` : '';
      const issueUrl = `${SUBMIT_ISSUE_URL}&title=${encodeURIComponent(`Add ${name}`)}&body=${encodeURIComponent(`Name: ${name}\nType: ${typeLabel} (${kind})\nCategory: ${catLabel}\nVersions: GIMP ${vers.join(', ')}\nLicense: ${lic}\nURL: ${url}\nScreenshot: ${imgMeta ? `${imgMeta.name} (attach below)` : 'none'}\n\n${desc}`)}`;
      S.uploadImg = null;
      $('#uploadCard').innerHTML = `<div class="success"><div class="big-ic">${I('check')}</div><h2>Submission draft saved</h2><p>Saved locally in this browser. Open the pre-filled GitHub Issue below to submit publicly.</p>${shotHTML}<div class="sum">${esc(name)} · ${esc(typeLabel)} · ${esc(kind)} · GIMP ${vers.join(' / ')} · ${esc(lic)}</div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="${issueUrl}" target="_blank" rel="noopener noreferrer">Open GitHub Issue ${I('external')}</a><a class="btn btn-secondary" href="/submit/">Submit another</a></div></div>`;
      toast('Draft saved locally');
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && (e.target.classList.contains('card') || e.target.classList.contains('row-card'))) {
      e.preventDefault(); location.href = e.target.dataset.href; return;
    }
    if (e.key === 'Escape') {
      if ($('#modalRoot').firstChild) { closeModal(); return; }
      if ($('#sidebar') && $('#sidebar').classList.contains('open')) { closeFilters(); return; }
      if ($('#mobileMenu') && $('#mobileMenu').classList.contains('show')) { closeMenu(); return; }
      closeSuggest();
    }
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
    if (e.key === '/' && !typing) {
      e.preventDefault();
      const ds = $('#discSearch') || $('#heroQ');
      if (ds && ds.getBoundingClientRect().bottom > 64) { ds.focus(); ds.select(); }
      else {
        const ns = $('#navSearch');
        if (ns && ns.offsetParent !== null) { document.body.classList.add('show-nav-search'); ns.focus(); ns.select(); }
        else if (btnMenu) { btnMenu.click(); setTimeout(() => { const ms = $('#mSearch'); if (ms) ms.focus(); }, 60); }
      }
    }
    if (e.key === 'Tab' && $('#modalRoot').firstChild) {
      const f = Array.from($('#modalRoot').querySelectorAll('button,input,select,textarea,a[href]')).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  // Init
  applyTheme();
  syncSavedUI();
  syncNavSearchObserver();
  if ($('.browse-shell') || $('#installHelper') || $('[data-os-paths]')) {
    loadCatalog().then(() => {
      if ($('.browse-shell')) hydrateDirectoryFromURL();
      if ($('#installHelper') || $('[data-os-paths]')) updateInstallHelper();
    });
  }
})();
