/* Traduzione automatica dei testi del Compendio, con memoria delle traduzioni */
'use strict';
var TRAD = (function () {
  const KEY = 'compendio-traduzione', NKEY = 'compendio-nomi-it';
  const st = Object.assign({ on: false, ready: false }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  let names = (() => { try { return JSON.parse(localStorage.getItem(NKEY)) || {}; } catch (e) { return {}; } })();
  let worker = null, seq = 0; const waiting = new Map(); let onProg = null;
  const avail = !window.claude && typeof Worker !== 'undefined' && typeof WebAssembly !== 'undefined' && 'indexedDB' in window;
  const saveSt = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  let nT; const saveNames = () => { clearTimeout(nT); nT = setTimeout(() => { try { localStorage.setItem(NKEY, JSON.stringify(names)); } catch (e) {} }, 400); };

  /* ---------- memoria delle traduzioni (IndexedDB) ---------- */
  let dbP = null;
  function db() {
    if (!dbP) dbP = new Promise((res, rej) => { const r = indexedDB.open('compendio-traduzioni', 1); r.onupgradeneeded = () => r.result.createObjectStore('it'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    return dbP;
  }
  async function cacheGet(keys) {
    const d = await db().catch(() => null); if (!d) return keys.map(() => undefined);
    return Promise.all(keys.map(k => new Promise(res => { const q = d.transaction('it').objectStore('it').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); })));
  }
  async function cachePut(pairs) {
    const d = await db().catch(() => null); if (!d) return;
    const tx = d.transaction('it', 'readwrite'); const s = tx.objectStore('it'); pairs.forEach(([k, v]) => s.put(v, k));
  }

  /* ---------- lavoratore ---------- */
  function ensureWorker() {
    if (worker) return worker;
    worker = new Worker(window.TRAD_WORKER || 'traduttore-worker.js', { type: 'module' });
    worker.onmessage = e => {
      const m = e.data;
      if (m.type === 'progress') { onProg && onProg(m); return; }
      if (m.type === 'ready') { const w = waiting.get('load'); waiting.delete('load'); w && w.res(); return; }
      const w = waiting.get(m.id != null ? m.id : 'load'); if (!w) return; waiting.delete(m.id != null ? m.id : 'load');
      if (m.type === 'out') w.res(m.out); else w.rej(new Error(m.msg || 'errore'));
    };
    worker.onerror = e => { waiting.forEach(w => w.rej(new Error(e.message || 'errore del traduttore'))); waiting.clear(); worker = null; };
    return worker;
  }
  function load(progress) {
    onProg = progress || null;
    return new Promise((res, rej) => { waiting.set('load', { res, rej }); ensureWorker().postMessage({ cmd: 'load' }); });
  }
  function rawTranslate(texts) {
    const id = ++seq;
    return new Promise((res, rej) => { waiting.set(id, { res, rej }); ensureWorker().postMessage({ cmd: 'tr', id, texts }); });
  }

  /* ---------- pulizia del testo ---------- */
  const FIX = [
    [/\btir([oi]) di salvataggio\b/gi, (m, v) => v === 'i' ? 'tiri salvezza' : 'tiro salvezza'], [/\btiro salvavita\b/gi, 'tiro salvezza'], [/\bpunti (?:di )?(?:colpo|successo|vita|salute)\b/gi, 'punti ferita'],
    [/\bclasse (?:di )?armatura\b/gi, 'Classe Armatura'], [/\bslot (?:di |per )?incantesimi?\b/gi, 'slot incantesimo'], [/\bincantesimo slot\b/gi, 'slot incantesimo'],
    [/\bazione (?:di )?bonus\b/gi, 'azione bonus'], [/\bresto breve\b/gi, 'riposo breve'], [/\bresto lungo\b/gi, 'riposo lungo'], [/\bbreve riposo\b/gi, 'riposo breve'], [/\blungo riposo\b/gi, 'riposo lungo'],
    [/\bsvantaggio\b/gi, 'svantaggio'], [/\bcantrip\b/gi, 'trucchetto'], [/\bmaestro (?:di|del) dungeon\b/gi, 'Dungeon Master'], [/\bDM\b/g, 'DM'],
    [/(\d+(?:[.,]\d+)?)\s*(?:piedi|piede)\b/gi, (m, n) => { const v = Math.round(parseFloat(n.replace(',', '.')) * 0.3 * 10) / 10; return String(v).replace('.', ',') + ' m'; }],
    [/(\d+)\s*(?:miglia|miglio)\b/gi, (m, n) => n + ' mi']
  ];
  const post = s => FIX.reduce((t, [re, to]) => t.replace(re, to), s);
  const pre = s => s.replace(/(\d+)\s*ft\./g, '$1 feet').replace(/(\d+)-foot/g, '$1-foot');
  const EN = /\b(the|and|of|to|is|you|your|it|its|with|if|or|that|for|on|in|be|can|this|an|as|at|by|each|creature|target|until|while|when|which|has|have|are)\b/gi;
  function isEnglish(t) {
    if (!/[a-z]/i.test(t)) return false;
    const n = (t.match(EN) || []).length; const w = t.split(/\s+/).length;
    return n >= 2 || (w <= 12 && n >= 1);
  }
  function splitLong(s) {
    if (s.length < 420) return [s];
    const parts = s.match(/[^.!?;]+[.!?;]+["')\]]*\s*|[^.!?;]+$/g) || [s];
    const out = []; let cur = '';
    for (const p of parts) { if ((cur + p).length > 420 && cur) { out.push(cur.trim()); cur = ''; } cur += p; }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  async function translate(texts) {
    const keys = texts.map(t => t.trim());
    const got = await cacheGet(keys);
    const miss = []; keys.forEach((k, i) => { if (got[i] === undefined) miss.push(i); });
    for (let i = 0; i < miss.length; i += 4) {
      const chunk = miss.slice(i, i + 4);
      const pieces = chunk.map(j => splitLong(pre(keys[j])));
      const flat = pieces.flat();
      const res = await rawTranslate(flat);
      let o = 0; const pairs = [];
      chunk.forEach((j, n) => { const t = post(res.slice(o, o + pieces[n].length).join(' ')); o += pieces[n].length; got[j] = t; pairs.push([keys[j], t]); });
      cachePut(pairs);
    }
    return got;
  }

  /* ---------- traduzione di una scheda ---------- */
  const SEL = '.txt p, .txt li, .tbl td, .kv dd, .blk .nm, details.feat > summary > span:not(.lvl), details.sub > summary > span:first-child, h4';
  function bar(el) {
    let b = el.querySelector(':scope > .tr-bar');
    if (!b) { b = document.createElement('div'); b.className = 'tr-bar'; const close = el.querySelector(':scope > .d-close'); if (close) close.after(b); else el.prepend(b); }
    return b;
  }
  async function translateIn(el) {
    if (!st.on || !avail || !el) return;
    const nodes = [...el.querySelectorAll(SEL)].filter(n => !n.closest('.tr-bar') && !n.dataset.it && isEnglish(n.dataset.en || n.textContent) && !n.querySelector('input,select,button,textarea'));
    const h2 = el.querySelector('h2');
    if (h2 && !h2.dataset.en && !h2.closest('.dlg-h') && names[h2.textContent.trim()]) { h2.dataset.en = h2.textContent; h2.textContent = names[h2.dataset.en.trim()]; }
    if (h2 && !h2.dataset.en && !h2.closest('.dlg-h') && /^[\x20-\x7E]+$/.test(h2.textContent.trim())) {
      const en = h2.textContent.trim();
      translate([en]).then(o => { const t = (o[0] || '').replace(/\.$/, '').trim(); if (t && h2.isConnected) { names[en] = t.charAt(0).toUpperCase() + t.slice(1); saveNames(); h2.dataset.en = en; if (!el.classList.contains('tr-orig')) h2.textContent = names[en]; } }).catch(() => {});
    }
    if (!nodes.length) return;
    const b = bar(el); b.innerHTML = '<span class="tr-spin" aria-hidden="true"></span> Traduzione automatica in corso…';
    nodes.forEach(n => { n.dataset.en = n.textContent; });
    try {
      for (let i = 0; i < nodes.length; i += 6) {
        const part = nodes.slice(i, i + 6);
        const out = await translate(part.map(n => n.dataset.en));
        part.forEach((n, k) => { if (!n.isConnected) return; n.dataset.it = out[k]; if (!el.classList.contains('tr-orig')) n.textContent = out[k]; });
      }
      b.innerHTML = 'Traduzione automatica <button class="lnk" data-tr-swap>Mostra l\'originale</button>';
    } catch (e) {
      b.innerHTML = `Traduzione non riuscita: ${String(e.message || e).replace(/[<>&]/g, '')}. <button class="lnk" data-tr-retry>Riprova</button>`;
    }
  }
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-tr-swap]');
    if (s) {
      const el = s.closest('.tr-bar').parentElement; const orig = !el.classList.contains('tr-orig'); el.classList.toggle('tr-orig', orig);
      el.querySelectorAll('[data-en]').forEach(n => { n.textContent = orig ? n.dataset.en : (n.dataset.it || n.dataset.en); });
      if (!orig) { const h = el.querySelector('h2[data-en]'); if (h && names[h.dataset.en.trim()]) h.textContent = names[h.dataset.en.trim()]; }
      s.textContent = orig ? 'Mostra la traduzione' : 'Mostra l\'originale'; return;
    }
    const r = e.target.closest('[data-tr-retry]');
    if (r) { const el = r.closest('.tr-bar').parentElement; el.querySelectorAll('[data-en]').forEach(n => { if (!n.dataset.it) delete n.dataset.en; }); translateIn(el); }
  });
  function restoreAll() { document.querySelectorAll('[data-en]').forEach(n => { n.textContent = n.dataset.en; delete n.dataset.en; delete n.dataset.it; }); document.querySelectorAll('.tr-bar').forEach(b => b.remove()); }

  /* ---------- nomi ---------- */
  const name = n => (st.on && names[n]) || null;
  async function translateNames(list, progress) {
    const todo = [...new Set(list)].filter(n => !names[n]);
    for (let i = 0; i < todo.length; i += 8) {
      const part = todo.slice(i, i + 8);
      const out = await translate(part);
      part.forEach((n, k) => { const t = (out[k] || '').replace(/\.$/, '').trim(); if (t) names[n] = t.charAt(0).toUpperCase() + t.slice(1); });
      saveNames(); progress && progress(Math.min(i + 8, todo.length), todo.length);
    }
    return todo.length;
  }

  return {
    get on() { return st.on && avail; }, get ready() { return st.ready; }, avail,
    async enable(progress) { await load(progress); st.on = true; st.ready = true; saveSt(); },
    disable() { st.on = false; saveSt(); restoreAll(); },
    translateIn, translateNames, name, isEnglish
  };
})();
