import { SITE_URL, ISSUE_URL, TYPES, KIND_LABEL, PATHS, esc, I, pluginHref, installInfoFor } from './shared.mjs';

(function () {
  'use strict';

  const issueDraftURL = (title, body) => ISSUE_URL + '?' + new URLSearchParams({ title, body });
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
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
  async function fetchCatalogFile(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
    const entries = await response.json();
    if (!Array.isArray(entries)) throw new Error('Invalid catalog data');
    return entries;
  }
  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = Promise.all([
        fetchCatalogFile('/data/categories.json'),
        fetchCatalogFile('/data/plugins.json')
      ]).then(([c, p]) => {
        CATS = c;
        P = p;
        return true;
      }).catch(() => {
        catalogPromise = null;
        toast('Could not load the catalog. Try again in a moment.', true);
        return false;
      });
    }
    return catalogPromise;
  }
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
    const saved = LS.set('gp_saved', Array.from(S.saved));
    syncSavedUI();
    if (saved) toast(on ? 'Bookmarked locally in this browser' : 'Removed from local bookmarks');
    else toast('Bookmark change applies only to this page. Browser storage is unavailable.', true);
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
      return `<img class="shot" src="${esc(p.img)}" alt="${esc(p.name)} ${p.imgIllustration ? 'illustration' : 'screenshot'}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">${cover.replace('aria-hidden="true"', 'aria-hidden="true" style="display:none"')}`;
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
    return `<article class="card" data-action="open" data-href="${pluginHref(p)}"><div class="card-media">${cardMediaHTML(p)}${isNew(p) ? '<span class="badge-new">NEW</span>' : ''}${heartBtn(p)}</div><div class="card-body"><span class="eyebrow">${TYPES[p.type]} · ${esc(catName(p.cat))}</span><h3><a href="${pluginHref(p)}">${esc(p.name)}</a></h3><p class="card-desc">${esc(p.desc)}</p><div class="tags">${cardTagsHTML(p, 3, false)}</div><div class="card-author">by ${esc(p.author)}</div><div class="card-foot"><span class="meta-lic" title="License">${esc(p.lic)}</span><div class="meta-badges">${osHTML}<span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span></div></div></div></article>`;
  }
  function rowHTML(p) {
    const kindCls = p.kind === 'GEGL' ? 'mbadge kind kind-gegl' : 'mbadge kind';
    return `<article class="row-card" data-action="open" data-href="${pluginHref(p)}"><div class="row-icon thumb-icon" aria-hidden="true">${I(catIcon(p.cat))}</div><div class="row-main"><div class="row-title"><h3><a href="${pluginHref(p)}">${esc(p.name)}</a></h3><span class="by">by ${esc(p.author)}</span></div><p class="row-desc">${esc(p.desc)}</p><div class="row-tags"><span class="tag">${TYPES[p.type]}</span><span class="tag">${esc(catName(p.cat))}</span>${cardTagsHTML(p, 2, true)}</div></div><div class="row-side"><div class="row-meta"><span class="${kindCls}">${esc(KIND_LABEL[p.kind] || p.kind)}</span><span class="meta-lic">${esc(p.lic)}</span></div><div class="os-row">${(p.os || []).map((o) => `<span class="mbadge">${esc(o)}</span>`).join('')}</div><span class="upd">${I('clock')}${rel(p.upd)}</span>${heartBtn(p, 'row-heart')}</div></article>`;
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
        ['Traditional Script-Fu (.scm) — GIMP 3.x', set.scripts3],
        ['Traditional Script-Fu (.scm) — GIMP 2.10', set.scripts2],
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
    const box = $('#results'); if (!box) return;
    const d = S.disc, list = discFiltered(), shown = list.slice(0, d.limit);
    const browseLabel = $('.browse-shell').dataset.cat ? 'Browse this category' : 'Browse all extensions';
    const emptyHTML = d.saved && !S.saved.size
      ? `<div class="empty">${I('heart')}<h3>No saved bookmarks yet</h3><p>Click the heart on any extension to bookmark it. Bookmarks are saved locally in this browser — no sign-in required.</p><button type="button" class="btn btn-secondary" data-action="clear-filters">${browseLabel}</button></div>`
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
    d.types = new Set(Object.hasOwn(TYPES, q.get('type')) ? [q.get('type')] : []);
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

  let suggestRequest = 0;
  function closeSuggest() {
    suggestRequest++;
    const s = $('#suggest'); if (s) s.classList.remove('show');
    S.sugIdx = -1;
  }
  async function renderSuggest() {
    const input = $('#navSearch'), box = $('#suggest');
    if (!input || !box) return;
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { closeSuggest(); return; }
    if (document.activeElement !== input) return;
    const request = ++suggestRequest;
    if (!await loadCatalog() || request !== suggestRequest || input.value.trim().toLowerCase() !== q) return;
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
    $('#modalRoot').innerHTML = `<div class="modal-scrim" data-action="modal-scrim"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button type="button" class="icon-btn modal-x" data-action="modal-close" aria-label="Close">${I('x')}</button>${html}</div></div>`;
    const f = $('#modalRoot').querySelector('input,select,textarea,button:not(.modal-x)'); if (f) f.focus();
  }
  function closeModal() { $('#modalRoot').innerHTML = ''; if (lastFocus && lastFocus.focus) { lastFocus.focus({ preventScroll: true }); lastFocus = null; } }
  function reportModal(name) {
    openModal(`<h2 id="modalTitle">Report a listing</h2><p class="m-sub">${esc(name || 'This listing')} — let maintainers know if the upstream URL or compatibility badge is outdated.</p><form id="reportForm"><div class="field"><label for="rReason">Reason</label><select id="rReason"><option>Broken download link</option><option>Wrong compatibility info</option><option>Wrong license or OS tag</option><option>Other</option></select></div><div class="field"><label for="rText">Details <span class="opt">(optional)</span></label><textarea id="rText" maxlength="400" placeholder="What did you see?"></textarea></div><button type="submit" class="btn btn-primary btn-block">Open GitHub Issue</button></form>`);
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
    if (a === 'open') {
      if (!e.target.closest('a') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        location.href = t.dataset.href;
      }
    }
    else if (a === 'save') { e.preventDefault(); e.stopPropagation(); toggleSave(t.dataset.saveId); }
    else if (a === 'copy') { copyText(t.dataset.copy, 'path'); }
    else if (a === 'share') { copyText(t.dataset.shareUrl || location.href, 'link'); }
    else if (a === 'ver' && await loadCatalog()) { S.disc.ver = t.dataset.ver; S.disc.limit = 12; renderResults(); }
    else if (a === 'quick-ver' && await loadCatalog()) { S.disc.ver = S.disc.ver === t.dataset.ver ? 'all' : t.dataset.ver; S.disc.limit = 12; renderResults(); }
    else if (a === 'quick-saved' && await loadCatalog()) { S.disc.saved = !S.disc.saved; S.disc.limit = 12; renderResults(); }
    else if (a === 'view' && await loadCatalog()) { S.disc.view = t.dataset.view; LS.set('gp_view', S.disc.view); renderResults(); }
    else if (a === 'load-more' && await loadCatalog()) { S.disc.limit += 12; renderResults(); }
    else if (a === 'clear-filters') {
      if (!await loadCatalog()) return;
      history.replaceState(null, '', location.pathname);
      hydrateDirectoryFromURL();
    }
    else if (a === 'filters-open') { openFilters(); }
    else if (a === 'filters-close') { closeFilters(); }
    else if (a === 'os') {
      S.os = t.dataset.os;
      if (!$('#installHelper') || await loadCatalog()) updateInstallHelper();
    }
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
    if (ds && await loadCatalog()) { S.disc.q = ds.value; S.disc.limit = 12; renderResults(); }
  }, 140);
  document.addEventListener('input', (e) => {
    if (e.target.id === 'discSearch') discInput();
    if (e.target.id === 'fDesc') { const c = $('#descCount'); if (c) c.textContent = e.target.value.length; }
    const f = e.target.closest('.field'); if (f) f.classList.remove('bad');
  });
  const MAX_IMG_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMG_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const fmtBytes = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  let uploadRequest = 0;
  function clearUploadImg() {
    uploadRequest++;
    S.uploadImg = null;
    const f = $('#fImg'), drop = $('#imgDrop'), empty = $('#imgDropEmpty'), prev = $('#imgDropPrev'), el = $('#imgPrevEl');
    if (f) f.value = '';
    if (drop) drop.classList.remove('has-img', 'drag');
    if (empty) empty.hidden = false;
    if (prev) prev.hidden = true;
    if (el) el.removeAttribute('src');
    const w = $('#wImg'); if (w) w.classList.remove('bad');
    const submit = $('#uploadForm button[type="submit"]'); if (submit) submit.disabled = false;
  }
  function handleUploadFile(file) {
    const w = $('#wImg'), err = $('#imgErr');
    if (!file) return;
    clearUploadImg();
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
    const request = uploadRequest;
    const submit = $('#uploadForm button[type="submit"]');
    submit.disabled = true;
    const showError = () => {
      if (request !== uploadRequest) return;
      err.textContent = 'Could not read that image file. Try another PNG, JPG, or WebP.';
      w.classList.add('bad');
      submit.disabled = false;
    };
    const reader = new FileReader();
    reader.onerror = showError;
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const probe = new Image();
      probe.onload = () => {
        if (request !== uploadRequest) return;
        submit.disabled = false;
        S.uploadImg = { name: file.name, type: file.type, size: file.size, width: probe.naturalWidth, height: probe.naturalHeight, dataUrl };
        if (w) w.classList.remove('bad');
        const drop = $('#imgDrop'), empty = $('#imgDropEmpty'), prev = $('#imgDropPrev'), el = $('#imgPrevEl'), meta = $('#imgPrevMeta');
        if (el) el.src = dataUrl;
        if (meta) meta.textContent = `${file.name} · ${probe.naturalWidth}×${probe.naturalHeight} · ${fmtBytes(file.size)}`;
        if (empty) empty.hidden = true;
        if (prev) prev.hidden = false;
        if (drop) drop.classList.add('has-img');
      };
      probe.onerror = showError;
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
    if (t.dataset.filterOss !== undefined && await loadCatalog()) { S.disc.oss = t.checked; S.disc.limit = 12; renderResults(); }
    else if (t.dataset.filterSaved !== undefined && await loadCatalog()) { S.disc.saved = t.checked; S.disc.limit = 12; renderResults(); }
    else if (t.id === 'sortSel' && await loadCatalog()) { S.disc.sort = t.value; S.disc.limit = 12; renderResults(); }
  });
  document.addEventListener('submit', async (e) => {
    const id = e.target.id;
    if (id === 'heroSearch') { e.preventDefault(); const q = $('#heroQ').value.trim(); location.href = q ? extHref({ q }) : '/extensions/'; }
    else if (id === 'discSearchForm') { e.preventDefault(); if (!await loadCatalog()) return; S.disc.q = $('#discSearch').value; S.disc.limit = 12; renderResults(); }
    else if (id === 'reportForm') {
      e.preventDefault();
      const reason = $('#rReason').value, text = $('#rText').value.trim();
      const page = $('link[rel="canonical"]')?.href || location.href;
      const url = issueDraftURL(`Report: ${reason}`, `Page: ${page}\nReason: ${reason}\n\n${text}`);
      window.open(url, '_blank', 'noopener,noreferrer');
      closeModal();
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
      const catLabel = catRaw === 'other' ? catCustom : $('#fCat').selectedOptions[0]?.textContent;
      const kind = kindRaw === 'other' ? kindCustom : kindRaw;
      const lic = licRaw === 'Other / see project' && licCustom ? licCustom : licRaw;
      let firstBad = null;
      const checks = [['wName', name.length >= 2], ['wType', typeOk], ['wCat', catOk], ['wKind', kindOk], ['wVer', vers.length > 0], ['wLic', !!licRaw],
        ['wUrl', /^https?:\/\//i.test(url) && !$('#fUrl').validity.typeMismatch], ['wDesc', desc.length >= 20], ['wConfirm', confirm]];
      checks.forEach((c) => { $('#' + c[0]).classList.toggle('bad', !c[1]); if (!c[1] && !firstBad) firstBad = c[0]; });
      if (firstBad) {
        const w = $('#' + firstBad);
        const vis = Array.from(w.querySelectorAll('input,select,textarea')).find((x) => !x.hidden);
        if (vis) vis.focus();
        toast('Fix the marked fields', true); return;
      }
      const imgMeta = S.uploadImg ? { name: S.uploadImg.name, size: S.uploadImg.size, width: S.uploadImg.width, height: S.uploadImg.height } : null;
      if (!Array.isArray(S.subs)) S.subs = [];
      S.subs.push({ name, type, cat, kind, lic, url, desc, vers, img: imgMeta, ts: Date.now() });
      const saved = LS.set('gp_subs', S.subs);
      const shotHTML = S.uploadImg ? `<img class="success-shot" src="${S.uploadImg.dataUrl}" alt="${esc(name)} preview"><p style="font-size:12px;color:var(--text-3);margin-bottom:12px">Screenshot ready: <b>${esc(S.uploadImg.name)}</b> — drag &amp; drop this file into the GitHub Issue after it opens.</p>` : '';
      const issueUrl = issueDraftURL(`Add: ${name}`, `Name: ${name}\nType: ${typeLabel} (${kind})\nCategory: ${catLabel}\nVersions: GIMP ${vers.join(', ')}\nLicense: ${lic}\nURL: ${url}\nOfficial source confirmed by submitter.\nScreenshot: ${imgMeta ? `${imgMeta.name} (attach below)` : 'none'}\n\n${desc}`);
      S.uploadImg = null;
      $('#uploadCard').innerHTML = `<div class="success"><h2>${saved ? 'Submission draft saved' : 'Submission draft ready'}</h2><p>${saved ? 'Saved locally in this browser.' : 'Browser storage is unavailable.'} Open the pre-filled GitHub Issue below to submit publicly.</p>${shotHTML}<div class="sum">${esc(name)} · ${esc(typeLabel)} · ${esc(kind)} · GIMP ${vers.join(' / ')} · ${esc(lic)}</div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="${esc(issueUrl)}" target="_blank" rel="noopener noreferrer">Open GitHub Issue ${I('external')}</a><a class="btn btn-secondary" href="/submit/">Submit another</a></div></div>`;
      $('#uploadCard a').focus();
    }
  });
  document.addEventListener('keydown', (e) => {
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
    loadCatalog().then((loaded) => {
      if (!loaded) return;
      if ($('.browse-shell')) hydrateDirectoryFromURL();
      if ($('#installHelper') || $('[data-os-paths]')) updateInstallHelper();
    });
  }
})();
