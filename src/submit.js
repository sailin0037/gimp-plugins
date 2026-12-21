import { TYPES, I, esc } from './shared.mjs';

export function initSubmission({ $, LS, toast, issueDraftURL }) {
  let uploadImg = null;
  let subs = LS.get('gp_subs', []);
  const MAX_IMG_BYTES = 5 * 1024 * 1024;
  const ALLOWED_IMG_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
  const fmtBytes = (b) => b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
  let uploadRequest = 0;
  function clearUploadImg() {
    uploadRequest++;
    uploadImg = null;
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
        uploadImg = { name: file.name, type: file.type, size: file.size, width: probe.naturalWidth, height: probe.naturalHeight, dataUrl };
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
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'fImg') { handleUploadFile(t.files && t.files[0]); return; }
    if (CUSTOM_FIELDS[t.id]) {
      const cfg = CUSTOM_FIELDS[t.id], inp = $('#' + cfg.input), wrap = $('#' + cfg.wrap);
      const show = t.value === cfg.match;
      if (inp) { inp.hidden = !show; if (show) inp.focus(); else inp.value = ''; }
      if (wrap) wrap.classList.remove('bad');
      return;
    }
  });

  $('#uploadForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#fName').value.trim(), typeRaw = $('#fType').value, typeCustom = ($('#fTypeCustom') || {}).value?.trim() || '',
      catRaw = $('#fCat').value, catCustom = ($('#fCatCustom') || {}).value?.trim() || '',
      kindRaw = $('#fKind').value, kindCustom = ($('#fKindCustom') || {}).value?.trim() || '',
      licRaw = $('#fLic').value, licCustom = ($('#fLicCustom') || {}).value?.trim() || '',
      url = $('#fUrl').value.trim(), desc = $('#fDesc').value.trim(),
      vers = [$('#v210').checked ? '2.10' : null, $('#v3x').checked ? '3.x' : null].filter(Boolean),
      confirm = $('#fConfirm').checked;
    if (!vers.length) vers.push('Unverified / Check Repo');
    const needsPlugin = ['Python', 'Python + GEGL'].includes(kindRaw);
    const typeOk = !!typeRaw && (typeRaw !== 'other' || typeCustom.length >= 2) && (!needsPlugin || typeRaw === 'plugin');
    const catOk = !!catRaw && (catRaw !== 'other' || catCustom.length >= 2);
    const kindOk = !!kindRaw && (kindRaw !== 'other' || kindCustom.length >= 2);
    const errType = $('#errType'); if (errType) errType.textContent = typeRaw === 'other' ? 'Enter a custom type (at least 2 characters).' : 'Pick a type.';
    if (errType && needsPlugin) errType.textContent = 'Choose Plugin for a Python extension.';
    const errCat = $('#errCat'); if (errCat) errCat.textContent = catRaw === 'other' ? 'Enter a custom category (at least 2 characters).' : 'Pick a category.';
    const type = typeRaw === 'other' ? typeCustom : typeRaw;
    const typeLabel = typeRaw === 'other' ? typeCustom : (TYPES[typeRaw] || typeRaw);
    const cat = catRaw === 'other' ? catCustom : catRaw;
    const catLabel = catRaw === 'other' ? catCustom : $('#fCat').selectedOptions[0]?.textContent;
    const kind = kindRaw === 'other' ? kindCustom : kindRaw;
    const lic = licRaw === 'Other / see project' && licCustom ? licCustom : licRaw;
    let firstBad = null;
    const checks = [['wName', name.length >= 2], ['wType', typeOk], ['wCat', catOk], ['wKind', kindOk],  ['wLic', !!licRaw],
      ['wUrl', /^https?:\/\//i.test(url) && !$('#fUrl').validity.typeMismatch], ['wDesc', desc.length >= 20], ['wConfirm', confirm]];
    checks.forEach((c) => { $('#' + c[0]).classList.toggle('bad', !c[1]); if (!c[1] && !firstBad) firstBad = c[0]; });
    if (firstBad) {
      const w = $('#' + firstBad);
      const vis = Array.from(w.querySelectorAll('input,select,textarea')).find((x) => !x.hidden);
      if (vis) vis.focus();
      toast('Fix the marked fields', true); return;
    }
    const imgMeta = uploadImg ? { name: uploadImg.name, size: uploadImg.size, width: uploadImg.width, height: uploadImg.height } : null;
    if (!Array.isArray(subs)) subs = [];
    subs.push({ name, type, cat, kind, lic, url, desc, vers, img: imgMeta, ts: Date.now() });
    const saved = LS.set('gp_subs', subs);
    const shotHTML = uploadImg ? `<img class="success-shot" src="${uploadImg.dataUrl}" alt="${esc(name)} preview"><p style="font-size:12px;color:var(--text-3);margin-bottom:12px">Screenshot ready: <b>${esc(uploadImg.name)}</b> — drag &amp; drop this file into the GitHub Issue after it opens.</p>` : '';
    const issueUrl = issueDraftURL(`Add: ${name}`, `Name: ${name}\nType: ${typeLabel} (${kind})\nCategory: ${catLabel}\nVersions: GIMP ${vers.join(', ')}\nLicense: ${lic}\nURL: ${url}\nOfficial source confirmed by submitter.\nScreenshot: ${imgMeta ? `${imgMeta.name} (attach below)` : 'none'}\n\n${desc}`);
    uploadImg = null;
    $('#uploadCard').innerHTML = `<div class="success"><h2>${saved ? 'Submission draft saved' : 'Submission draft ready'}</h2><p>${saved ? 'Saved locally in this browser.' : 'Browser storage is unavailable.'} Open the pre-filled GitHub Issue below to submit publicly.</p>${shotHTML}<div class="sum">${esc(name)} · ${esc(typeLabel)} · ${esc(kind)} · GIMP ${vers.join(' / ')} · ${esc(lic)}</div><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-primary" href="${esc(issueUrl)}" target="_blank" rel="noopener noreferrer">Open GitHub Issue ${I('external')}</a><a class="btn btn-secondary" href="/submit/">Submit another</a></div></div>`;
    $('#uploadCard a').focus();
  });
}
