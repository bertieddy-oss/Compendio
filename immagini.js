/* Immagini dei mostri: illustrazioni originali per tipo e foto personali salvate sul dispositivo */
'use strict';
var IMMAGINI = (function () {
  const K = 'stroke="#1B2836" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  // illustrazioni originali, una per tipo di creatura
  const ART = {
    dragon: ['#C8553D', `<path d="M58 72l-14-4 8 10-14 2 10 8-12 4 12 6" fill="#F4D3C2" ${K}/><path d="M66 56 50 26l26 22M82 48 76 20l16 26" fill="#F4D3C2" ${K}/><path d="M44 124c2-28 6-48 16-62 10-12 26-16 40-12l28 10c4 2 4 10 0 12l-20 6 16 8c2 4-2 8-6 6l-22-6c-10 10-20 22-24 38z" fill="#E9A07F" ${K}/><circle cx="96" cy="60" r="4" fill="#1B2836"/><path d="M120 64l4 1M106 79l3 4 3-4 3 4 3-4" fill="none" ${K}/>`],
    undead: ['#6F7C85', `<path d="M80 30c-24 0-38 16-38 36 0 12 6 20 14 26v12h48V92c8-6 14-14 14-26 0-20-14-36-38-36z" fill="#E8E4D8" ${K}/><ellipse cx="66" cy="68" rx="9" ry="10" fill="#1B2836"/><ellipse cx="94" cy="68" rx="9" ry="10" fill="#1B2836"/><path d="M80 80l-5 9h10z" fill="#1B2836"/><path d="M64 104v10M72 104v10M80 104v10M88 104v10M96 104v10" ${K}/>`],
    beast: ['#8A6A3F', `<path d="M40 50l14-22 12 20h28l12-20 14 22c4 10 4 24-4 36l-22 24h-28L44 86c-8-12-8-26-4-36z" fill="#C9A26E" ${K}/><path d="M66 106l14 10 14-10" fill="#E8D7B8" ${K}/><circle cx="64" cy="68" r="4" fill="#1B2836"/><circle cx="96" cy="68" r="4" fill="#1B2836"/><path d="M74 90h12l-6 7z" fill="#1B2836"/>`],
    fiend: ['#8E1F1F', `<path d="M50 52c0-14 10-22 30-22s30 8 30 22c0 30-12 54-30 62-18-8-30-32-30-62z" fill="#D2564A" ${K}/><path d="M54 46C42 40 36 26 40 14c6 10 14 16 24 18M106 46c12-6 18-20 14-32-6 10-14 16-24 18" fill="#F1E3C6" ${K}/><path d="M60 70l12 4M100 70l-12 4" ${K}/><path d="M68 96c8 4 16 4 24 0" fill="none" ${K}/>`],
    celestial: ['#C7A23A', `<circle cx="80" cy="40" r="16" fill="none" stroke="#C7A23A" stroke-width="4"/><path d="M80 52c-10 0-16 8-16 18v40h32V70c0-10-6-18-16-18z" fill="#FFF6DA" ${K}/><path d="M64 74C44 62 28 66 20 82c16-2 26 2 34 12M96 74c20-12 36-8 44 8-16-2-26 2-34 12" fill="#FDF1C9" ${K}/>`],
    construct: ['#5E6B78', `<rect x="46" y="34" width="68" height="64" rx="6" fill="#B9C2CA" ${K}/><rect x="58" y="52" width="16" height="10" fill="#E0B64A" ${K}/><rect x="86" y="52" width="16" height="10" fill="#E0B64A" ${K}/><path d="M62 78h36M68 78v8M80 78v8M92 78v8" ${K}/><path d="M80 34V22M74 22h12M46 66H36M114 66h10M60 98v16h40V98" fill="none" ${K}/>`],
    elemental: ['#2F6EA8', `<path d="M80 18c10 22 34 30 34 58 0 22-16 38-34 38S46 98 46 76c0-14 8-22 14-28 0 12 6 18 12 18-6-20 2-34 8-48z" fill="#F2A54A" ${K}/><path d="M80 66c6 10 14 14 14 26 0 10-6 16-14 16s-14-6-14-16c0-8 8-14 14-26z" fill="#FBE29A" ${K}/>`],
    fey: ['#4E9A6A', `<path d="M80 50C66 26 34 24 30 44c-4 18 22 30 50 26M80 50c14-24 46-26 50-6 4 18-22 30-50 26" fill="#BFE3C6" ${K}/><path d="M80 70C62 84 52 104 64 112c10 6 16-12 16-30M80 70c18 14 28 34 16 42-10 6-16-12-16-30" fill="#E7F3D0" ${K}/><path d="M80 44v60" ${K}/><path d="M76 40c-6-8-14-10-18-8M84 40c6-8 14-10 18-8" fill="none" ${K}/>`],
    giant: ['#7A5A3A', `<path d="M58 36h44v20c0 10-10 18-22 18s-22-8-22-18z" fill="#D9B48A" ${K}/><path d="M48 118V90c0-10 14-16 32-16s32 6 32 16v28" fill="#9C7650" ${K}/><path d="M112 86l14-50c2-6 10-4 10 2l-8 52" fill="#6B4C2E" ${K}/><circle cx="72" cy="52" r="3" fill="#1B2836"/><circle cx="88" cy="52" r="3" fill="#1B2836"/>`],
    humanoid: ['#3F5873', `<path d="M56 62c0-18 10-30 24-30s24 12 24 30v14H56z" fill="#9FB3C8" ${K}/><path d="M80 32v44M60 58h40" ${K}/><path d="M48 118v-20c0-12 14-20 32-20s32 8 32 20v20" fill="#5D7A99" ${K}/><path d="M66 66h28" stroke="#1B2836" stroke-width="5" stroke-linecap="round"/>`],
    monstrosity: ['#6A4C8C', `<ellipse cx="80" cy="74" rx="40" ry="30" fill="#B9A3D3" ${K}/><ellipse cx="80" cy="70" rx="16" ry="12" fill="#FFF6DA" ${K}/><ellipse cx="80" cy="70" rx="5" ry="10" fill="#1B2836"/><path d="M50 98l-6 18M66 102l-2 16M94 102l2 16M110 98l6 18" ${K}/><path d="M56 48l-8-14M104 48l8-14" ${K}/>`],
    ooze: ['#4F8A3A', `<path d="M36 108c-4-18 8-26 14-40 6-16 14-28 30-28s26 14 30 30c4 14 18 20 14 38z" fill="#A6D17C" ${K}/><circle cx="66" cy="74" r="6" fill="#F3F9E8" ${K}/><circle cx="92" cy="68" r="4" fill="#F3F9E8" ${K}/><path d="M60 108c0 8 4 12 4 12M100 108c0 6-4 10-4 10" fill="none" ${K}/><circle cx="76" cy="92" r="3" fill="#F3F9E8" ${K}/>`],
    plant: ['#3E7D45', `<path d="M80 118V60" ${K}/><path d="M80 82C60 84 44 72 42 50c22-2 36 10 38 32zM80 66c20 2 36-10 38-32-22-2-36 10-38 32z" fill="#8CC38F" ${K}/><path d="M80 60c-8-14-4-28 8-36 6 14 2 28-8 36z" fill="#B7DDB0" ${K}/><path d="M62 118h36" ${K}/>`],
    aberration: ['#2E6B6B', `<circle cx="80" cy="60" r="28" fill="#9ED0C8" ${K}/><circle cx="80" cy="58" r="12" fill="#FFF6DA" ${K}/><circle cx="80" cy="58" r="5" fill="#1B2836"/><path d="M58 80c-10 14-8 28 2 34M72 86c-4 14 0 24 6 28M88 86c4 14 0 24-6 28M102 80c10 14 8 28-2 34" fill="none" ${K}/>`],
    swarm: ['#6B5A2A', `<g fill="#D8C27A" ${K}><ellipse cx="60" cy="50" rx="9" ry="6"/><ellipse cx="96" cy="42" rx="9" ry="6"/><ellipse cx="80" cy="74" rx="9" ry="6"/><ellipse cx="50" cy="90" rx="9" ry="6"/><ellipse cx="110" cy="84" rx="9" ry="6"/><ellipse cx="84" cy="106" rx="9" ry="6"/></g><path d="M52 44l-6-6M104 36l6-6M72 68l-6-6M42 84l-6-6M118 78l6-6M92 100l6-6" ${K}/>`]
  };
  function svg(type) {
    const a = ART[type] || ART.monstrosity;
    return `<svg viewBox="0 0 160 160" role="img" aria-label="Illustrazione del tipo di creatura"><circle cx="80" cy="80" r="76" fill="${a[0]}" opacity=".18"/><circle cx="80" cy="80" r="76" fill="none" stroke="${a[0]}" stroke-width="3"/><circle cx="80" cy="80" r="70" fill="none" stroke="${a[0]}" stroke-width="1" opacity=".6"/>${a[1]}</svg>`;
  }

  /* ---------- archivio delle foto ---------- */
  let dbP = null;
  function db() {
    if (!dbP) dbP = new Promise((res, rej) => { const r = indexedDB.open('compendio-immagini', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return dbP;
  }
  const get = k => db().then(d => new Promise(res => { const q = d.transaction('img').objectStore('img').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => null);
  const put = (k, v) => db().then(d => new Promise((res, rej) => { const tx = d.transaction('img', 'readwrite'); v ? tx.objectStore('img').put(v, k) : tx.objectStore('img').delete(k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }));
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  }
  const urls = new Map();

  /* immagini condivise: cartella immagini/ del sito, con i crediti in immagini/elenco.json */
  const slug = n => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let credits = null;
  const loadCredits = () => credits || (credits = fetch('immagini/elenco.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})));
  function tryImg(src) { return new Promise(res => { const i = new Image(); i.onload = () => res(src); i.onerror = () => res(null); i.src = src; }); }
  async function shared(name) {
    if (window.claude) return null;
    const c = await loadCredits(); const s = slug(name); const e = c[s];
    if (e && e.file) return { src: 'immagini/' + e.file, e };
    for (const ext of ['webp', 'jpg', 'png']) { const src = await tryImg(`immagini/${s}.${ext}`); if (src) return { src, e: e || null }; }
    return null;
  }
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function creditLine(e) {
    if (!e) return '';
    const who = [e.autore, e.licenza].filter(Boolean).map(esc).join(' · ');
    const link = e.fonte && /^https:\/\//.test(e.fonte) ? ` · <a href="${esc(e.fonte)}" target="_blank" rel="noopener">fonte</a>` : '';
    return who || link ? `<span class="hint mf-cred">Immagine: ${who}${link}</span>` : '';
  }

  async function fillOne(f) {
    f.dataset.done = '1';
    const k = f.dataset.mk, t = f.dataset.mt, name = f.dataset.mn;
    const blob = await get(k);
    if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); }
    let pic, note, cls = '';
    if (blob) { const u = URL.createObjectURL(blob); urls.set(k, u); pic = `<img src="${u}" alt="Immagine del mostro">`; note = 'Foto personale, salvata solo su questo dispositivo.'; cls = ' photo'; }
    else {
      const sh = await shared(name);
      if (sh) { pic = `<img src="${esc(sh.src)}" alt="Immagine del mostro" loading="lazy">`; note = creditLine(sh.e) || '<span class="hint">Immagine della cartella condivisa.</span>'; cls = ' photo'; }
      else { pic = svg(t); note = `<span class="hint">Illustrazione del tipo. Per un'immagine condivisa usa il nome file <code>${esc(slug(name))}.jpg</code></span>`; }
    }
    f.innerHTML = `<div class="mf-pic${cls}">${pic}</div><div class="mf-act">
      <label class="btn small">${blob ? 'Cambia foto personale' : 'Aggiungi foto personale'}<input type="file" accept="image/*" hidden data-mf-file></label>
      ${blob ? '<button class="btn small" data-mf-del>Togli foto personale</button>' : ''}${blob ? `<span class="hint">${note}</span>` : note}</div>`;
  }
  function fill(el) { if (!el) return; el.querySelectorAll('.mfig:not([data-done])').forEach(fillOne); }
  document.addEventListener('change', async e => {
    const i = e.target.closest('[data-mf-file]'); if (!i || !i.files[0]) return;
    const f = i.closest('.mfig');
    try { const b = await shrink(i.files[0]); await put(f.dataset.mk, b); fillOne(f); }
    catch (err) { if (window.toastMsg) window.toastMsg('Non riesco a salvare la foto su questo dispositivo.'); }
  });
  document.addEventListener('click', async e => {
    const d = e.target.closest('[data-mf-del]'); if (!d) return;
    const f = d.closest('.mfig'); await put(f.dataset.mk, null).catch(() => {}); fillOne(f);
  });
  return { fill, svg, slug };
})();
