/* I miei mostri: mostri personalizzati e di altri manuali, importati da testo */
'use strict';
var PERSONALI = (function () {
  let C, root, editId = null;
  const E = s => C.esc(s);
  const norm = s => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim().replace(/[\s-]+/g, '_');
  const low = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const KEYS = { NOME: 'n', FONTE: 's', MANUALE: 's', TAGLIA: 'sz', TIPO: 't', ALLINEAMENTO: 'al', CA: 'ac', CLASSE_ARMATURA: 'ac', PF: 'hp', PUNTI_FERITA: 'hp',
    VELOCITA: 'sp', TS: 'sv', TIRI_SALVEZZA: 'sv', ABILITA: 'sk', RESISTENZE: 'rs', IMMUNITA: 'im', IMMUNITA_AI_DANNI: 'im', VULNERABILITA: 'vu',
    IMMUNITA_CONDIZIONI: 'ci', IMMUNITA_ALLE_CONDIZIONI: 'ci', SENSI: 'se', LINGUE: 'lg', LINGUAGGI: 'lg', GS: 'cr', GRADO_DI_SFIDA: 'cr', AMBIENTE: 'env',
    PERCEZIONE_PASSIVA: 'pp', INCANTESIMI: 'spl', INIZIATIVA: 'ini', MODIFICATORE_INIZIATIVA: 'ini', BONUS_INIZIATIVA: 'ini' };
  const SECT = { TRATTI: 'tr', AZIONI: 'act', AZIONI_BONUS: 'ba', REAZIONI: 're', AZIONI_LEGGENDARIE: 'le', DESCRIZIONE: 'd' };
  const avg = d => { let t = 0; for (const m of String(d).replace(/\s+/g, '').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) { const s = m[1] === '-' ? -1 : 1; if (m[3]) t += s * (m[2] === '' ? 1 : +m[2]) * (+m[3] + 1) / 2; else if (m[4]) t += s * +m[4]; } return Math.floor(t); };
  const DMG_RE = /^((?:\s*[+-]?\s*(?:\d*d\d+|\d+))+)\s*(.*)$/i;
  const SAMPLE = `NOME: Lupo d'ossa
FONTE: I miei mostri
TAGLIA: Grande
TIPO: non morto
ALLINEAMENTO: neutrale malvagio
CA: 14 (armatura naturale)
PF: 52 (7d10+14)
VELOCITÀ: 15 m
INIZIATIVA: +2
FOR 17 | DES 14 | COS 15 | INT 3 | SAG 12 | CAR 6
TS: COS +4
ABILITÀ: Percezione +3, Furtività +4
IMMUNITÀ: veleno
IMMUNITÀ CONDIZIONI: avvelenato, spaventato
SENSI: scurovisione 18 m
LINGUE: —
GS: 3
AMBIENTE: foresta, colline

[TRATTI]
Fiuto della tomba | Ha vantaggio alle prove di Saggezza (Percezione) basate sull'olfatto contro le creature ferite.

[AZIONI]
Multiattacco | Il lupo fa due attacchi con il morso.
Morso | +5 | 2d6+3 perforanti | portata 1,5 m, un bersaglio. Se è una creatura, deve riuscire un TS su Forza CD 13 o cade prona.
Ululato gelido (Ricarica 5-6) | TS COS 12 | 4d6 freddo | metà | cono di 4,5 m.

[DESCRIZIONE]
Branchi di questi lupi scheletrici vagano nei boschi dove si è combattuta un'antica battaglia.`;

  /* ---------- lettura del testo ---------- */
  function typeEn(t) {
    const s = low(t);
    for (const [en, it] of Object.entries(C.MTYPE)) { const l = low(it); if (s.startsWith(l)) return en + t.slice(it.length); if (s.startsWith(en)) return t.charAt(0).toLowerCase() + t.slice(1); }
    return t;
  }
  function sizeCode(v) { const s = low(v); for (const [k, it] of Object.entries(C.SIZE)) if (s.startsWith(low(it).slice(0, 4)) || s === k.toLowerCase()) return k; if (/^tiny/.test(s)) return 'T'; if (/^small/.test(s)) return 'S'; if (/^med/.test(s)) return 'M'; if (/^large/.test(s)) return 'L'; if (/^huge/.test(s)) return 'H'; if (/^garg/.test(s)) return 'G'; return 'M'; }
  function action(line) {
    const p = line.split('|').map(x => x.trim()); const name = p[0];
    if (p.length === 1) return null;
    const dmgParts = [], desc = [];
    let half = false;
    const rest = p.slice(2).filter(x => { if (/^met[aà]$/i.test(x)) { half = true; return false; } return true; });
    for (const x of rest) { const m = x.match(DMG_RE); if (m && /\d*d\d+/.test(m[1]) && dmgParts.length < 3 && !desc.length) dmgParts.push([m[1].replace(/\s+/g, ''), m[2].trim()]); else desc.push(x); }
    const dmgTxt = dmgParts.map(([d, t]) => `${avg(d)} (${d}) danni ${t}`.trim()).join(' più ');
    if (/^[+-]?\d+$/.test(p[1])) {
      const b = parseInt(p[1], 10);
      const text = `Attacco: ${b >= 0 ? '+' : ''}${b} a colpire${desc.length ? ', ' + desc.join(' ') : '.'}${dmgTxt ? ` Colpito: ${dmgTxt}.` : ''}`;
      return [name, text.replace(/\.\./g, '.'), dmgParts.map((d, i) => `${name}|${i ? '' : b}|${d[0]}`)];
    }
    const ts = p[1].match(/^TS\s+(\w+)\s+(?:CD\s*)?(\d+)/i);
    if (ts) {
      const st = C.statOf(ts[1]) || ts[1].toUpperCase();
      const text = `TS ${st} CD ${ts[2]}${dmgTxt ? `: ${dmgTxt}${half ? ', metà se riesce' : ''}.` : '.'}${desc.length ? ' ' + desc.join(' ').replace(/^./, c => c.toUpperCase()) : ''}`;
      return [name, text, dmgParts.map(d => `${name}||${d[0]}`)];
    }
    return [name, p.slice(1).join(' | ')];
  }
  function parseOne(block) {
    const m = { ab: [10, 10, 10, 10, 10, 10] }; const warn = []; let sec = '';
    for (const raw of block.split(/\r?\n/)) {
      const line = raw.trim(); if (!line) continue;
      const h = line.match(/^\[(.+)\]$/);
      if (h) { sec = SECT[norm(h[1])] || ''; if (!sec) warn.push(`sezione sconosciuta «${h[1]}»`); continue; }
      if (sec === 'd') { m.d = (m.d ? m.d + '\n' : '') + line; continue; }
      if (sec) {
        const l = line.replace(/^[-•*]\s*/, ''); const arr = m[sec] = m[sec] || [];
        if (sec === 'tr' || !l.includes('|')) {
          if (l.includes('|')) { const i = l.indexOf('|'); arr.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); }
          else if (arr.length) arr[arr.length - 1][1] += '\n' + l; else arr.push(['', l]);
          continue;
        }
        const a = action(l); if (a) arr.push(a); continue;
      }
      const sm = [...line.matchAll(/\b(FOR|DES|COS|INT|SAG|CAR|STR|DEX|CON|WIS|CHA)\b\s*[:=]?\s*(\d{1,2})/gi)];
      if (sm.length >= 3) { sm.forEach(x => { const k = C.ABIL.indexOf(C.statOf(x[1])); if (k >= 0) m.ab[k] = +x[2]; }); continue; }
      const kv = line.match(/^([^:]+):\s*(.*)$/);
      if (!kv) { warn.push(`riga non letta: «${line.slice(0, 50)}»`); continue; }
      const k = KEYS[norm(kv[1])]; const v = kv[2].trim();
      if (!k) { warn.push(`campo sconosciuto «${kv[1]}»`); continue; }
      if (v === '—' || v === '-') continue;
      if (k === 'sz') m.sz = sizeCode(v);
      else if (k === 't') m.t = typeEn(v);
      else if (k === 'ini') { const n = parseInt(v.replace('−', '-'), 10); if (!isNaN(n)) m.ini = n; else warn.push(`iniziativa non valida «${v}»`); }
      else if (k === 'cr') { const c = v.replace(/\s.*$/, '').replace(',', '.'); const ok = C.CR_LIST.includes(c) ? c : c === '0.5' ? '1/2' : c === '0.25' ? '1/4' : c === '0.125' ? '1/8' : ''; if (ok) m.cr = ok; else warn.push(`GS non valido «${v}»`); }
      else if (k === 'sp') m.sp = v.replace(/(\d+(?:[.,]\d+)?)\s*m\b/g, (_, n) => Math.round(parseFloat(n.replace(',', '.')) / 0.3) + ' ft.').replace(/\bvolo\b/i, 'fly').replace(/\bnuoto\b/i, 'swim').replace(/\bscalata\b/i, 'climb').replace(/\bscavo\b/i, 'burrow');
      else m[k] = v;
    }
    if (!m.n) return { error: 'manca il campo NOME' };
    m.s = m.s || 'I miei mostri'; m.sz = m.sz || 'M'; m.t = m.t || 'monstrosity'; m.al = m.al || 'senza allineamento'; m.ac = m.ac || '10'; m.hp = m.hp || '1'; m.sp = m.sp || '30 ft.'; m.cr = m.cr || '';
    if (!m.cr) { const g = C.estimateCR(m); if (g) { m.cr = g; m.cre = 1; warn.push(`GS mancante: stimato ${g} col calcolatore`); } else warn.push('manca il GS e non ci sono PF e CA per stimarlo'); }
    if (!m.act || !m.act.some(a => a[2])) warn.push('nessun attacco con bonus e danni: nella Forgia non avrà armi');
    m.raw = block.trim();
    return { m, warn };
  }

  /* ---------- archivio ---------- */
  const list = () => C.STORE.get(C.PERS_KEY, []) || [];
  function store(arr) { if (!C.STORE.set(C.PERS_KEY, arr)) { C.toast('Non riesco a salvare in questo browser.'); return false; } C.syncCustom(); return true; }
  function importText() {
    const ta = root.querySelector('#pm-text'); const out = root.querySelector('#pm-msg');
    const blocks = ta.value.split(/^\s*-{3,}\s*$/m).map(b => b.trim()).filter(Boolean);
    if (!blocks.length) { out.innerHTML = '<p class="hint">Incolla prima il testo di almeno un mostro.</p>'; return; }
    const arr = list(); const msgs = []; let added = 0, updated = 0;
    blocks.forEach((b, i) => {
      const r = parseOne(b);
      if (r.error) { msgs.push(`Blocco ${i + 1}: ${r.error}.`); return; }
      r.m.id = (editId && blocks.length === 1) ? editId : (arr.find(x => x.n.toLowerCase() === r.m.n.toLowerCase() && x.s === r.m.s) || {}).id || Math.random().toString(36).slice(2, 10);
      const k = arr.findIndex(x => x.id === r.m.id);
      if (k >= 0) { arr[k] = r.m; updated++; } else { arr.push(r.m); added++; }
      r.warn.forEach(w => msgs.push(`${r.m.n}: ${w}.`));
    });
    if (!store(arr)) return;
    out.innerHTML = `<p class="ok">${added ? `${added} ${added === 1 ? 'mostro aggiunto' : 'mostri aggiunti'}` : ''}${added && updated ? ', ' : ''}${updated ? `${updated} ${updated === 1 ? 'aggiornato' : 'aggiornati'}` : ''}${!added && !updated ? 'Nessun mostro importato' : ''}.</p>${msgs.length ? `<ul class="warn-l">${msgs.map(x => `<li>${E(x)}</li>`).join('')}</ul>` : ''}`;
    if (added || updated) { ta.value = ''; setEdit(null); }
    renderList();
  }
  // un file con molti mostri (un manuale intero) diventa un «manuale importato» salvato in IndexedDB
  async function importFile(file) {
    const out = root.querySelector('#pm-msg');
    let text; try { text = await file.text(); } catch (e) { C.toast('Non riesco a leggere il file.'); return; }
    const blocks = text.split(/^\s*-{3,}\s*$/m).map(b => b.trim()).filter(Boolean);
    if (!blocks.length) { C.toast('Nel file non trovo mostri.'); return; }
    if (blocks.length <= 30) { root.querySelector('#pm-text').value = text; setEdit(null); importText(); return; }
    out.innerHTML = `<p class="hint">Leggo ${blocks.length} mostri…</p>`;
    await new Promise(r => setTimeout(r, 30));
    const mons = []; const bad = [];
    blocks.forEach((b, i) => { const r = parseOne(b); if (r.error) bad.push(i + 1); else { r.m.id = 'k' + i.toString(36) + Math.random().toString(36).slice(2, 7); mons.push(r.m); } });
    const name = (mons[0] && mons[0].s && mons[0].s !== 'I miei mostri') ? mons[0].s : file.name.replace(/\.[^.]+$/, '');
    try { await C.PACKS.put(name, mons); } catch (e) { out.innerHTML = '<p class="hint">Questo browser non permette di salvare un manuale così grande.</p>'; return; }
    out.innerHTML = `<p class="ok">«${E(name)}»: ${mons.length} mostri importati${bad.length ? `, ${bad.length} blocchi non letti` : ''}. Li trovi in Mostri, filtrando per fonte.</p>`;
    renderPacks();
  }
  function renderPacks() {
    const box = root.querySelector('#pm-packs'), ps = C.PACKS.list;
    root.querySelector('#pm-packs-box').hidden = !ps.length;
    box.innerHTML = ps.map(p => `<div class="row pm-row" role="group"><span><b>${E(p.name)}</b><small>${p.monsters.length} mostri</small></span><span class="btnrow"><button class="btn small" data-pk="${E(p.name)}">Vedi in Mostri</button><button class="btn small" data-pkx="${E(p.name)}">Elimina</button></span></div>`).join('');
  }
  function setEdit(id) {
    editId = id; root.querySelector('#pm-go').textContent = id ? 'Salva le modifiche' : 'Importa';
    root.querySelector('#pm-cancel').hidden = !id;
  }
  function renderList() {
    const arr = list(); const box = root.querySelector('#pm-list');
    root.querySelector('#pm-count').textContent = arr.length ? `${arr.length} ${arr.length === 1 ? 'mostro' : 'mostri'}` : '';
    box.innerHTML = arr.length ? arr.map(m => `<div class="row pm-row" role="group"><span><b>${E(m.n)}</b><small>${E(C.MTYPE[low(m.t).split(/[\s,(]/)[0]] || m.t)} · GS ${E(m.cr || '—')} · ${E(m.s)}</small></span>
      <span class="btnrow"><button class="btn small" data-v="${E(m.id)}">Scheda</button><button class="btn small" data-e="${E(m.id)}">Modifica</button><button class="btn small" data-f="${E(m.id)}">Forgia</button><button class="btn small" data-o="${E(m.id)}">Ordine</button><button class="btn small" data-x="${E(m.id)}">Elimina</button></span></div>`).join('')
      : '<p class="empty">Ancora nessun mostro. Incolla qui sopra il testo che ti preparo in chat, oppure prova con «Inserisci esempio».</p>';
  }

  /* ---------- montaggio ---------- */
  async function mount(el, comp) {
    C = comp; root = el;
    el.innerHTML = `<div class="view-head"><h2>I miei mostri</h2><p>Mostri tuoi o di altri manuali. Mandami in chat una foto, uno screenshot o la descrizione: ti preparo il testo da incollare qui. Una volta importati compaiono tra i Mostri, negli Incontri e si mandano a Forgia e Ordine.</p></div>
    <div class="pm">
      <section class="panel gen-form"><h3>Importa da testo</h3>
        <textarea id="pm-text" rows="14" placeholder="Incolla qui il testo del mostro. Più mostri insieme vanno separati da una riga con ---" aria-label="Testo del mostro"></textarea>
        <div class="btnrow"><button class="btn primary" id="pm-go">Importa</button><button class="btn" id="pm-cancel" hidden>Annulla modifica</button><button class="btn" id="pm-sample">Inserisci esempio</button><button class="btn" id="pm-help">Formato</button><button class="btn" id="pm-file">Importa da file</button><input type="file" id="pm-fin" accept=".txt,text/plain" hidden></div>
        <div id="pm-msg" aria-live="polite"></div></section>
      <section class="panel" id="pm-packs-box" hidden><h3>Manuali importati</h3><p class="hint">I mostri dei manuali importati da file compaiono in Mostri (filtra per fonte), negli Incontri, nei Party e si mandano alla Forgia e all'Ordine.</p><div class="saved" id="pm-packs"></div></section>
      <section class="panel"><div class="bar2"><h3>Elenco</h3><span class="btnrow"><span class="hint" id="pm-count"></span><button class="btn small" id="pm-copy">Copia tutti (backup)</button></span></div><div class="saved" id="pm-list"></div></section>
    </div>`;
    await C.loadMany(['monsters']).catch(() => {});
    renderList(); C.PACKS.load().then(renderPacks);
    el.querySelector('#pm-fin').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const find = id => (C.DATA.monsters || []).find(m => m.cu && m.id === id);
      if (b.id === 'pm-go') importText();
      else if (b.id === 'pm-file') root.querySelector('#pm-fin').click();
      else if (b.dataset.pk) { location.hash = '#mostri'; C.toast(`In Mostri apri «Altri filtri» e scegli Manuale: ${b.dataset.pk}`); }
      else if (b.dataset.pkx) {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Elimina'; }, 3000); return; }
        C.PACKS.del(b.dataset.pkx).then(() => { renderPacks(); C.toast('Manuale eliminato'); });
      }
      else if (b.id === 'pm-cancel') { setEdit(null); root.querySelector('#pm-text').value = ''; }
      else if (b.id === 'pm-sample') { root.querySelector('#pm-text').value = SAMPLE; setEdit(null); }
      else if (b.id === 'pm-help') C.openDlg('Formato del testo', `<p>Una riga per campo, poi le sezioni tra parentesi quadre. Più mostri si separano con una riga <code>---</code>. I campi che non servono si possono omettere.</p>
        <pre class="fmt">NOME, FONTE, TAGLIA, TIPO, ALLINEAMENTO, CA, PF, VELOCITÀ,
INIZIATIVA (es. +3; se manca vale la Destrezza)
FOR 10 | DES 10 | COS 10 | INT 10 | SAG 10 | CAR 10
TS, ABILITÀ, RESISTENZE, IMMUNITÀ, VULNERABILITÀ,
IMMUNITÀ CONDIZIONI, SENSI, LINGUE, GS, AMBIENTE, INCANTESIMI

[TRATTI]            Nome | descrizione
[AZIONI]            Nome | +5 | 2d6+3 perforanti | descrizione
                    Nome | TS DES 13 | 6d6 fuoco | metà | descrizione
                    Nome | descrizione
[AZIONI BONUS]  [REAZIONI]  [AZIONI LEGGENDARIE]
[DESCRIZIONE]       testo libero</pre>
        <p class="hint">Gli attacchi con bonus e danni diventano armi nella Forgia; quelli con tiro salvezza finiscono nelle note della scheda.</p>`);
      else if (b.id === 'pm-copy') { const arr = list(); if (arr.length) C.copyText(arr.map(m => m.raw).join('\n---\n'), 'Tutti i tuoi mostri'); else C.toast('Nessun mostro da copiare.'); }
      else if (b.dataset.v) { const m = find(b.dataset.v); if (m) C.openDlg(m.n, C.monsterHTML(m).replace(/<h2>.*?<\/h2>/, '')); }
      else if (b.dataset.e) { const m = list().find(x => x.id === b.dataset.e); if (m) { root.querySelector('#pm-text').value = m.raw; setEdit(m.id); root.querySelector('#pm-text').scrollIntoView({ behavior: 'smooth', block: 'center' }); } }
      else if (b.dataset.f) { const m = find(b.dataset.f); if (m) C.addToForgia([C.monsterToChar(m, m.n)]); }
      else if (b.dataset.o) { const m = find(b.dataset.o); if (m) C.addToOrdine([Object.assign({ name: m.n }, C.rollInit(m.ab[1], m.ini))]); }
      else if (b.dataset.x) {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Elimina'; }, 3000); return; }
        const arr = list().filter(x => x.id !== b.dataset.x); if (store(arr)) { if (editId === b.dataset.x) setEdit(null); renderList(); C.toast('Mostro eliminato'); }
      }
    });
  }
  return { mount, refresh: () => { if (root) { renderList(); renderPacks(); } } };
})();
