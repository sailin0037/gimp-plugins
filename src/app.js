import { supportsGimp3, supportsGimp30, supportsGimp32, listingViews, ISSUE_URL, TYPES, kindLabel, esc, I, pluginHref } from './shared.mjs';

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
  const detectOS = () => {
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    if (/mac|iphone|ipad/i.test(p)) return 'mac';
    if (/win/i.test(p)) return 'windows';
    return 'linux';
  };

  let CATS = [];
  let P = [];
  let catalogPromise = null;
  async function fetchCatalog() {
    const { default: { categories, plugins } } = await import('./catalog.js');
    if (!Array.isArray(categories) || !Array.isArray(plugins)) throw new Error('Invalid catalog data');
    CATS = categories;
    P = plugins;
    return true;
  }
  function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetchCatalog().catch(() => {
        catalogPromise = null;
        toast('Could not load the catalog. Try again in a moment.', true);
        return false;
      });
    }
    return catalogPromise;
  }
  const catName = (id) => (CATS.find((c) => c.id === id) || {}).name || id;
  const catIcon = (id) => (CATS.find((c) => c.id === id) || {}).icon || 'box';

  const S = {
    theme: document.documentElement.dataset.theme || LS.get('gp_theme', 'dark'),
    saved: new Set(LS.get('gp_saved', [])),
    os: detectOS(),
    sugIdx: -1,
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

  const { cardHTML, rowHTML } = listingViews({ catName, saved: S.saved, dateLabel: rel });

  function normalizeSearch(value) {
    return value.toLowerCase().replace(/['\u2019]/g, '').replace(/[-_]/g, ' ').trim();
  }

  function searchScore(p, query, category) {
    const q = normalizeSearch(query);
    const name = normalizeSearch(p.name);
    const tags = normalizeSearch(p.tags.join(' '));
    const fields = normalizeSearch([name, tags, category, p.author, kindLabel(p), p.kind, p.lic, TYPES[p.type],
      p.os.join(' '), p.os.includes('Win') ? 'Windows' : '', p.verified?.gimp, p.desc, p.about, ...p.feat].join(' '));
    const words = q.split(/\s+/).filter(word => !['gimp', 'plugin', 'plugins', 'for', 'in', 'to', 'how', 'a', 'an'].includes(word));
    for (const word of words) {
      if (['3', '3+', '3.x', '3.0', '3.2', '2.10', '2.8'].includes(word)) {
        if (!matchesVersion(p, word === '3' || word === '3+' ? '3.x' : word)) return 0;
      } else if (!fields.includes(word)) return 0;
    }
    if (name.includes(q)) return 10;
    if (tags.includes(q)) return 6;
    return 1 + words.filter(word => name.includes(word) || tags.includes(word)).length;
  }

  function matchesVersion(p, version) {
    if (version === '3.x') return supportsGimp3(p);
    if (version === '3.0') return supportsGimp30(p);
    if (version === '3.2') return supportsGimp32(p);
    return p.v.includes(version);
  }

  function discFiltered() {
    const d = S.disc, q = d.q.trim().toLowerCase();
    const list = P.filter((p) => {
      if (d.types.size && !d.types.has(p.type)) return false;
      if (d.cats.size && !d.cats.has(p.cat)) return false;
      if (!['all', 'GEGL'].includes(d.ver) && !matchesVersion(p, d.ver)) return false;
      if (d.ver === 'GEGL' && p.kind !== 'GEGL') return false;
      if (d.oss && !/GPL|MIT|Apache|CeCILL|BSD|CC/.test(p.lic)) return false;
      if (d.saved && !S.saved.has(p.id)) return false;
      if (q && !searchScore(p, q, catName(p.cat))) return false;
      return true;
    });
    if (d.sort === 'updated') list.sort((a, b) => (b.upd > a.upd ? 1 : b.upd < a.upd ? -1 : a.featured - b.featured));
    else if (d.sort === 'v3') list.sort((a, b) => (supportsGimp3(b) ? 1 : 0) - (supportsGimp3(a) ? 1 : 0) || a.featured - b.featured);
    else if (d.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (q) {
      list.sort((a, b) => {
        const sc = p => searchScore(p, q, catName(p.cat));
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

  async function hydrateDirectoryFromURL() {
    const shell = $('.browse-shell'); if (!shell) return;
    const q = new URLSearchParams(location.search);
    const d = S.disc;
    d.types = new Set(Object.hasOwn(TYPES, q.get('type')) ? [q.get('type')] : []);
    d.cats = new Set(shell.dataset.cat ? [shell.dataset.cat] : (q.get('cat') ? [q.get('cat')] : []));
    const rawVer = q.get('ver') || q.get('kind') || '';
    d.ver = ['3.x', '3.0', '3.2', '2.10', 'GEGL'].includes(rawVer) ? rawVer : 'all';
    d.q = q.get('q') || '';
    d.saved = q.get('saved') === '1';
    d.oss = q.get('oss') === '1';
    d.sort = ['featured', 'updated', 'v3', 'az'].includes(q.get('sort')) ? q.get('sort') : 'featured';
    d.limit = q.size ? 12 : Number(shell.dataset.limit);
    const ds = $('#discSearch'); if (ds) ds.value = d.q;
    // The initial unfiltered grid is already rendered by the build.
    if (!q.size && d.view === 'grid' && !catalogPromise) return;
    if (await loadCatalog()) renderResults();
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
    else {
      window.addEventListener('scroll', check, { passive: true });
      window.addEventListener('resize', check);
      check();
    }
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
    const hits = P.map(p => ({ p, score: searchScore(p, q, catName(p.cat)) }))
      .filter(hit => hit.score)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5).map(hit => hit.p);
    box.innerHTML = hits.length
      ? hits.map((p, i) => `<a class="sug-item${i === S.sugIdx ? ' sel' : ''}" href="${pluginHref(p)}" role="option"><div class="sug-icon" aria-hidden="true">${I(catIcon(p.cat))}</div><div><div class="n">${esc(p.name)}</div><div class="t">${esc(kindLabel(p))} · ${esc(catName(p.cat))}</div></div></a>`).join('') +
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
    openModal(`<h2 id="modalTitle">Report Error / Request Removal</h2><p class="m-sub">${esc(name || 'This listing')} — request a correction or removal.</p><form id="reportForm"><div class="field"><label for="rReason">Reason</label><select id="rReason"><option>Broken download link</option><option>Wrong compatibility info</option><option>Wrong license or OS tag</option><option>Request removal</option><option>Other</option></select></div><div class="field"><label for="rText">Details <span class="opt">(optional)</span></label><textarea id="rText" maxlength="400" placeholder="What did you see?"></textarea></div><button type="submit" class="btn btn-primary btn-block">Open GitHub Issue</button></form>`);
  }

  // Events
  document.addEventListener('pointermove', (e) => {
    const hero = e.target && e.target.closest ? e.target.closest('.hero') : null;
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  document.addEventListener('click', async (e) => {
    // Count clicks by path in Cloudflare without delaying the original link.
    const eventPath = e.target.closest('a[data-event]')?.dataset.event;
    if (eventPath && e.isTrusted && !e.defaultPrevented && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1') {
      fetch(`/events/${eventPath}.txt`, {
        keepalive: true, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer'
      }).catch(() => {});
    }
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
  if ($('#uploadForm')) {
    import('./submit.js').then(({ initSubmission }) => initSubmission({ $, LS, toast, issueDraftURL }));
  }

  document.addEventListener('change', async (e) => {
    const t = e.target;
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

  const tracker = $('#tracker');
  if (tracker) {
    const controls = tracker.querySelector('.tracker-controls');
    const search = controls.querySelector('input');
    const version = controls.querySelector('[name="version"]');
    const platform = controls.querySelector('[name="platform"]');
    const rows = Array.from(tracker.querySelectorAll('tbody tr'));
    function filterTracker() {
      const query = normalizeSearch(search.value);
      let count = 0;
      for (const row of rows) {
        row.hidden = !normalizeSearch(row.textContent).includes(query) ||
          (version.value !== '' && !row.dataset.versions.split(' ').includes(version.value)) ||
          (platform.value !== '' && !row.dataset.platforms.split(' ').includes(platform.value));
        if (!row.hidden) count++;
      }
      $('#trackerCount').textContent = count ? `Showing ${count} of ${rows.length} listings` : 'No matches. Try another name or reset filters.';
    }
    controls.hidden = false;
    controls.addEventListener('input', filterTracker);
    $('#resetTracker').addEventListener('click', () => {
      search.value = version.value = platform.value = '';
      filterTracker();
      search.focus();
    });
    filterTracker();
  }

  const homeChecker = $('#homeCompatChecker');
  if (homeChecker) {
    const scope = $('#hcScope');
    const ver = $('#hcVer');
    const os = $('#hcOs');
    const task = $('#hcTask');
    const countEl = $('#hcCount');
    const resetBtn = $('#hcReset');
    const rows = Array.from(homeChecker.querySelectorAll('tbody tr'));
    const applyChecker = () => {
      let shown = 0;
      const needTested = scope.value === 'tested';
      for (const row of rows) {
        const isTested = row.dataset.tested === '1';
        const vers = (row.dataset.versions || '').split(' ').filter(Boolean);
        const platforms = (row.dataset.platforms || '').split(' ').filter(Boolean);
        const cat = row.dataset.cat || '';
        const matchScope = !needTested || isTested;
        const matchVer = !ver.value || vers.includes(ver.value);
        const matchOs = !os.value || platforms.includes(os.value);
        const matchTask = !task.value || task.value.split(',').includes(cat);
        const ok = matchScope && matchVer && matchOs && matchTask;
        row.hidden = !ok;
        if (ok) shown++;
      }
      countEl.textContent = shown
        ? `Showing ${shown} of ${rows.length} listings`
        : 'No matching plugins — try All plugins or reset filters.';
    };
    homeChecker.querySelector('.compat-checker-controls').hidden = false;
    [scope, ver, os, task].forEach(el => el.addEventListener('change', applyChecker));
    resetBtn.addEventListener('click', () => {
      scope.value = 'all';
      ver.value = os.value = task.value = '';
      applyChecker();
    });
    applyChecker();
  }

  const folderFinder = $('#folderFinder');
  if (folderFinder) {
    const matrix = JSON.parse(folderFinder.dataset.matrix || '{}');
    const osSel = $('#ffOs');
    const verSel = $('#ffVer');
    const typeSel = $('#ffType');
    const lbl = $('#ffLabel');
    const pathEl = $('#ffPath');
    const copyBtn = $('#ffCopy');
    const altWrap = $('#ffAltWrap');
    const altEl = $('#ffAlt');
    const altCopy = $('#ffAltCopy');
    const noteEl = $('#ffNote');
    const tipEl = $('#ffTip');
    const updateFinder = () => {
      const osObj = matrix[osSel.value];
      const entry = osObj?.[verSel.value]?.[typeSel.value];
      if (!entry) return;
      lbl.textContent = `${osObj.label} · GIMP ${verSel.value} · ${typeSel.options[typeSel.selectedIndex].text}`;
      pathEl.textContent = entry.path;
      copyBtn.dataset.copy = entry.path;
      if (entry.alt) {
        altWrap.hidden = false;
        altEl.textContent = entry.alt;
        altCopy.dataset.copy = entry.alt;
      } else {
        altWrap.hidden = true;
      }
      noteEl.textContent = entry.note || '';
      tipEl.textContent = osObj.tip || '';
    };
    [osSel, verSel, typeSel].forEach(el => el.addEventListener('change', updateFinder));
    updateFinder();
  }

  const ddsCalc = $('#ddsCalc');
  if (ddsCalc) {
    const wEl = $('#dcWidth');
    const hEl = $('#dcHeight');
    const fmtEl = $('#dcFmt');
    const mipEl = $('#dcMip');
    const outEl = $('#dcOut');
    const fmtBytes = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(2)} MiB` : `${(b / 1024).toFixed(1)} KiB`;
    const levelSize = (w, h, fmt) => {
      if (fmt === 'rgb8') return w * h * 3;
      if (fmt === 'rgba8') return w * h * 4;
      const bpb = (fmt === 'bc1' || fmt === 'bc4') ? 8 : 16;
      return Math.max(1, Math.ceil(w / 4)) * Math.max(1, Math.ceil(h / 4)) * bpb;
    };
    const updateDds = () => {
      let w = Math.max(1, Math.min(16384, parseInt(wEl.value, 10) || 1024));
      let h = Math.max(1, Math.min(16384, parseInt(hEl.value, 10) || 1024));
      const fmt = fmtEl.value;
      const base = levelSize(w, h, fmt);
      const rgbaBase = w * h * 4;
      let total = base;
      let levels = 1;
      if (mipEl.checked) {
        let mw = w;
        let mh = h;
        while (mw > 1 || mh > 1) {
          mw = Math.max(1, Math.floor(mw / 2));
          mh = Math.max(1, Math.floor(mh / 2));
          total += levelSize(mw, mh, fmt);
          levels++;
        }
      }
      const savedPct = Math.round((1 - base / rgbaBase) * 1000) / 10;
      $('#dcBase').textContent = fmtBytes(base);
      $('#dcTotal').textContent = fmtBytes(total);
      $('#dcLevels').textContent = String(levels);
      $('#dcRgba').textContent = fmtBytes(rgbaBase);
      $('#dcSavings').textContent = fmt === 'rgba8' ? '0% (baseline)' : `${savedPct}%`;
      outEl.hidden = false;
    };
    [wEl, hEl, fmtEl, mipEl].forEach(el => el.addEventListener('input', updateDds));
    [fmtEl, mipEl].forEach(el => el.addEventListener('change', updateDds));
    updateDds();
  }

  const upscaleCalc = $('#upscaleCalc');
  if (upscaleCalc) {
    const wEl = $('#ucWidth');
    const hEl = $('#ucHeight');
    const fEl = $('#ucFactor');
    const fmtEl = $('#ucFmt');
    const warnEl = $('#ucWarn');
    const fmtStorage = (b) => b >= 1073741824 ? `${(b / 1073741824).toFixed(2)} GiB` : b >= 1048576 ? `${(b / 1048576).toFixed(2)} MiB` : `${(b / 1024).toFixed(1)} KiB`;
    const category = (w, h) => {
      const m = Math.max(w, h);
      if (m >= 7680) return '8K UHD+';
      if (m >= 5120) return '5K+';
      if (m >= 3840) return '4K UHD';
      if (m >= 2560) return '1440p / QHD';
      if (m >= 1920) return '1080p / Full HD';
      if (m >= 1280) return '720p / HD';
      return 'Standard / Web';
    };
    const updateUc = () => {
      const ow = Math.max(1, Math.min(32768, parseInt(wEl.value, 10) || 1920));
      const oh = Math.max(1, Math.min(32768, parseInt(hEl.value, 10) || 1080));
      const factor = Math.max(0.1, Math.min(8, parseFloat(fEl.value) || 1));
      const rw = Math.max(1, Math.round(ow * factor));
      const rh = Math.max(1, Math.round(oh * factor));
      const origPx = ow * oh;
      const outPx = rw * rh;
      const bpp = fmtEl.value === 'rgb8' ? 3 : 4;
      const rawBytes = outPx * bpp;
      const mult = outPx / origPx;
      $('#ucOrig').textContent = `${ow} × ${oh} (${(origPx / 1e6).toFixed(2)} MP)`;
      $('#ucRes').textContent = `${rw} × ${rh}`;
      $('#ucMp').textContent = `${(outPx / 1e6).toFixed(2)} MP (${mult.toFixed(mult >= 10 ? 0 : 2)}× pixels)`;
      $('#ucMem').textContent = fmtStorage(rawBytes);
      $('#ucCat').textContent = category(rw, rh);
      if (outPx >= 100e6) {
        warnEl.hidden = false;
        warnEl.textContent = `Very large output (${(outPx / 1e6).toFixed(1)} MP). Actual AI processing buffers require far more RAM/VRAM than the raw image size shown above.`;
      } else if (outPx >= 33e6) {
        warnEl.hidden = false;
        warnEl.textContent = '8K-class output: processing takes longer on lower-end GPUs and requires extra memory.';
      } else {
        warnEl.hidden = true;
      }
    };
    [wEl, hEl, fEl, fmtEl].forEach(el => el.addEventListener('input', updateUc));
    fmtEl.addEventListener('change', updateUc);
    $$('[data-uc-factor]', upscaleCalc).forEach(btn => {
      btn.addEventListener('click', () => {
        fEl.value = btn.getAttribute('data-uc-factor');
        updateUc();
      });
    });
    updateUc();
  }

  const arrowPreview = $('#arrowPreview');
  if (arrowPreview) {
    const svg = $('#apSvg');
    const stage = $('#apStage');
    const colorEl = $('#apColor');
    const headEl = $('#apHead');
    const tailEl = $('#apTail');
    const pathEl = $('#apPath');
    const bgEl = $('#apBg');
    const widthEl = $('#apWidth');
    const wingEl = $('#apWing');
    const angleEl = $('#apAngle');
    const flipEl = $('#apFlip');
    const copiedEl = $('#apCopied');
    const PRESETS = {
      screenshot: { color: '#e53935', head: 'filled', tail: 'none', path: 'straight', width: 5, wing: 30, angle: 35, flip: false },
      thumb: { color: '#ffeb3b', head: 'filled', tail: 'none', path: 'curved', width: 12, wing: 60, angle: 45, flip: false },
      diagram: { color: '#1565c0', head: 'empty', tail: 'none', path: 'straight', width: 3, wing: 20, angle: 30, flip: false },
      twoway: { color: '#00e5ff', head: 'filled', tail: 'two-way', path: 'straight', width: 4, wing: 40, angle: 35, flip: false }
    };
    const mkHead = (tx, ty, ang, wing, halfRad, style, color, sw) => {
      const x1 = tx - wing * Math.cos(ang - halfRad);
      const y1 = ty - wing * Math.sin(ang - halfRad);
      const x2 = tx - wing * Math.cos(ang + halfRad);
      const y2 = ty - wing * Math.sin(ang + halfRad);
      if (style === 'simple') {
        return `<polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      const fill = style === 'filled' ? color : 'none';
      return `<polygon points="${tx.toFixed(1)},${ty.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="${fill}" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    };
    const renderArrow = () => {
      const color = colorEl.value || '#e53935';
      const head = headEl.value;
      const tail = tailEl.value;
      const curved = pathEl.value === 'curved';
      const bg = bgEl.value;
      const sw = Math.max(1, Math.min(50, parseFloat(widthEl.value) || 5));
      const wing = Math.max(5, Math.min(150, parseFloat(wingEl.value) || 30));
      const tipDeg = Math.max(10, Math.min(120, parseFloat(angleEl.value) || 35));
      const flip = flipEl.checked;
      stage.style.background = bg === 'dark' ? '#0f172a' : bg === 'grid'
        ? 'repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 16px 16px'
        : '#f8fafc';
      const halfRad = (tipDeg / 2) * (Math.PI / 180);
      let sx = 90, sy = 90, ex = 510, ey = 90, c1x = 240, c1y = 20, c2x = 360, c2y = 160;
      if (flip) { [sx, ex] = [ex, sx]; [c1x, c2x] = [c2x, c1x]; [c1y, c2y] = [c2y, c1y]; }
      const endAng = curved ? Math.atan2(ey - c2y, ex - c2x) : Math.atan2(ey - sy, ex - sx);
      const startAng = curved ? Math.atan2(sy - c1y, sx - c1x) : Math.atan2(sy - ey, sx - ex);
      const baseLen = head === 'simple' ? 0 : wing * Math.cos(halfRad);
      const lsx = tail === 'two-way' ? sx - baseLen * Math.cos(startAng) : sx;
      const lsy = tail === 'two-way' ? sy - baseLen * Math.sin(startAng) : sy;
      const lex = ex - baseLen * Math.cos(endAng);
      const ley = ey - baseLen * Math.sin(endAng);
      const d = curved ? `M ${lsx.toFixed(1)} ${lsy.toFixed(1)} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${lex.toFixed(1)} ${ley.toFixed(1)}` : `M ${lsx.toFixed(1)} ${lsy.toFixed(1)} L ${lex.toFixed(1)} ${ley.toFixed(1)}`;
      let tailSvg = '';
      if (tail === 'two-way') {
        tailSvg = mkHead(sx, sy, startAng, wing, halfRad, head, color, sw);
      } else if (tail === 'bar') {
        const perp = startAng + Math.PI / 2;
        const bl = Math.max(10, wing * 0.45);
        tailSvg = `<line x1="${(sx + bl * Math.cos(perp)).toFixed(1)}" y1="${(sy + bl * Math.sin(perp)).toFixed(1)}" x2="${(sx - bl * Math.cos(perp)).toFixed(1)}" y2="${(sy - bl * Math.sin(perp)).toFixed(1)}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>`;
      }
      svg.innerHTML = `<path d="${d}" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"/>${tailSvg}${mkHead(ex, ey, endAng, wing, halfRad, head, color, sw)}`;
    };
    const applyPreset = (key) => {
      const p = PRESETS[key];
      if (!p) return;
      colorEl.value = p.color; headEl.value = p.head; tailEl.value = p.tail; pathEl.value = p.path;
      widthEl.value = p.width; wingEl.value = p.wing; angleEl.value = p.angle; flipEl.checked = p.flip;
      if (key === 'twoway') bgEl.value = 'dark';
      renderArrow();
    };
    [colorEl, headEl, tailEl, pathEl, bgEl, widthEl, wingEl, angleEl, flipEl].forEach(el => {
      el.addEventListener('input', renderArrow);
      el.addEventListener('change', renderArrow);
    });
    $$('[data-ap-preset]', arrowPreview).forEach(btn => btn.addEventListener('click', () => applyPreset(btn.getAttribute('data-ap-preset'))));
    $('#apReset').addEventListener('click', () => { bgEl.value = 'light'; applyPreset('screenshot'); });
    $('#apCopy').addEventListener('click', () => {
      const txt = `Stroke Arrows v0.8 settings: Color=${colorEl.value}, Arrowhead=${headEl.value}, Wing=${wingEl.value}px, TipAngle=${angleEl.value}°, Stroke=${widthEl.value}px, Tail=${tailEl.value}, Flip=${flipEl.checked}`;
      navigator.clipboard?.writeText(txt).then(() => { copiedEl.textContent = 'Copied!'; setTimeout(() => { copiedEl.textContent = ''; }, 2000); });
    });
    renderArrow();
  }

  const layerSim = $('#layerSim');
  if (layerSim) {
    const listEl = $('#lsList');
    const logEl = $('#lsLog');
    const undoBtn = $('#lsUndo');
    const makeInitial = () => [
      { id: 'l1', name: 'Headline Text', kind: 'layer', badge: 'Text · Normal', visible: true, selected: true, color: '#4d8dff' },
      { id: 'l2', name: 'Badge Glow', kind: 'layer', badge: 'Normal · 80%', visible: true, selected: false, color: '#e6b451' },
      {
        id: 'g1', name: 'Icons Group', kind: 'group', badge: 'Group · Mask · Screen', visible: true, selected: false, open: true, color: '#4cc38a',
        children: [
          { id: 'l3', name: 'Arrow Icon', kind: 'layer', badge: 'Normal', visible: true, selected: false, color: '#4cc38a' },
          { id: 'l4', name: 'Checkmark Icon', kind: 'layer', badge: 'Normal', visible: true, selected: false, color: '#4cc38a' }
        ]
      },
      { id: 'l5', name: 'Product Photo', kind: 'layer', badge: 'Normal', visible: true, selected: true, color: '#8f8f97' },
      { id: 'l6', name: 'Sky Tint (hidden)', kind: 'layer', badge: 'Multiply · Hidden', visible: false, selected: false, color: '#d9a13d' },
      { id: 'l7', name: 'Background', kind: 'layer', badge: 'No alpha · Base', visible: true, selected: false, color: '#6b7280' }
    ];
    let nodes = makeInitial();
    let history = [];
    let uid = 100;
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const pushUndo = () => { history.push(clone(nodes)); if (history.length > 20) history.shift(); undoBtn.disabled = false; };
    const escTxt = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const setLog = (msg, tone = '') => {
      logEl.dataset.tone = tone;
      logEl.innerHTML = msg;
    };
    const walk = (arr, parent = null, fn) => {
      arr.forEach((n, idx) => {
        fn(n, arr, idx, parent);
        if (n.kind === 'group' && n.children) walk(n.children, n, fn);
      });
    };
    const findSelected = () => {
      const out = [];
      walk(nodes, null, (n, arr, idx, parent) => {
        if (n.selected) out.push({ node: n, arr, idx, parent });
      });
      return out;
    };
    const findById = (id) => {
      let hit = null;
      walk(nodes, null, (n, arr, idx, parent) => { if (n.id === id) hit = { node: n, arr, idx, parent }; });
      return hit;
    };
    const clearSelection = () => walk(nodes, null, (n) => { n.selected = false; });
    const removeByIds = (arr, idSet) => {
      for (let i = arr.length - 1; i >= 0; i--) {
        if (idSet.has(arr[i].id)) arr.splice(i, 1);
        else if (arr[i].kind === 'group' && arr[i].children) removeByIds(arr[i].children, idSet);
      }
    };
    const renderNodes = (arr, depth = 0, parentHidden = false) => arr.map((n) => {
      const isGrp = n.kind === 'group';
      const dim = !n.visible || parentHidden;
      const eyeLabel = n.visible ? 'Hide' : 'Show';
      const row = `<div class="layer-sim-row${n.selected ? ' is-selected' : ''}${isGrp ? ' is-group' : ''}${dim ? ' is-hidden' : ''}" data-ls-row="${n.id}" style="padding-left:${10 + depth * 22}px" role="option" aria-selected="${n.selected ? 'true' : 'false'}">
        <button type="button" class="layer-sim-eye" data-ls-eye="${n.id}" aria-label="${eyeLabel} ${escTxt(n.name)}" title="${eyeLabel} layer">${n.visible ? '&#128065;' : '&#8856;'}</button>
        <input type="checkbox" data-ls-chk="${n.id}" ${n.selected ? 'checked' : ''} aria-label="Select ${escTxt(n.name)}">
        ${isGrp ? `<button type="button" class="layer-sim-fold" data-ls-fold="${n.id}" aria-label="Toggle group">${n.open !== false ? '&#9662;' : '&#9656;'}</button>` : `<span class="layer-sim-swatch" style="background:${n.color}"></span>`}
        <span class="layer-sim-name">${isGrp ? '&#128193; ' : ''}${escTxt(n.name)}</span>
        <span class="layer-sim-badge">${escTxt(n.badge)}</span>
      </div>`;
      const kids = isGrp && n.open !== false && n.children?.length ? renderNodes(n.children, depth + 1, dim) : '';
      return row + kids;
    }).join('');
    const render = () => { listEl.innerHTML = renderNodes(nodes) || '<p style="padding:12px;margin:0;color:var(--text-3)">No layers left. Click Reset Stack.</p>'; };
    const ts = () => Math.floor(Date.now() / 1000);
    const parentKey = (p) => p ? p.id : 'ROOT';

    const runAction = (action) => {
      const sel = findSelected();
      if (action === 'group') {
        if (!sel.length) return setLog('<strong>Group Selected Layers:</strong> 0 layers selected — <code>group_layers.py</code> exits silently with no error.', 'warn');
        const parents = new Set(sel.map(s => parentKey(s.parent)));
        if (parents.size > 1) return setLog('<strong>Cross-parent selection detected!</strong> In <code>group_layers.py</code>, positions are sorted relative to each layer\'s own parent — select layers at the same nesting level for predictable ordering.', 'warn');
        pushUndo();
        const top = sel.slice().sort((a, b) => a.idx - b.idx)[0];
        const targetArr = top.arr;
        const insertIdx = top.idx;
        const idSet = new Set(sel.map(s => s.node.id));
        const moved = targetArr.filter(n => idSet.has(n.id)).map(n => ({ ...n, selected: false }));
        // filter out children if user had somehow selected both parent & child
        const group = { id: 'g' + (++uid), name: `Group_${ts()}`, kind: 'group', badge: `Group · ${moved.length} layers`, visible: true, selected: true, open: true, color: '#4d8dff', children: moved };
        const kept = [];
        let inserted = false;
        targetArr.forEach((n, i) => {
          if (i === insertIdx) { kept.push(group); inserted = true; }
          if (!idSet.has(n.id)) kept.push(n);
        });
        if (!inserted) kept.push(group);
        targetArr.splice(0, targetArr.length, ...kept);
        render();
        return setLog(`<strong>python-multigroup-layers:</strong> Created <code>${escTxt(group.name)}</code> containing ${moved.length} layer(s) in exact stack order. Wrapped in one <code>undo_group</code> (click <strong>Undo</strong> to revert in 1 step).`, 'ok');
      }
      if (action === 'ungroup') {
        const groups = sel.filter(s => s.node.kind === 'group');
        if (!groups.length) return setLog('<strong>Ungroup Selected Layers:</strong> No group container selected — <code>ungroup_layers.py</code> safely ignores regular layers.', 'warn');
        pushUndo();
        let unpacked = 0; let hadProps = false;
        groups.sort((a, b) => b.idx - a.idx).forEach(({ node, arr, idx }) => {
          if (/Mask|Screen|Multiply|%/i.test(node.badge)) hadProps = true;
          const kids = (node.children || []).map(k => ({ ...k, selected: false }));
          unpacked += kids.length;
          arr.splice(idx, 1, ...kids);
        });
        render();
        return setLog(`<strong>python-multiungroup-layers:</strong> Unpacked ${unpacked} direct child layer(s) from ${groups.length} group(s) and deleted the empty group container(s).${hadProps ? ' <em>Note: the group\'s mask/blend mode was discarded (matching GIMP/Photoshop behavior).</em>' : ''}`, 'ok');
      }
      if (action === 'mergeSelected') {
        if (sel.length < 2) return setLog('<strong>Merge Selected Layers:</strong> Select at least 2 layers — <code>multi_merge.py</code> exits silently when fewer than 2 are highlighted.', 'warn');
        const parents = new Set(sel.map(s => parentKey(s.parent)));
        if (parents.size > 1) return setLog('<strong>Cross-parent selection detected!</strong> In <code>multi_merge.py</code>, keep selections inside the same parent level so the temporary group merges in predictable order.', 'warn');
        pushUndo();
        const top = sel.slice().sort((a, b) => a.idx - b.idx)[0];
        const targetArr = top.arr;
        const insertIdx = top.idx;
        const idSet = new Set(sel.map(s => s.node.id));
        const names = sel.map(s => s.node.name);
        const merged = { id: 'm' + (++uid), name: `Merged (${sel.length} layers)`, kind: 'layer', badge: 'Normal · Merged', visible: true, selected: true, color: '#a78bfa' };
        const kept = [];
        targetArr.forEach((n, i) => {
          if (i === insertIdx) kept.push(merged);
          if (!idSet.has(n.id)) kept.push(n);
        });
        targetArr.splice(0, targetArr.length, ...kept);
        render();
        return setLog(`<strong>python-multimerge-layers:</strong> Bundled [${escTxt(names.join(', '))}] into temporary <code>MGD_GRP_${ts()}</code>, called <code>gimp-group-layer-merge</code>, and replaced them with one layer. Destructive unless you click <strong>Undo</strong>.`, 'ok');
      }
      if (action === 'mergeDown') {
        if (sel.length !== 1) return setLog('<strong>Merge Down (native):</strong> Select exactly 1 layer to merge it into the layer immediately below it.', 'warn');
        const { node, arr, idx } = sel[0];
        if (idx >= arr.length - 1) return setLog('<strong>Merge Down (native):</strong> No layer exists below <em>' + escTxt(node.name) + '</em>.', 'warn');
        pushUndo();
        const below = arr[idx + 1];
        const merged = { id: 'md' + (++uid), name: `${node.name} + ${below.name}`, kind: 'layer', badge: 'Normal · 100%', visible: true, selected: true, color: below.color };
        arr.splice(idx, 2, merged);
        render();
        return setLog(`<strong>Layer → Merge Down (built-in):</strong> Combined <em>${escTxt(node.name)}</em> into <em>${escTxt(below.name)}</em> immediately beneath it.`, 'ok');
      }
      if (action === 'mergeVisible') {
        const visTop = nodes.filter(n => n.visible);
        if (visTop.length < 2) return setLog('<strong>Merge Visible (native):</strong> Fewer than 2 visible top-level layers to merge.', 'warn');
        pushUndo();
        const hidden = nodes.filter(n => !n.visible);
        clearSelection();
        nodes = [
          { id: 'mv' + (++uid), name: `Merged Visible (${visTop.length} items)`, kind: 'layer', badge: 'Alpha kept · Hidden untouched', visible: true, selected: true, color: '#4cc38a' },
          ...hidden
        ];
        render();
        return setLog(`<strong>Image → Merge Visible Layers (Ctrl+M):</strong> Merged all ${visTop.length} visible top-level layers while keeping ${hidden.length} hidden layer(s) untouched.`, 'ok');
      }
      if (action === 'flatten') {
        pushUndo();
        const hiddenCount = nodes.filter(n => !n.visible).length;
        nodes = [{ id: 'fl' + (++uid), name: 'Background (Flattened)', kind: 'layer', badge: 'No alpha · 100%', visible: true, selected: true, color: '#6b7280' }];
        render();
        return setLog(`<strong>Image → Flatten Image (built-in):</strong> Collapsed all visible layers into Background, stripped transparency (alpha), and discarded ${hiddenCount} hidden layer(s).`, 'ok');
      }
    };

    listEl.addEventListener('click', (e) => {
      const eye = e.target.closest('[data-ls-eye]');
      if (eye) {
        const hit = findById(eye.dataset.lsEye);
        if (hit) { hit.node.visible = !hit.node.visible; render(); }
        return;
      }
      const fold = e.target.closest('[data-ls-fold]');
      if (fold) {
        const hit = findById(fold.dataset.lsFold);
        if (hit) { hit.node.open = hit.node.open === false; render(); }
        return;
      }
      const row = e.target.closest('[data-ls-row]');
      if (row) {
        const hit = findById(row.dataset.lsRow);
        if (hit) {
          if (e.target.tagName !== 'INPUT') hit.node.selected = !hit.node.selected;
          else hit.node.selected = e.target.checked;
          render();
        }
      }
    });
    $$('[data-ls-action]', layerSim).forEach(btn => btn.addEventListener('click', () => runAction(btn.dataset.lsAction)));
    $('#lsSelectAll').addEventListener('click', () => { clearSelection(); nodes.forEach(n => { n.selected = true; }); render(); setLog('Selected all top-level items (same parent level).'); });
    $('#lsClear').addEventListener('click', () => { clearSelection(); render(); setLog('Selection cleared.'); });
    undoBtn.addEventListener('click', () => {
      if (!history.length) return;
      nodes = history.pop();
      undoBtn.disabled = !history.length;
      render();
      setLog('<strong>Undo (Ctrl+Z):</strong> Reverted the entire previous operation in a single step.', 'ok');
    });
    $('#lsReset').addEventListener('click', () => { history = []; undoBtn.disabled = true; nodes = makeInitial(); render(); setLog('Layer stack reset. Try Group Selected, Ungroup Selected, or Merge Selected.'); });
    render();
  }

  const fusionCalc = $('#fusionCalc');
  if (fusionCalc) {
    const modeEl = $('#fcMode');
    const wEl = $('#fcW');
    const hEl = $('#fcH');
    const bitsEl = $('#fcBits');
    const chEl = $('#fcCh');
    const nEl = $('#fcN');
    const alignEl = $('#fcAlign');
    const outEl = $('#fcOut');
    const depthEl = $('#fcDepth');
    const levelsEl = $('#fcLevels');
    const ramEl = $('#fcLayerRam');
    const outSizeEl = $('#fcOutSize');
    const recEl = $('#fcRec');
    const cmdEl = $('#fcCmd');
    const copyBtn = $('#fcCopy');
    const PRESETS = {
      '24mp': { mode: 'exposures', w: 6000, h: 4000, bits: 2, ch: 3, n: 5, align: 'none', depth: false, out: 'merged.pfm' },
      '12mp': { mode: 'focus', w: 4000, h: 3000, bits: 1, ch: 3, n: 10, align: 'scale', depth: true, out: 'stacked.pfm' },
      '45mp': { mode: 'focus', w: 8192, h: 5464, bits: 2, ch: 3, n: 15, align: 'scale', depth: true, out: 'stacked.pfm' },
      micro: { mode: 'focus', w: 2048, h: 2048, bits: 2, ch: 1, n: 30, align: 'translation', depth: true, out: 'zstack.pfm' }
    };
    const fmtMB = (bytes) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(2)} GB` : `${(bytes / 1e6).toFixed(1)} MB`;
    const updateFc = () => {
      const mode = modeEl.value;
      const w = Math.max(64, Math.min(24000, parseInt(wEl.value, 10) || 6000));
      const h = Math.max(64, Math.min(24000, parseInt(hEl.value, 10) || 4000));
      const bpc = parseInt(bitsEl.value, 10) || 2;
      const ch = parseInt(chEl.value, 10) || 3;
      const n = Math.max(2, Math.min(100, parseInt(nEl.value, 10) || 5));
      const align = alignEl.value;
      const depth = mode === 'focus' && depthEl.checked;
      depthEl.disabled = mode !== 'focus';
      const outName = (outEl.value || (mode === 'focus' ? 'stacked.pfm' : 'merged.pfm')).replace(/[^a-zA-Z0-9._-]/g, '_');
      const shortSide = Math.min(w, h);
      const levels = Math.min(32, Math.max(1, Math.floor(Math.log2(shortSide))));
      const oneLayer = w * h * ch * bpc;
      const allLayers = oneLayer * n;
      const depthBytes = depth ? w * h * bpc : 0;
      levelsEl.textContent = `${levels} (floor(log2(${shortSide})))`;
      ramEl.textContent = `${fmtMB(allLayers)} (${n} × ${fmtMB(oneLayer)})`;
      outSizeEl.textContent = depth ? `${fmtMB(oneLayer)} (+ ${fmtMB(depthBytes)} depth map)` : fmtMB(oneLayer);
      const alignTxt = { none: 'No alignment', translation: 'Shift', scale: 'Shift and scale', similarity: 'Shift, rotation & scale' }[align];
      recEl.textContent = mode === 'focus'
        ? `Sharpest layer per pixel, blended · Energy of the Laplacian · ${alignTxt}${depth ? ' · Depth map on' : ''}`
        : `Contrast 1.00 · Saturation 1.00 · Well-exposedness 1.00 (w 0.200) · Perceptual values · ${alignTxt}`;
      const cmd = mode === 'focus'
        ? `fusion-cli focus --method=pyramid --measure=laplacian --noise=1.0 --window=2.0 --align=${align}${depth ? ' --depth=depth.pfm' : ''} -o ${outName} slice*.pfm`
        : `fusion-cli exposures --contrast=1 --saturation=1 --exposure=1 --sigma=0.2 --align=${align} -o ${outName} exp*.pfm`;
      cmdEl.textContent = cmd;
    };
    [modeEl, wEl, hEl, bitsEl, chEl, nEl, alignEl, outEl, depthEl].forEach((el) => {
      el.addEventListener('input', updateFc);
      el.addEventListener('change', updateFc);
    });
    $$('[data-fc-preset]', fusionCalc).forEach((btn) => btn.addEventListener('click', () => {
      const p = PRESETS[btn.dataset.fcPreset];
      if (!p) return;
      modeEl.value = p.mode; wEl.value = p.w; hEl.value = p.h; bitsEl.value = String(p.bits);
      chEl.value = String(p.ch); nEl.value = p.n; alignEl.value = p.align; depthEl.checked = p.depth; outEl.value = p.out;
      updateFc();
    }));
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(cmdEl.textContent || '').then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy command'; }, 1800);
      });
    });
    updateFc();
  }

  const gbChecker = $('#gbChecker');
  if (gbChecker) {
    const PALS = {
      soft: ['#C6D783', '#8ECF53', '#2D632F', '#11380F'],
      classic: ['#9BBC0F', '#8BAC0F', '#306230', '#0F380F'],
      gray: ['#FFFFFF', '#AAAAAA', '#555555', '#000000'],
      ocean: ['#E0F8F8', '#80C8D8', '#387898', '#102840'],
      amber: ['#FFF2C0', '#E8B860', '#986030', '#402010']
    };
    const fileEl = $('#gbFile');
    const demoBtn = $('#gbDemo');
    const dlPalBtn = $('#gbDlPal');
    const metaEl = $('#gbFileMeta');
    const wEl = $('#gbW');
    const hEl = $('#gbH');
    const tileEl = $('#gbTile');
    const sysEl = $('#gbSys');
    const expEl = $('#gbExport');
    const shellEl = $('#gbShell');
    const palEl = $('#gbPal');
    const swatchEl = $('#gbSwatches');
    const gridEl = $('#gbGrid');
    const badEl = $('#gbBad');
    const dedupEl = $('#gbDedup');
    const flipEl = $('#gbFlip');
    const stageEl = $('#gbStage');
    const canvas = $('#gbCanvas');
    const ctx = canvas.getContext('2d');
    const dimsEl = $('#gbDims');
    const rawEl = $('#gbRawBytes');
    const colorsEl = $('#gbColors');
    const uniqueEl = $('#gbUnique');
    const violEl = $('#gbViol');
    const optEl = $('#gbOptBytes');
    const cmdEl = $('#gbCmd');
    const copyBtn = $('#gbCopy');
    let srcCanvas = null;
    let srcName = 'tileset.png';

    const renderSwatches = () => {
      const cols = PALS[palEl.value] || PALS.soft;
      swatchEl.innerHTML = cols.map((c) => `<span class="gb-swatch" style="background:${c}" title="${c}"></span>`).join('');
    };
    const canonicalKey = (rgba, tw, th, allowFlip) => {
      const fwd = [];
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        const i = (y * tw + x) * 4;
        fwd.push((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2] | (rgba[i + 3] < 128 ? -1 : 0));
      }
      if (!allowFlip) return fwd.join(',');
      const fx = [], fy = [], fxy = [];
      for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
        fx.push(fwd[y * tw + (tw - 1 - x)]);
        fy.push(fwd[(th - 1 - y) * tw + x]);
        fxy.push(fwd[(th - 1 - y) * tw + (tw - 1 - x)]);
      }
      return [fwd.join(','), fx.join(','), fy.join(','), fxy.join(',')].sort()[0];
    };
    const updateGb = () => {
      renderSwatches();
      const [tw, th] = tileEl.value.split('x').map(Number);
      const sys = sysEl.value;
      const isCgb = sys === 'cgb';
      flipEl.disabled = !isCgb;
      const w = srcCanvas ? srcCanvas.width : Math.max(8, Math.min(2048, parseInt(wEl.value, 10) || 160));
      const h = srcCanvas ? srcCanvas.height : Math.max(8, Math.min(2048, parseInt(hEl.value, 10) || 144));
      if (srcCanvas) { wEl.value = w; hEl.value = h; }
      const divOk = w % tw === 0 && h % th === 0;
      const cols = Math.floor(w / tw);
      const rows = Math.floor(h / th);
      const total = cols * rows;
      const bytesPerTile = (tw * th) / 4; // 2bpp: 2 bits per pixel
      const rawBytes = total * bytesPerTile;
      dimsEl.innerHTML = `${cols} × ${rows} = <strong>${total.toLocaleString()}</strong> tile positions (${w}×${h} px) · ${divOk ? '<strong style="color:var(--green)">Valid</strong>' : `<strong style="color:var(--red)">Remainder ${w % tw}×${h % th} px</strong>`}`;
      rawEl.textContent = `${rawBytes.toLocaleString()} bytes (${bytesPerTile} B per ${tw}×${th} tile)`;

      // Build CLI command
      const exe = shellEl.value === 'win' ? '.\\png2gbtiles.exe' : './png2gbtiles';
      const ext = expEl.value === '-gbr' ? '.gbr' : expEl.value === '-gbm' ? '.gbm' : '.c';
      const base = srcName.replace(/\.[^.]+$/, '') || 'tileset';
      const flags = [expEl.value, isCgb ? '-c' : '-g'];
      if (tileEl.value !== '8x8') flags.push(`-tilesz=${tileEl.value}`);
      if (!dedupEl.checked && expEl.value === '-gbm') flags.push('-d');
      if (isCgb && !flipEl.checked && expEl.value === '-gbm') flags.push('-f');
      flags.push(`-pal=${palEl.value}.pal`);
      cmdEl.textContent = `${exe} ${srcName} ${flags.join(' ')} ${base}${ext}`;

      if (!srcCanvas) return;
      stageEl.hidden = false;
      const scale = Math.max(1, Math.min(4, Math.floor(640 / w)));
      canvas.width = w * scale;
      canvas.height = h * scale;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(srcCanvas, 0, 0, canvas.width, canvas.height);

      const sctx = srcCanvas.getContext('2d');
      const imgData = sctx.getImageData(0, 0, w, h).data;
      const globalColors = new Set();
      for (let i = 0; i < imgData.length; i += 4) {
        globalColors.add(`${imgData[i]},${imgData[i + 1]},${imgData[i + 2]}`);
      }
      const maxTotal = isCgb ? 32 : 4;
      colorsEl.innerHTML = `<strong>${globalColors.size}</strong> / ${maxTotal} ${globalColors.size <= maxTotal ? '<span style="color:var(--green)">✓ OK</span>' : '<span style="color:var(--red)">⚠ Over limit</span>'}`;

      const seen = new Set();
      const badTiles = [];
      let dupCount = 0;
      const allowFlip = isCgb && flipEl.checked;
      for (let ty = 0; ty < rows; ty++) {
        for (let tx = 0; tx < cols; tx++) {
          const tileBuf = new Uint8ClampedArray(tw * th * 4);
          const tColors = new Set();
          for (let y = 0; y < th; y++) {
            for (let x = 0; x < tw; x++) {
              const si = ((ty * th + y) * w + (tx * tw + x)) * 4;
              const di = (y * tw + x) * 4;
              tileBuf[di] = imgData[si]; tileBuf[di + 1] = imgData[si + 1]; tileBuf[di + 2] = imgData[si + 2]; tileBuf[di + 3] = imgData[si + 3];
              tColors.add(`${imgData[si]},${imgData[si + 1]},${imgData[si + 2]}`);
            }
          }
          if (tColors.size > 4) badTiles.push([tx, ty, tColors.size]);
          const key = canonicalKey(tileBuf, tw, th, allowFlip);
          if (seen.has(key)) dupCount++;
          else seen.add(key);
        }
      }
      const unique = dedupEl.checked ? seen.size : total;
      const savedPct = total ? (((total - unique) / total) * 100).toFixed(1) : '0.0';
      uniqueEl.innerHTML = `<strong>${seen.size}</strong> unique · ${dupCount} duplicate (${savedPct}% saved${allowFlip ? ', incl. flips' : ''})`;
      violEl.innerHTML = badTiles.length
        ? `<strong style="color:var(--red)">${badTiles.length} tile(s) exceed 4 colors</strong> (highlighted red)`
        : '<strong style="color:var(--green)">0 violations ✓</strong>';
      optEl.textContent = `${(unique * bytesPerTile).toLocaleString()} bytes (${total - unique} tile(s) deduplicated)`;

      if (badEl.checked) {
        ctx.fillStyle = 'rgba(229, 100, 108, 0.42)';
        ctx.strokeStyle = '#ff3b3b';
        ctx.lineWidth = 2;
        badTiles.forEach(([tx, ty]) => {
          ctx.fillRect(tx * tw * scale, ty * th * scale, tw * scale, th * scale);
          ctx.strokeRect(tx * tw * scale + 1, ty * th * scale + 1, tw * scale - 2, th * scale - 2);
        });
      }
      if (gridEl.checked) {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= w; x += tw) {
          ctx.beginPath(); ctx.moveTo(x * scale + 0.5, 0); ctx.lineTo(x * scale + 0.5, canvas.height); ctx.stroke();
        }
        for (let y = 0; y <= h; y += th) {
          ctx.beginPath(); ctx.moveTo(0, y * scale + 0.5); ctx.lineTo(canvas.width, y * scale + 0.5); ctx.stroke();
        }
      }
    };
    const loadDemo = () => {
      const c = document.createElement('canvas');
      c.width = 160; c.height = 144;
      const g = c.getContext('2d');
      const p = PALS[palEl.value] || PALS.soft;
      // Tile-aligned demo map with grass, path, pond, border walls + 1 intentional 5-color test tile
      for (let ty = 0; ty < 18; ty++) for (let tx = 0; tx < 20; tx++) {
        g.fillStyle = p[1];
        g.fillRect(tx * 8, ty * 8, 8, 8);
        if (ty === 0 || ty === 17 || tx === 0 || tx === 19) {
          g.fillStyle = p[3]; g.fillRect(tx * 8, ty * 8, 8, 8);
          g.fillStyle = p[2]; g.fillRect(tx * 8 + 1, ty * 8 + 1, 6, 4);
        } else if (tx >= 8 && tx <= 11) {
          g.fillStyle = p[0]; g.fillRect(tx * 8, ty * 8, 8, 8);
          g.fillStyle = p[2]; g.fillRect(tx * 8 + 2, ty * 8 + 3, 1, 1); g.fillRect(tx * 8 + 5, ty * 8 + 6, 1, 1);
        } else if (tx >= 2 && tx <= 6 && ty >= 4 && ty <= 9) {
          g.fillStyle = p[2]; g.fillRect(tx * 8, ty * 8, 8, 8);
          g.fillStyle = p[0]; g.fillRect(tx * 8 + 1, ty * 8 + 2, 4, 1);
        } else {
          g.fillStyle = p[2]; g.fillRect(tx * 8 + 2, ty * 8 + 2, 1, 2); g.fillRect(tx * 8 + 5, ty * 8 + 5, 1, 2);
        }
      }
      // Intentional 5-color violation tile at (15, 8) so user immediately sees red highlighting!
      g.fillStyle = p[0]; g.fillRect(15 * 8, 8 * 8, 8, 8);
      g.fillStyle = p[1]; g.fillRect(15 * 8, 8 * 8, 4, 4);
      g.fillStyle = p[2]; g.fillRect(15 * 8 + 4, 8 * 8, 4, 4);
      g.fillStyle = p[3]; g.fillRect(15 * 8, 8 * 8 + 4, 4, 4);
      g.fillStyle = '#ff0080'; g.fillRect(15 * 8 + 4, 8 * 8 + 4, 4, 4);
      srcCanvas = c; srcName = 'demo_map.png';
      metaEl.textContent = 'Demo 160×144 map loaded (includes 1 intentional 5-color error tile at col 15, row 8)';
      updateGb();
    };
    fileEl.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas');
        c.width = im.width; c.height = im.height;
        c.getContext('2d').drawImage(im, 0, 0);
        srcCanvas = c; srcName = f.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        metaEl.textContent = `${f.name} · ${im.width}×${im.height} px (processed locally — never uploaded)`;
        URL.revokeObjectURL(url);
        updateGb();
      };
      im.src = url;
    });
    demoBtn.addEventListener('click', loadDemo);
    dlPalBtn.addEventListener('click', () => {
      const cols = PALS[palEl.value] || PALS.soft;
      const blob = new Blob([cols.map(c => c.toLowerCase()).join('\n') + '\n'], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${palEl.value}.pal`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    [wEl, hEl, tileEl, sysEl, expEl, shellEl, palEl, gridEl, badEl, dedupEl, flipEl].forEach((el) => {
      el.addEventListener('input', updateGb);
      el.addEventListener('change', updateGb);
    });
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(cmdEl.textContent || '').then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy command'; }, 1800);
      });
    });
    updateGb();
  }

  // Init
  applyTheme();
  syncSavedUI();
  syncNavSearchObserver();
  const folders = $$('#installHelper details');
  const preferred = folders.find(el => el.dataset.platform === S.os);
  if (preferred) preferred.open = true;
  if ($('.browse-shell')) hydrateDirectoryFromURL();
})();
