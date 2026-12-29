/* Party: gruppi di avventurieri, PNG o nemici salvati sul dispositivo */
'use strict';
var PARTY = (function () {
  const KINDS = { pg: 'Avventurieri', png: 'PNG', nemici: 'Nemici' };
  const SRC = { mostro: 'bestiario', forgia: 'scheda della Forgia', scheda: 'scheda del personaggio', png: 'PNG salvato', rapido: 'inserito a mano', incontro: 'dal calcolatore' };
  let C, root, S, M = [], q = '', qDeb;

  /* ---------- utilità ---------- */
  const E = s => C.esc(s);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const mod = v => Math.floor(((+v || 0) - 10) / 2);
  const sgn = n => (n >= 0 ? '+' : '') + n;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtN = n => Math.round(n).toLocaleString('it-IT');
  const load = () => { S = C.partyStore(); if (!Array.isArray(S.folders)) S.folders = []; if (!S.closed) S.closed = {}; S.parties.forEach(p => { if (p.folder && !S.folders.includes(p.folder)) S.folders.push(p.folder); }); };
  const save = () => C.partySave(S);
  const cur = () => S.parties.find(p => p.id === S.cur) || null;
  const blank = (kind, folder) => ({ folder: folder || '', id: uid(), name: `${KINDS[kind]} ${S.parties.filter(p => p.kind === kind).length + 1}`, kind, notes: '', sameInit: true, members: [] });
  function acOf(c) {
    if (c.acMode !== 'auto' && String(c.acMode).trim() !== '' && !isNaN(+c.acMode)) return +c.acMode;
    const dex = mod(c.stats.DES); let base = null; const eq = (c.armors || []).filter(a => a.equipped !== false);
    for (const a of eq) if (['leggera', 'media', 'pesante'].includes(a.kind)) { const v = a.kind === 'leggera' ? a.ac + dex : a.kind === 'media' ? a.ac + Math.min(dex, 2) : a.ac; if (base === null || v > base) base = v; }
    if (base === null) base = 10 + dex;
    for (const a of eq) if (a.kind === 'scudo' || a.kind === 'bonus') base += a.ac;
    return base;
  }
  const typeFor = kind => kind === 'pg' ? 'PG' : kind === 'png' ? 'PNG' : null;
  function member(c, src, extra) {
    return Object.assign({ id: uid(), name: c.name, src, q: 1, c: JSON.parse(JSON.stringify(c)) }, extra || {});
  }
  // copie numerate di un membro: «Goblin 1», «Goblin 2»…
  function expand(p) {
    const out = [];
    for (const m of p.members) for (let j = 0; j < (m.q || 1); j++) out.push({ m, j, name: m.q > 1 ? `${m.name} ${j + 1}` : m.name });
    return out;
  }
  // iniziativa per ogni copia; le copie dello stesso membro condividono il tiro se richiesto
  function rolls(p) {
    const same = {};
    return expand(p).map(x => {
      const r = p.sameInit && x.m.q > 1 ? (same[x.m.id] = same[x.m.id] || C.rollInit(x.m.c.stats.DES, x.m.c.iniz)) : C.rollInit(x.m.c.stats.DES, x.m.c.iniz);
      return Object.assign({}, x, { r });
    });
  }

  /* ---------- fonti per i membri ---------- */
  const forgiaChars = () => { const F = C.STORE.get('forgia-scontri-v1', null); return F && Array.isArray(F.chars) ? F.chars : []; };
  const sheets = () => { const s = C.STORE.get('compendio-schede-v1', null); return s && Array.isArray(s.sheets) ? s.sheets : []; };
  const npcs = () => C.STORE.get('compendio-png-salvati', []) || [];
  function sheetToChar(sh) {
    const lvl = clamp(+sh.lvl || 1, 1, 20), pb = 2 + Math.floor((lvl - 1) / 4), ab = Object.assign({ FOR: 10, DES: 10, COS: 10, INT: 10, SAG: 10, CAR: 10 }, sh.abil || {});
    const c = C.blankChar({ name: sh.name || 'Personaggio', type: 'PG', cls: `${sh.cls ? C.clsIt(sh.cls) : ''} ${lvl}${sh.sub ? ' (' + sh.sub + ')' : ''}`.trim(), race: sh.species ? C.raceIt(sh.species) : '',
      hp: +sh.hp || +sh.hpMax || 1, hpMax: +sh.hpMax || 1, acMode: String(+sh.ac || 10), prof: pb, speed: sh.speed || '9 m', stats: ab,
      saves: Object.keys(sh.saves || {}).filter(k => sh.saves[k]), castStat: sh.castStat || '' });
    c.weapons = (sh.attacks || []).filter(a => a.name && a.dmg).map(a => ({ id: uid(), name: a.name, stat: a.stat || 'FOR', fixed: null, dmg: a.dmg, dtype: a.dtype || '', prof: !!a.prof, magic: +a.magic || 0 }));
    for (let L = 1; L <= 9; L++) if (sh.slots && sh.slots[L] && +sh.slots[L].t > 0) c.slots[L] = +sh.slots[L].t;
    return c;
  }
  // miglior attacco di una scheda, per il calcolatore di difficoltà
  function bestAttack(c) {
    let atk = 3, dpr = 0;
    const avg = e => { let t = 0; for (const m of String(e || '').replace(/\s+/g, '').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) { const g = m[1] === '-' ? -1 : 1; if (m[3]) t += g * (m[2] === '' ? 1 : +m[2]) * (+m[3] + 1) / 2; else if (m[4]) t += g * +m[4]; } return t; };
    for (const w of (c.weapons || [])) {
      const sm = w.stat ? mod(c.stats[w.stat]) : 0, b = w.fixed != null ? w.fixed : sm + (w.prof ? (+c.prof || 2) : 0) + (w.magic || 0);
      const d = avg(w.dmg) + (w.fixed != null ? 0 : sm + (w.magic || 0)); if (d > dpr) { dpr = d; atk = b; }
    }
    const n = /multiattacco/i.test(c.notes || '') ? 2 : 1;
    return { atk, dpr: Math.round(dpr * n) };
  }

  /* ---------- disegno ---------- */
  function rowHTML(p) {
    const n = p.members.reduce((s, m) => s + (m.q || 1), 0);
    return `<button class="row" data-open="${E(p.id)}" aria-current="${p.id === S.cur}"><span><b>${E(p.name)}</b><small>${n} ${n === 1 ? 'membro' : 'membri'}</small></span><span class="badge">${KINDS[p.kind]}</span></button>`;
  }
  const SORTS = { nuovi: 'Più recenti prima', vecchi: 'Più vecchi prima', az: 'Nome A → Z', za: 'Nome Z → A', tipo: 'Tipo', membri: 'Numero di membri', pe: 'PE (dal più alto)' };
  const sortKey = () => SORTS[S.sort] ? S.sort : 'az';
  const xpOf = p => p.members.reduce((t, m) => t + (m.cr ? (C.XP[m.cr] || 0) : 0) * (m.q || 1), 0);
  const nOf = p => p.members.reduce((t, m) => t + (m.q || 1), 0);
  function sorted(list) {
    const cmp = (a, b) => a.name.localeCompare(b.name, 'it', { sensitivity: 'base', numeric: true }), T = { pg: 0, png: 1, nemici: 2 };
    const idx = p => S.parties.indexOf(p);
    const f = { nuovi: (a, b) => idx(a) - idx(b), vecchi: (a, b) => idx(b) - idx(a), az: cmp, za: (a, b) => cmp(b, a),
      tipo: (a, b) => T[a.kind] - T[b.kind] || cmp(a, b), membri: (a, b) => nOf(b) - nOf(a) || cmp(a, b), pe: (a, b) => xpOf(b) - xpOf(a) || cmp(a, b) }[sortKey()];
    return list.slice().sort(f);
  }
  function listHTML() {
    const loose = sorted(S.parties.filter(p => !p.folder || !S.folders.includes(p.folder)));
    const folders = S.folders.map((f, i) => {
      const ps = sorted(S.parties.filter(p => p.folder === f));
      return `<details class="pa-fold" data-fold="${i}" ${S.closed[f] ? '' : 'open'}><summary><span class="pa-fname">${E(f)}</span><small>${ps.length} party</small></summary>
        <div class="saved">${ps.map(rowHTML).join('') || '<p class="hint">Cartella vuota: scegli questa cartella nel party che vuoi metterci.</p>'}</div>
        <div class="btnrow pa-fbtn"><button class="btn small" data-newin="${i}">Nuovo party qui</button><button class="btn small" data-fren="${i}">Rinomina</button><button class="btn small" data-fdel="${i}">Elimina cartella</button></div></details>`;
    }).join('');
    if (!S.parties.length && !S.folders.length) return '<p class="empty">Nessun party salvato. Creane uno qui sopra.</p>';
    const bar = S.parties.length > 1 ? `<label class="f pa-sort">Ordina i party<select id="pa-sort">${Object.entries(SORTS).map(([k, l]) => `<option value="${k}" ${k === sortKey() ? 'selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
    return bar + folders + (loose.length ? `<h4>${S.folders.length ? 'Senza cartella' : 'Party'}</h4><div class="saved">${loose.map(rowHTML).join('')}</div>` : '');
  }
  function editorHTML(p) {
    if (!p) return '<div class="panel"><p class="empty">Scegli un party dall\'elenco o creane uno nuovo.</p></div>';
    const all = expand(p), hp = all.reduce((s, x) => s + (+x.m.c.hpMax || 0), 0);
    const ac = all.length ? all.reduce((s, x) => s + acOf(x.m.c), 0) / all.length : 0;
    const xp = all.reduce((s, x) => s + (x.m.cr ? (C.XP[x.m.cr] || 0) : 0), 0);
    const lv = p.kind !== 'nemici' && all.length ? all.reduce((s, x) => { const m = String(x.m.c.cls || '').match(/(\d+)(?!.*\d)/); return s + (m ? +m[1] : 1); }, 0) / all.length : 0;
    const fc = forgiaChars(), sh = sheets(), np = npcs();
    return `<div class="panel pa-ed">
      <div class="two gen-form"><label class="f">Nome del party<input type="text" id="pa-name" maxlength="60" value="${E(p.name)}"></label>
        <label class="f">Cartella<select id="pa-folder"><option value="">Nessuna cartella</option>${S.folders.map(f => `<option value="${E(f)}" ${f === p.folder ? 'selected' : ''}>${E(f)}</option>`).join('')}</select></label>
        <label class="f">Tipo<select id="pa-kind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}" ${k === p.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="tiles"><div><b>${all.length}</b><span>membri</span></div><div><b>${fmtN(hp)}</b><span>PF totali</span></div><div><b>${all.length ? ac.toFixed(1).replace('.', ',') : '—'}</b><span>CA media</span></div>
        ${p.kind === 'nemici' ? `<div><b>${fmtN(xp)}</b><span>PE (senza moltiplicatori)</span></div>` : `<div><b>${lv ? lv.toFixed(1).replace('.', ',') : '—'}</b><span>livello medio</span></div>`}</div>
      ${p.members.length ? `<div class="scroll"><table class="pt"><thead><tr><th>Membro</th><th>CA</th><th>PF</th><th>DES</th>${p.kind === 'nemici' ? '<th>GS</th>' : ''}<th>Quanti</th><th></th></tr></thead><tbody>
        ${p.members.map((m, k) => `<tr><td><input type="text" class="pa-nm" data-nm="${k}" maxlength="60" value="${E(m.name)}" aria-label="Nome"><small>${E([m.c.race, m.c.cls].filter(Boolean).join(' · ') || SRC[m.src] || '')}</small></td>
          <td class="n">${acOf(m.c)}</td><td class="n">${E(m.c.hpMax)}</td><td class="n">${sgn(mod(m.c.stats.DES))}</td>${p.kind === 'nemici' ? `<td class="n">${E(m.cr || '—')}</td>` : ''}
          <td><span class="qty"><button class="mini" data-q="${k}:-1" aria-label="Uno in meno">−</button><b>${m.q || 1}</b><button class="mini" data-q="${k}:1" aria-label="Uno in più">+</button></span></td>
          <td><button class="mini" data-rm="${k}" aria-label="Togli ${E(m.name)}">×</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">Il party è vuoto: aggiungi i membri qui sotto.</p>'}

      <h4>Aggiungi membri</h4>
      <div class="pa-add">
        <div><label class="f" for="pa-q">Dal bestiario</label><input type="search" id="pa-q" placeholder="Cerca un mostro, es. goblin, bandito…" autocomplete="off" value="${E(q)}"><div class="pick" id="pa-pick"></div></div>
        <div class="gen-form">
          <label class="f">Dalle tue schede<select id="pa-from"><option value="">—</option>
            ${fc.length ? `<optgroup label="Schede della Forgia">${fc.map(c => `<option value="f:${E(c.id)}">${E(c.name)} · ${E(c.type)}</option>`).join('')}</optgroup>` : ''}
            ${sh.length ? `<optgroup label="Schede del personaggio">${sh.map(s => `<option value="s:${E(s.id)}">${E(s.name || 'Senza nome')}</option>`).join('')}</optgroup>` : ''}
            ${np.length ? `<optgroup label="PNG salvati">${np.map((n, i) => `<option value="n:${i}">${E(n.name)} · ${E(n.clsLabel)} ${E(n.lvl)}</option>`).join('')}</optgroup>` : ''}
          </select></label>
          <button class="btn small" id="pa-addfrom">Aggiungi la scheda scelta</button>
          ${fc.length + sh.length + np.length ? '' : '<p class="hint">Qui compaiono le schede della Forgia, le schede del personaggio e i PNG salvati.</p>'}
        </div>
        <details class="more"><summary><span>Inserisci a mano</span></summary><div class="gen-form">
          <label class="f">Nome<input type="text" id="pa-rn" maxlength="60" placeholder="es. Capitano delle guardie"></label>
          <div class="two"><label class="f">Punti ferita<input type="number" id="pa-rhp" min="1" value="20"></label><label class="f">Classe armatura<input type="number" id="pa-rac" min="1" value="13"></label></div>
          <div class="two"><label class="f">Destrezza<input type="number" id="pa-rdex" min="1" max="30" value="12"></label><label class="f">Bonus d'attacco<input type="number" id="pa-ratk" value="4"></label></div>
          <div class="two"><label class="f">Danni dell'attacco<input type="text" id="pa-rdmg" value="1d8+2"></label>${p.kind === 'nemici' ? `<label class="f">GS<select id="pa-rcr">${C.CR_LIST.map(c => `<option ${c === '1' ? 'selected' : ''}>${c}</option>`).join('')}</select></label>` : `<label class="f">Livello<input type="number" id="pa-rlv" min="1" max="20" value="3"></label>`}</div>
          <button class="btn small" id="pa-addraw">Aggiungi</button></div></details>
      </div>

      <h4>Usa il party</h4>
      <label class="chk"><input type="checkbox" id="pa-same" ${p.sameInit ? 'checked' : ''}> Stessa iniziativa per le copie dello stesso membro</label>
      <div class="pa-use">
        <div class="btnrow"><button class="btn primary" id="pa-ordine">Aggiungi all'Ordine con iniziativa tirata</button></div>
        <div class="btnrow"><label class="f">Squadra nel simulatore<select id="pa-team"><option value="A" ${p.kind !== 'nemici' ? 'selected' : ''}>Gruppo</option><option value="B" ${p.kind === 'nemici' ? 'selected' : ''}>Avversari</option></select></label><button class="btn" id="pa-forgia">Aggiungi al simulatore</button></div>
        <div class="btnrow">${p.kind === 'nemici' ? '<button class="btn" id="pa-inc">Apri nel calcolatore come incontro</button>' : '<button class="btn" id="pa-inc">Usa nel calcolatore come party</button>'}</div>
      </div>
      <p class="hint">Ordine e simulatore ricevono ogni membro con il d20 già tirato e la sua Destrezza; nel simulatore «Tira iniziativa» tiene questi valori e tira solo per gli altri.</p>
      <label class="f">Note<textarea id="pa-notes" rows="3" maxlength="4000" placeholder="Tattiche, bottino, dove si trovano…">${E(p.notes || '')}</textarea></label>
      <div class="btnrow pa-foot"><button class="btn small" id="pa-dup">Duplica</button><button class="btn small" id="pa-del">Elimina party</button></div>
    </div>`;
  }
  function draw() {
    root.querySelector('#pa-list').innerHTML = listHTML();
    root.querySelector('#pa-ed').innerHTML = editorHTML(cur());
    if (q) search();
  }
  function search() {
    const pick = root.querySelector('#pa-pick'); if (!pick) return;
    const t = q.trim().toLowerCase(); if (t.length < 2) { pick.innerHTML = ''; return; }
    const res = M.filter(m => C.okGroup(m.g) && m.n.toLowerCase().includes(t)).sort((a, b) => (a.n.toLowerCase().startsWith(t) ? 0 : 1) - (b.n.toLowerCase().startsWith(t) ? 0 : 1) || a.n.localeCompare(b.n)).slice(0, 8);
    pick.innerHTML = res.length ? res.map(m => `<button class="card" data-add="${M.indexOf(m)}"><span><b>${E(m.n)}</b><small>GS ${E(m.cr || '—')} · CA ${E(parseInt(m.ac, 10) || '—')} · PF ${E(parseInt(m.hp, 10) || '—')}</small></span><span class="badge">Aggiungi</span></button>`).join('') : '<p class="hint">Nessun mostro con questo nome.</p>';
  }

  /* ---------- azioni ---------- */
  function addMember(m) {
    const p = cur(); if (!p) return;
    const ex = p.members.find(x => x.src === m.src && x.name === m.name && (x.mn || '') === (m.mn || ''));
    if (ex) ex.q = (ex.q || 1) + 1; else p.members.push(m);
    save(); draw(); C.toast(`${m.name} aggiunto a «${p.name}»`);
  }
  function toOrdine(p) {
    const out = rolls(p).map(x => ({ name: x.name, value: x.r.value, txt: x.r.txt }));
    if (!out.length) { C.toast('Il party è vuoto.'); return; }
    C.addToOrdine(out);
  }
  function toForgia(p, team) {
    const list = rolls(p).map(x => { const c = JSON.parse(JSON.stringify(x.m.c)); if (!c.type) c.type = typeFor(p.kind) || 'Mostro'; return { c, name: x.name, init: x.r.value, team }; });
    if (!list.length) { C.toast('Il party è vuoto.'); return; }
    if (C.addToCombat(list)) C.toast(`${list.length} combattenti nel simulatore della Forgia, squadra ${team === 'A' ? 'Gruppo' : 'Avversari'}, con l'iniziativa già tirata`);
  }
  function toIncontri(p) {
    const K = 'compendio-incontri-v1', st = Object.assign({ enc: [], lv: {}, off: {} }, C.STORE.get(K, {}));
    if (p.kind === 'nemici') {
      st.enc = p.members.map(m => {
        if (m.mn) return { mn: m.mn, q: m.q || 1 };
        const b = bestAttack(m.c);
        return { custom: true, n: m.name, cr: m.cr || '0', hp: +m.c.hpMax || 1, ac: acOf(m.c), dpr: b.dpr, atk: b.atk, dex: +m.c.stats.DES || 10, ini: m.c.iniz, q: m.q || 1 };
      });
      C.STORE.set(K, st); location.hash = '#incontri'; C.toast(`«${p.name}» caricato come incontro`);
    } else {
      st.src = 'party:' + p.id; C.STORE.set(K, st); location.hash = '#incontri'; C.toast(`«${p.name}» usato come party nel calcolatore`);
    }
  }

  /* ---------- importazione da testo ---------- */
  const RULES = `FORMATO PARTY DEL COMPENDIO (sezione Party)
Ogni party comincia con una riga PARTY. Puoi scriverne quanti vuoi uno dopo l'altro.

PARTY: nome del party
TIPO: avventurieri | png | nemici   (se manca: nemici)
CARTELLA: nome della cartella   (facoltativo; scritta prima dei mostri vale per questo party, e comunque per tutti quelli che seguono, finché non ne scrivi un'altra; "CARTELLA:" vuota = nessuna cartella)
NOTE: testo libero (facoltativo; più righe NOTE si sommano)
<quantità> <nome del mostro>   (una riga per mostro, es. "8 Ghoul")

I mostri si scrivono con il nome inglese esatto del bestiario del compendio (es. Ghast, Wight, Vampiric Mist, "Ghoul, Darakhul"). Se manca la quantità vale 1.
Un membro fuori dal bestiario si scrive: <quantità> <nome> | PF <n> | CA <n> | DES <n> | GS <valore> | ATT <bonus> <danni>
es. "2 Guardia della nebbia | PF 30 | CA 14 | DES 12 | GS 2 | ATT +5 1d8+3". Tutte le voci dopo il nome sono facoltative.
Le righe vuote e quelle che cominciano con # vengono ignorate.`;
  const KIND_OF = { avventurieri: 'pg', pg: 'pg', png: 'png', nemici: 'nemici', mostri: 'nemici' };
  function parseParties(txt) {
    const out = [], miss = []; let p = null, folder = '';
    const byName = {}; M.forEach(m => { const k = m.n.toLowerCase(); if (!byName[k] || (byName[k].g !== 'uff' && m.g === 'uff')) byName[k] = m; });
    for (const raw of String(txt || '').replace(/\r/g, '').split('\n')) {
      const line = raw.trim(); if (!line || line[0] === '#') continue;
      let m = /^PARTY\s*:\s*(.+)$/i.exec(line);
      if (m) { p = { id: uid(), name: m[1].trim().slice(0, 60), kind: 'nemici', folder, notes: '', sameInit: true, members: [] }; out.push(p); continue; }
      if ((m = /^CARTELLA\s*:\s*(.*)$/i.exec(line))) { folder = m[1].trim().slice(0, 40); if (p && !p.members.length) p.folder = folder; continue; }
      if (!p) continue;
      if ((m = /^TIPO\s*:\s*(\S+)/i.exec(line))) { p.kind = KIND_OF[m[1].toLowerCase()] || 'nemici'; continue; }
      if ((m = /^NOTE\s*:\s*(.*)$/i.exec(line))) { p.notes = (p.notes ? p.notes + '\n' : '') + m[1]; continue; }
      const parts = line.split('|').map(x => x.trim()); m = /^(?:(\d+)\s*[x×]?\s+)?(.+)$/i.exec(parts[0]);
      const qn = clamp(+(m[1] || 1), 1, 30), name = m[2].trim().replace(/^"|"$/g, '');
      if (parts.length === 1) {
        const mo = byName[name.toLowerCase()];
        if (!mo) { miss.push(name); continue; }
        const ex = p.members.find(x => x.mn === mo.n); if (ex) { ex.q = clamp(ex.q + qn, 1, 30); continue; }
        p.members.push(member(C.monsterToChar(mo), 'mostro', { mn: mo.n, cr: mo.cr || '', q: qn }));
      } else {
        const v = {}; parts.slice(1).forEach(x => { const k = /^(PF|CA|DES|GS|ATT)\s+(.+)$/i.exec(x); if (k) v[k[1].toUpperCase()] = k[2].trim(); });
        const c = C.blankChar({ name, type: typeFor(p.kind) || 'Mostro', hp: Math.max(1, parseInt(v.PF, 10) || 10), acMode: String(Math.max(1, parseInt(v.CA, 10) || 12)), stats: { FOR: 10, DES: clamp(parseInt(v.DES, 10) || 10, 1, 30), COS: 10, INT: 10, SAG: 10, CAR: 10 } });
        c.hpMax = c.hp;
        const a = v.ATT && /^([+-]?\d+)\s+(\S+)/.exec(v.ATT); if (a) c.weapons.push({ id: uid(), name: 'Attacco', stat: '', fixed: +a[1], dmg: a[2], dtype: '', prof: true, magic: 0 });
        const cr = v.GS && C.CR_LIST.includes(v.GS) ? v.GS : '';
        p.members.push(member(c, 'rapido', Object.assign({ q: qn }, cr ? { cr } : {})));
      }
    }
    return { parties: out, miss };
  }

  /* ---------- montaggio ---------- */
  async function mount(el, comp) {
    C = comp; root = el; load();
    el.innerHTML = '<div class="view-head"><h2>Party</h2></div><p class="loading">Caricamento del bestiario…</p>';
    try { M = (await C.loadMany(['monsters'], el.querySelector('.loading')))[0]; } catch (e) { el.querySelector('.loading').textContent = 'Non riesco a caricare il bestiario.'; return; }
    el.innerHTML = `<div class="view-head"><h2>Party</h2><p>Crea gruppi di avventurieri, di PNG o di nemici e salvali su questo dispositivo. Poi mandali all'Ordine o al simulatore della Forgia con l'iniziativa già tirata, o usali nel calcolatore degli incontri.</p></div>
      <div class="gen"><div><div class="panel gen-form"><h3>I tuoi party</h3>
        <div class="two"><label class="f">Nuovo party<select id="pa-newkind">${Object.entries(KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label><button class="btn primary pa-new" id="pa-new">Crea</button></div>
        <div class="two"><label class="f">Nuova cartella<input type="text" id="pa-fnew" maxlength="40" placeholder="es. Sotterranei"></label><button class="btn pa-new" id="pa-fadd">Crea cartella</button></div>
        <div id="pa-list"></div></div>
        <details class="panel more"><summary><span>Importa party da testo</span></summary><div class="gen-form">
          <p class="hint">Incolla il testo dei party che ti ha scritto Claude: ogni party diventa un party salvato. Puoi incollarne quanti vuoi insieme. Un party con lo stesso nome di uno già salvato lo sostituisce.</p>
          <label class="f">Testo<textarea id="pa-txt" rows="7" spellcheck="false" placeholder="PARTY: Mostri 1&#10;TIPO: nemici&#10;8 Ghoul&#10;3 Ghast"></textarea></label>
          <div class="btnrow"><button class="btn small primary" id="pa-imp">Importa</button><button class="btn small" id="pa-rules">Copia le regole del formato</button></div>
        </div></details></div>
      <div id="pa-ed"></div></div>`;
    draw();
    el.addEventListener('input', e => {
      const t = e.target, p = cur();
      if (t.id === 'pa-q') { q = t.value; clearTimeout(qDeb); qDeb = setTimeout(search, 150); }
      else if (!p) return;
      else if (t.id === 'pa-name') { p.name = t.value.slice(0, 60) || 'Party'; save(); root.querySelector('#pa-list').innerHTML = listHTML(); }
      else if (t.id === 'pa-notes') { p.notes = t.value.slice(0, 4000); save(); }
      else if (t.dataset.nm) { const m = p.members[+t.dataset.nm]; if (m) { m.name = t.value.slice(0, 60) || m.c.name; m.c.name = m.name; save(); } }
    });
    el.addEventListener('toggle', e => {
      const d = e.target; if (!d.dataset || d.dataset.fold == null) return; const f = S.folders[+d.dataset.fold]; if (f == null) return;
      if (d.open) delete S.closed[f]; else S.closed[f] = true; save();
    }, true);
    el.addEventListener('change', e => {
      const t = e.target, p = cur();
      if (t.id === 'pa-sort') { S.sort = t.value; save(); root.querySelector('#pa-list').innerHTML = listHTML(); return; }
      if (!p) return;
      if (t.id === 'pa-kind') { p.kind = t.value; save(); draw(); }
      else if (t.id === 'pa-folder') { p.folder = t.value; if (p.folder) delete S.closed[p.folder]; save(); draw(); }
      else if (t.id === 'pa-same') { p.sameInit = t.checked; save(); }
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || !root.contains(b)) return;
      const p = cur();
      if (b.id === 'pa-new') { const np = blank(root.querySelector('#pa-newkind').value); S.parties.unshift(np); S.cur = np.id; save(); draw(); root.querySelector('#pa-ed').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (b.id === 'pa-imp') {
        const ta = root.querySelector('#pa-txt'), r = parseParties(ta.value);
        if (!r.parties.length) { C.toast('Non trovo nessuna riga «PARTY: nome».'); return; }
        const names = new Set(r.parties.map(x => x.name.toLowerCase())), before = S.parties.length;
        S.parties = S.parties.filter(x => !names.has(x.name.toLowerCase())); const rep = before - S.parties.length;
        r.parties.forEach(x => { if (x.folder && !S.folders.some(f => f === x.folder)) S.folders.push(x.folder); });
        S.parties.unshift(...r.parties); S.cur = r.parties[0].id; save(); draw(); ta.value = '';
        C.toast(`${r.parties.length} party importati` + (rep ? ` (${rep} con lo stesso nome sostituiti)` : '') + (r.miss.length ? `. Non trovati nel bestiario: ${[...new Set(r.miss)].slice(0, 6).join(', ')}` : ''));
        return;
      }
      if (b.id === 'pa-rules') {
        const ta = root.querySelector('#pa-txt');
        const fb = () => { if (!ta.value.trim()) { ta.value = RULES; ta.focus(); ta.select(); C.toast('Non posso copiare da qui: ho messo le regole nel riquadro.'); } else C.toast('Non posso copiare da qui: svuota il riquadro e riprova.'); };
        try { navigator.clipboard.writeText(RULES).then(() => C.toast('Regole copiate: incollale nella chat con Claude.'), fb); } catch (e) { fb(); }
        return;
      }
      if (b.id === 'pa-fadd') {
        const inp = root.querySelector('#pa-fnew'), f = inp.value.trim().slice(0, 40);
        if (!f) { C.toast('Scrivi il nome della cartella.'); return; }
        if (S.folders.some(x => x.toLowerCase() === f.toLowerCase())) { C.toast('Esiste già una cartella con questo nome.'); return; }
        S.folders.push(f); inp.value = ''; save(); draw(); C.toast(`Cartella «${f}» creata`); return;
      }
      if (b.dataset.newin != null) { const np = blank(root.querySelector('#pa-newkind').value, S.folders[+b.dataset.newin]); S.parties.unshift(np); S.cur = np.id; save(); draw(); root.querySelector('#pa-ed').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (b.dataset.fren != null) {
        const f = S.folders[+b.dataset.fren];
        C.openDlg('Rinomina cartella', `<div class="gen-form"><label class="f">Nome<input type="text" id="pa-frn" maxlength="40" value="${E(f)}"></label><div class="btnrow"><button class="btn primary" id="pa-frn-ok" data-i="${+b.dataset.fren}">Salva</button></div></div>`);
        return;
      }
      if (b.dataset.fdel != null) {
        const i = +b.dataset.fdel, f = S.folders[i];
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma: i party restano'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Elimina cartella'; } }, 3000); return; }
        S.folders.splice(i, 1); S.parties.forEach(p => { if (p.folder === f) p.folder = ''; }); delete S.closed[f]; save(); draw(); C.toast(`Cartella «${f}» eliminata: i suoi party sono in «Senza cartella»`); return;
      }
      if (b.dataset.open) { S.cur = b.dataset.open; save(); draw(); if (matchMedia('(max-width: 899px)').matches) root.querySelector('#pa-ed').scrollIntoView({ behavior: 'smooth' }); return; }
      if (!p) return;
      if (b.dataset.add) { const m = M[+b.dataset.add]; addMember(member(C.monsterToChar(m), 'mostro', { mn: m.n, cr: m.cr || '' })); q = ''; const s = root.querySelector('#pa-q'); if (s) s.value = ''; root.querySelector('#pa-pick').innerHTML = ''; }
      else if (b.dataset.q) { const [k, d] = b.dataset.q.split(':').map(Number); const m = p.members[k]; m.q = clamp((m.q || 1) + d, 1, 30); save(); draw(); }
      else if (b.dataset.rm) { p.members.splice(+b.dataset.rm, 1); save(); draw(); }
      else if (b.id === 'pa-addfrom') {
        const v = root.querySelector('#pa-from').value; if (!v) { C.toast('Scegli prima una scheda.'); return; }
        const [k, id] = [v[0], v.slice(2)];
        if (k === 'f') { const c = forgiaChars().find(x => x.id === id); if (c) addMember(member(c, 'forgia')); }
        else if (k === 's') { const s = sheets().find(x => x.id === id); if (s) addMember(member(sheetToChar(s), 'scheda')); }
        else if (k === 'n') { const n = npcs()[+id]; if (n) addMember(member(C.npcToChar(n), 'png')); }
      }
      else if (b.id === 'pa-addraw') {
        const g = id => root.querySelector(id), name = g('#pa-rn').value.trim() || 'Senza nome', dex = clamp(+g('#pa-rdex').value || 10, 1, 30), atk = parseInt(g('#pa-ratk').value, 10) || 0;
        const c = C.blankChar({ name, type: typeFor(p.kind) || 'Mostro', hp: Math.max(1, +g('#pa-rhp').value || 1), acMode: String(Math.max(1, +g('#pa-rac').value || 10)), stats: { FOR: 10, DES: dex, COS: 10, INT: 10, SAG: 10, CAR: 10 } });
        c.hpMax = c.hp; if (p.kind !== 'nemici') c.cls = `Livello ${clamp(+g('#pa-rlv').value || 1, 1, 20)}`;
        const dmg = g('#pa-rdmg').value.replace(/\s+/g, ''); if (dmg) c.weapons.push({ id: uid(), name: 'Attacco', stat: '', fixed: atk, dmg, dtype: '', prof: true, magic: 0 });
        addMember(member(c, 'rapido', p.kind === 'nemici' ? { cr: g('#pa-rcr').value } : {}));
      }
      else if (b.id === 'pa-ordine') toOrdine(p);
      else if (b.id === 'pa-forgia') toForgia(p, root.querySelector('#pa-team').value);
      else if (b.id === 'pa-inc') { if (!p.members.length) { C.toast('Il party è vuoto.'); return; } toIncontri(p); }
      else if (b.id === 'pa-dup') { const d = JSON.parse(JSON.stringify(p)); d.id = uid(); d.name = p.name + ' (copia)'; S.parties.unshift(d); S.cur = d.id; save(); draw(); C.toast('Party duplicato'); }
      else if (b.id === 'pa-del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma eliminazione'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Elimina party'; } }, 3000); return; }
        S.parties = S.parties.filter(x => x.id !== p.id); S.cur = S.parties[0] ? S.parties[0].id : null; save(); draw(); C.toast(`«${p.name}» eliminato`);
      }
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#pa-frn-ok'); if (!b || !S) return;
    const i = +b.dataset.i, old = S.folders[i], f = (document.getElementById('pa-frn').value || '').trim().slice(0, 40);
    if (old == null || !f) return;
    if (f !== old && S.folders.some(x => x.toLowerCase() === f.toLowerCase())) { C.toast('Esiste già una cartella con questo nome.'); return; }
    S.folders[i] = f; S.parties.forEach(p => { if (p.folder === old) p.folder = f; }); if (S.closed[old]) { delete S.closed[old]; S.closed[f] = true; }
    save(); draw(); const d = b.closest('dialog'); if (d) d.close(); C.toast('Cartella rinominata');
  });
  return { mount, refresh: () => { if (root && M.length) { load(); draw(); } } };
})();
