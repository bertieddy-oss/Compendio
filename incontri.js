/* Incontri: forza del party, difficoltà dell'incontro, GS di un mostro */
'use strict';
var INCONTRI = (function () {
  const KEY = 'compendio-incontri-v1', FORGIA = 'forgia-scontri-v1';
  // Budget di PE per personaggio (regole 2024): bassa, moderata, alta
  const B24 = [0, [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100],
    [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];
  // Soglie per personaggio (regole 2014): facile, media, difficile, letale
  const B14 = [0, [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
    [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
  const MULT = [1, 1.5, 2, 2.5, 3, 4, 5];
  // Statistiche attese per GS (Guida del DM 2014): GS, CA, PF max, bonus attacco, danni/round max, CD
  const CRT = [['0', 13, 6, 3, 1, 13], ['1/8', 13, 35, 3, 3, 13], ['1/4', 13, 49, 3, 5, 13], ['1/2', 13, 70, 3, 8, 13], ['1', 13, 85, 3, 14, 13], ['2', 13, 100, 3, 20, 13], ['3', 13, 115, 4, 26, 13], ['4', 14, 130, 5, 32, 14], ['5', 15, 145, 6, 38, 15],
    ['6', 15, 160, 6, 44, 15], ['7', 15, 175, 6, 50, 15], ['8', 16, 190, 7, 56, 16], ['9', 16, 205, 7, 62, 16], ['10', 17, 220, 7, 68, 16], ['11', 17, 235, 8, 74, 17], ['12', 17, 250, 8, 80, 17], ['13', 18, 265, 8, 86, 18], ['14', 18, 280, 8, 92, 18],
    ['15', 18, 295, 8, 98, 18], ['16', 18, 310, 9, 104, 18], ['17', 19, 325, 10, 110, 19], ['18', 19, 340, 10, 116, 19], ['19', 19, 355, 10, 122, 19], ['20', 19, 400, 10, 140, 19], ['21', 19, 445, 11, 158, 20], ['22', 19, 490, 11, 176, 20],
    ['23', 19, 535, 11, 194, 20], ['24', 19, 580, 12, 212, 21], ['25', 19, 625, 12, 230, 21], ['26', 19, 670, 12, 248, 21], ['27', 19, 715, 13, 266, 22], ['28', 19, 760, 13, 284, 22], ['29', 19, 805, 13, 302, 22], ['30', 19, 850, 14, 320, 23]];
  let C, root, st, M = [];

  /* ---------- utilità ---------- */
  const E = s => C.esc(s);
  const mod = v => Math.floor(((+v || 0) - 10) / 2);
  const sgn = n => (n >= 0 ? '+' : '') + n;
  const fmtN = n => Math.round(n).toLocaleString('it-IT');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function avgExpr(e, modv) {
    let s = String(e || '').toLowerCase().replace(/\s+/g, '').replace(/mod/g, String(modv || 0)); let t = 0;
    for (const m of s.matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) { const sg = m[1] === '-' ? -1 : 1; if (m[3]) t += sg * (m[2] === '' ? 1 : +m[2]) * (+m[3] + 1) / 2; else if (m[4]) t += sg * +m[4]; }
    return t;
  }
  const hit = (bonus, ac) => clamp((21 - (ac - bonus)) / 20, 0.05, 0.95);
  const loadState = () => { st = Object.assign({ method: '2024', src: 'scontro', lv: {}, off: {}, enc: [], sameInit: true, withParty: false }, C.STORE.get(KEY, {})); };
  const save = () => C.STORE.set(KEY, st);

  /* ---------- party dalla Forgia ---------- */
  function forgia() { const S = C.STORE.get(FORGIA, null); return S && Array.isArray(S.chars) ? S : { chars: [], combat: { cbs: [] } }; }
  function acOf(c) {
    if (c.acMode !== 'auto' && String(c.acMode).trim() !== '' && !isNaN(+c.acMode)) return +c.acMode;
    const dex = mod(c.stats.DES); let base = null; const eq = (c.armors || []).filter(a => a.equipped !== false);
    for (const a of eq) if (['leggera', 'media', 'pesante'].includes(a.kind)) { const v = a.kind === 'leggera' ? a.ac + dex : a.kind === 'media' ? a.ac + Math.min(dex, 2) : a.ac; if (base === null || v > base) base = v; }
    if (base === null) base = 10 + dex;
    for (const a of eq) if (a.kind === 'scudo' || a.kind === 'bonus') base += a.ac;
    return base;
  }
  function levelOf(c) { const m = String(c.cls || '').match(/(\d+)(?!.*\d)/); return m ? clamp(+m[1], 1, 20) : 1; }
  function attacksPerRound(c, lv) {
    const k = String(c.cls || '').toLowerCase();
    if (/guerrier|fighter/.test(k)) return lv >= 20 ? 4 : lv >= 11 ? 3 : lv >= 5 ? 2 : 1;
    if (/barbar|paladin|ranger|monac|monk|cacciator|blood/.test(k)) return lv >= 5 ? 2 : 1;
    return 1;
  }
  // danno medio per round contro una CA, con il miglior attacco della scheda
  function pcDpr(c, lv, ac) {
    const pb = +c.prof || 2, cm = c.castStat ? mod(c.stats[c.castStat]) : 0; let best = { v: 0, n: '—' };
    for (const w of (c.weapons || [])) {
      const sm = w.stat ? mod(c.stats[w.stat]) : 0;
      const bonus = w.fixed != null ? w.fixed : sm + (w.prof ? pb : 0) + (w.magic || 0);
      const dmg = avgExpr(w.dmg, 0) + (w.fixed != null ? 0 : sm + (w.magic || 0));
      const n = w.fixed != null ? 1 : attacksPerRound(c, lv);
      const v = n * hit(bonus, ac) * dmg; if (v > best.v) best = { v, n: w.name + (n > 1 ? ` ×${n}` : '') };
    }
    for (const s of (c.spells || [])) {
      if (!s.dmg || s.kind === 'cura' || s.kind === 'altro') continue;
      const d = avgExpr(s.dmg, cm) * (s.targets || 1);
      const v = s.kind === 'attacco' ? hit(pb + cm, ac) * d : s.kind === 'automatico' ? d : d * (s.half ? 0.75 : 0.55);
      if (v > best.v) best = { v, n: s.name };
    }
    if (/ladr|rogue/i.test(c.cls || '')) best = { v: best.v + 0.6 * Math.ceil(lv / 2) * 3.5, n: best.n + ' + attacco furtivo' };
    return best;
  }
  // valori tipici di un PG per livello, usati per il party manuale
  const typical = lv => ({ ac: 14 + (lv >= 5) + (lv >= 9) + (lv >= 13) + (lv >= 17), hp: Math.round(10 + (lv - 1) * 7.5), dpr: Math.round(4 + lv * 1.9) });
  function party() {
    const S = forgia(); let list = [];
    const team = (S.combat && S.combat.cbs || []).filter(x => x.team === 'A');
    let manual = st.src === 'manuale';
    const pp = /^party:/.test(st.src) ? (C.partyStore().parties.find(x => 'party:' + x.id === st.src) || null) : null;
    if (pp) {
      pp.members.forEach(m => { for (let j = 0; j < (m.q || 1); j++) list.push({ id: `${pp.id}.${m.id}.${j}`, name: m.q > 1 ? `${m.name} ${j + 1}` : m.name, c: m.c, hp: m.c.hpMax }); });
      list = list.map(p => Object.assign(p, { lv: st.lv[p.id] || levelOf(p.c), ac: acOf(p.c), on: !st.off[p.id] }));
    } else if (!manual) {
      if (st.src === 'scontro' && team.length) list = team.map(x => ({ id: x.cid, name: x.name, c: x.c, hp: x.hpMax || x.c.hpMax }));
      else list = S.chars.filter(c => c.type === 'PG').map(c => ({ id: c.id, name: c.name, c, hp: c.hpMax }));
      list = list.map(p => Object.assign(p, { lv: st.lv[p.id] || levelOf(p.c), ac: acOf(p.c), on: !st.off[p.id] }));
    }
    const fallback = !manual && !list.length;
    if (pp && fallback) manual = true;
    if (manual || fallback) {
      const n = clamp(+st.mn || 4, 1, 10), lv = clamp(+st.ml || 3, 1, 20), t = typical(lv);
      list = Array.from({ length: n }, (_, i) => ({ id: 'm' + i, name: `Personaggio ${i + 1}`, manual: true, lv, ac: t.ac, hp: t.hp, on: true, c: { cls: 'valori tipici', stats: { DES: 12 } }, best: { v: t.dpr, n: 'valori tipici' } }));
    }
    return { list, party: pp, manual: manual || fallback, fallback, fromCombat: !manual && st.src === 'scontro' && team.length > 0, teamLen: team.length };
  }

  /* ---------- mostri dell'incontro ---------- */
  function monDpr(m, ac) {
    let best = 0, n = 1; const acts = m.act || [];
    for (const a of acts) {
      let tot = 0, bonus = null;
      for (const at of (a[2] || [])) { const p = at.split('|'); const d = avgExpr(p[2]); if ((p[1] || '').trim() !== '' && !isNaN(parseInt(p[1], 10))) { if (bonus === null) bonus = parseInt(p[1], 10); } tot += d; }
      if (bonus !== null && tot) best = Math.max(best, hit(bonus, ac) * tot);
      else if (tot) best = Math.max(best, tot * 0.55);
      if (/^multiatta/i.test(a[0])) { const t = (a[1] || '').toLowerCase(); const w = { two: 2, three: 3, four: 4, five: 5, six: 6, due: 2, tre: 3, quattro: 4, cinque: 5 }; const mm = t.match(/(?:makes|fa|effettua|compie) (\w+) /); n = mm ? (w[mm[1]] || parseInt(mm[1], 10) || 2) : 2; }
    }
    return best * n;
  }
  const encItems = () => st.enc.map(e => {
    if (e.custom) return Object.assign({}, e, { xp: C.XP[e.cr] || 0, hpN: +e.hp || 1, acN: +e.ac || 13 });
    const i = e.mn ? M.findIndex(x => x.n === e.mn) : e.i, m = M[i]; if (!m) return null;
    return { i, q: e.q, n: m.n, cr: m.cr, xp: C.XP[m.cr] || 0, hpN: parseInt(m.hp, 10) || 1, acN: parseInt(m.ac, 10) || 10, dex: m.ab[1], ini: m.ini, m };
  }).filter(Boolean);

  function srcOptions() {
    const ps = C.partyStore().parties.filter(p => p.kind !== 'nemici');
    return `<option value="scontro">Gruppo dello scontro in corso</option><option value="pg">Tutti i PG delle schede</option><option value="manuale">Manuale (numero e livello)</option>`
      + (ps.length ? `<optgroup label="Party salvati">${ps.map(p => `<option value="party:${E(p.id)}">${E(p.name)}</option>`).join('')}</optgroup>` : '');
  }
  function saveEnemies() {
    const items = encItems(); if (!items.length) return;
    const members = items.map(x => {
      if (x.custom) {
        const c = C.blankChar({ name: x.n, type: 'Mostro', hp: x.hpN, hpMax: x.hpN, acMode: String(x.acN), stats: { FOR: 10, DES: +x.dex || 10, COS: 10, INT: 10, SAG: 10, CAR: 10 } }); if (x.ini != null && x.ini !== '') c.iniz = +x.ini;
        if (+x.dpr) c.weapons.push({ id: Math.random().toString(36).slice(2, 10), name: 'Attacco', stat: '', fixed: +x.atk || 3, dmg: String(Math.round(+x.dpr)), dtype: '', prof: true, magic: 0 });
        return { id: Math.random().toString(36).slice(2, 10), name: x.n, src: 'incontro', q: x.q, cr: x.cr, c };
      }
      return { id: Math.random().toString(36).slice(2, 10), name: x.n, src: 'mostro', mn: x.m.n, cr: x.m.cr || '', q: x.q, c: C.monsterToChar(x.m) };
    });
    const nm = (root.querySelector('#in-pname').value.trim() || items.map(x => (x.q > 1 ? x.q + ' ' : '') + x.n).join(', ')).slice(0, 60);
    if (C.partyAdd({ id: Math.random().toString(36).slice(2, 10), name: nm, kind: 'nemici', notes: '', sameInit: st.sameInit, members })) { root.querySelector('#in-pname').value = ''; C.toast(`Party di nemici «${nm}» salvato: lo trovi in Strumenti › Party`); }
  }

  /* ---------- calcolo e disegno ---------- */
  function compute() {
    const P = party(); const pcs = P.list.filter(p => p.on);
    const items = encItems(); const count = items.reduce((s, x) => s + (+x.q || 1), 0);
    const xp = items.reduce((s, x) => s + x.xp * (+x.q || 1), 0);
    const monAc = count ? items.reduce((s, x) => s + x.acN * x.q, 0) / count : 14;
    const pAc = pcs.length ? pcs.reduce((s, p) => s + p.ac, 0) / pcs.length : 14;
    pcs.forEach(p => { if (!p.manual) p.best = pcDpr(p.c, p.lv, monAc); });
    const pDpr = pcs.reduce((s, p) => s + p.best.v, 0), pHp = pcs.reduce((s, p) => s + (+p.hp || 0), 0);
    const mDpr = items.reduce((s, x) => s + (x.custom ? (+x.dpr || 0) * hit(+x.atk || 3, pAc) : monDpr(x.m, pAc)) * x.q, 0);
    const mHp = items.reduce((s, x) => s + x.hpN * x.q, 0);
    let budget, diff, adj = xp, labels;
    if (st.method === '2024') {
      budget = [0, 1, 2].map(i => pcs.reduce((s, p) => s + B24[p.lv][i], 0)); labels = ['Bassa', 'Moderata', 'Alta'];
      diff = !count ? '—' : xp < budget[0] * 0.5 ? 'Banale' : xp <= budget[0] ? 'Bassa' : xp <= budget[1] ? 'Moderata' : xp <= budget[2] ? 'Alta' : 'Oltre il limite';
    } else {
      budget = [0, 1, 2, 3].map(i => pcs.reduce((s, p) => s + B14[p.lv][i], 0)); labels = ['Facile', 'Media', 'Difficile', 'Letale'];
      let k = count <= 1 ? 0 : count === 2 ? 1 : count <= 6 ? 2 : count <= 10 ? 3 : count <= 14 ? 4 : 5;
      if (pcs.length && pcs.length < 3) k++; if (pcs.length >= 6) k--; adj = xp * MULT[clamp(k, 0, 6)];
      diff = !count ? '—' : adj < budget[0] ? 'Banale' : adj < budget[1] ? 'Facile' : adj < budget[2] ? 'Media' : adj < budget[3] ? 'Difficile' : 'Letale';
    }
    if (!pcs.length) diff = '—';
    return { P, pcs, items, count, xp, adj, budget, labels, diff, pDpr, pHp, mDpr, mHp, monAc, pAc };
  }
  function meter(R) {
    const val = st.method === '2024' ? R.xp : R.adj, top = Math.max(val, R.budget[R.budget.length - 1] * 1.25, 1);
    const pct = v => clamp(v / top * 100, 0, 100).toFixed(1);
    return `<div class="mt" role="img" aria-label="${E(`${fmtN(val)} PE su soglie ${R.budget.map(fmtN).join(', ')}`)}">
      <div class="mt-bar"><span class="mt-fill d-${E((R.diff || '').toLowerCase().replace(/\s+/g, '-'))}" data-w="${pct(val)}"></span>
      ${R.budget.map((b, i) => `<span class="mt-tick" data-w="${pct(b)}"><em>${E(R.labels[i])}<br>${fmtN(b)}</em></span>`).join('')}</div></div>`;
  }
  function battle(R) {
    if (!R.count || !R.pcs.length) return '<p class="hint">Aggiungi almeno un mostro e un personaggio per stimare lo scontro.</p>';
    const rP = R.pDpr > 0 ? Math.ceil(R.mHp / R.pDpr) : Infinity, rM = R.mDpr > 0 ? Math.ceil(R.pHp / R.mDpr) : Infinity;
    const f = r => r === Infinity ? 'mai' : `${r} round`;
    const verdict = rP === Infinity ? 'Il party non ha attacchi registrati: aggiungili nelle schede della Forgia.' : rM === Infinity ? 'I mostri non hanno attacchi stimabili: il rischio dipende dai loro poteri speciali.'
      : rP * 2 <= rM ? 'Il party dovrebbe vincere con margine ampio.' : rP < rM ? 'Il party è favorito, ma consumerà risorse.' : rP === rM ? 'Scontro in equilibrio: può finire in entrambi i modi.' : 'I mostri sono favoriti: serve tattica, terreno o una via di fuga.';
    return `<div class="est"><div><b>${f(rP)}</b><span>al party per abbattere i mostri<br><small>${fmtN(R.mHp)} PF contro ${fmtN(R.pDpr)} danni/round</small></span></div>
      <div><b>${f(rM)}</b><span>ai mostri per abbattere il party<br><small>${fmtN(R.pHp)} PF contro ${fmtN(R.mDpr)} danni/round</small></span></div></div>
      <p class="verdict">${E(verdict)}</p><p class="hint">Stima grezza: non conta incantesimi ad area, controllo, guarigioni, terreno e tattica.</p>`;
  }
  function draw() {
    const R = compute(); const P = R.P;
    // party
    const manualBox = P.manual ? `<div class="manual">${P.fallback ? (/^party:/.test(st.src) ? '<p class="hint"><b>Il party scelto è vuoto o non esiste più</b>, quindi uso un party manuale con valori tipici.</p>' : '<p class="hint"><b>Nella Forgia non ci sono personaggi</b>, quindi uso un party manuale con valori tipici. Puoi sceglierlo qui, oppure aggiungere i PG nella Forgia e toccare «Aggiorna».</p>') : ''}
      <div class="btnrow"><label class="f">Personaggi<input type="number" id="in-mn" min="1" max="10" value="${clamp(+st.mn || 4, 1, 10)}"></label><label class="f">Livello<input type="number" id="in-ml" min="1" max="20" value="${clamp(+st.ml || 3, 1, 20)}"></label></div></div>` : '';
    root.querySelector('#in-party').innerHTML = manualBox + (P.manual ? `<div class="tiles"><div><b>${R.pcs.length}</b><span>personaggi</span></div><div><b>${R.pcs.length ? R.pcs[0].lv : '—'}</b><span>livello</span></div><div><b>${fmtN(R.pHp)}</b><span>PF totali (tipici)</span></div><div><b>${R.pcs.length ? R.pcs[0].ac : '—'}</b><span>CA tipica</span></div><div><b>${fmtN(R.pDpr)}</b><span>danni per round (tipici)</span></div></div>` : P.list.length ? `
      <div class="tiles"><div><b>${R.pcs.length}</b><span>personaggi</span></div><div><b>${R.pcs.length ? (R.pcs.reduce((s, p) => s + p.lv, 0) / R.pcs.length).toFixed(1).replace('.', ',') : '—'}</b><span>livello medio</span></div>
        <div><b>${fmtN(R.pHp)}</b><span>PF totali</span></div><div><b>${R.pcs.length ? R.pAc.toFixed(1).replace('.', ',') : '—'}</b><span>CA media</span></div>
        <div><b>${fmtN(R.pDpr)}</b><span>danni per round<br><small>contro CA ${Math.round(R.monAc)}</small></span></div></div>
      <div class="scroll"><table class="pt"><thead><tr><th></th><th>Personaggio</th><th>Liv.</th><th>CA</th><th>PF</th><th>Miglior attacco</th><th>Danni/round</th></tr></thead><tbody>
        ${P.list.map(p => `<tr class="${p.on ? '' : 'off'}"><td><input type="checkbox" data-on="${E(p.id)}" ${p.on ? 'checked' : ''} aria-label="Includi ${E(p.name)}"></td><td>${E(p.name)}<small>${E(p.c.cls || '')}</small></td>
          <td><input type="number" min="1" max="20" value="${p.lv}" data-lv="${E(p.id)}" aria-label="Livello di ${E(p.name)}"></td><td class="n">${p.ac}</td><td class="n">${E(p.hp)}</td>
          <td>${E(p.on && p.best ? p.best.n : '—')}</td><td class="n">${p.on && p.best ? fmtN(p.best.v) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint">${P.party ? `Party salvato «${E(P.party.name)}».` : P.fromCombat ? `Party preso dal gruppo dello scontro in corso nella Forgia (${P.teamLen} combattenti).` : 'Party preso dalle schede PG della Forgia.'} Il livello viene letto dalla classe («Guerriera 3»): correggilo qui se serve.</p>`
      : '');
    // incontro
    root.querySelector('#in-enc').innerHTML = R.items.length ? `<div class="scroll"><table class="pt"><thead><tr><th>Mostro</th><th>GS</th><th>PE</th><th>Quanti</th><th></th></tr></thead><tbody>
      ${R.items.map((x, k) => `<tr><td>${x.custom ? E(x.n) + '<small>personalizzato</small>' : `<button class="lnk" data-mon="${x.i}">${E(x.n)}</button><small>CA ${x.acN} · PF ${x.hpN}</small>`}</td><td class="n">${E(x.cr)}</td><td class="n">${fmtN(x.xp * x.q)}</td>
        <td><span class="qty"><button class="mini" data-q="${k}:-1" aria-label="Uno in meno">−</button><b>${x.q}</b><button class="mini" data-q="${k}:1" aria-label="Uno in più">+</button></span></td><td><button class="mini" data-rm="${k}" aria-label="Togli">×</button></td></tr>`).join('')}
      </tbody></table></div>` : '<p class="empty">Nessun mostro: cercali qui sopra e aggiungili.</p>';
    root.querySelector('#in-res').innerHTML = `<div class="res-top"><div><span>Difficoltà</span><b class="dl">${E(R.diff)}</b></div>
        <div><span>PE totali</span><b>${fmtN(R.xp)}</b></div>${st.method === '2014' ? `<div><span>PE corretti</span><b>${fmtN(R.adj)}</b></div>` : ''}<div><span>Mostri</span><b>${R.count}</b></div></div>
      ${R.pcs.length ? meter(R) : '<p class="hint">Serve almeno un personaggio nel party per calcolare la difficoltà.</p>'}
      <h4>Come andrà lo scontro</h4>${battle(R)}`;
    root.querySelectorAll('[data-w]').forEach(el => { el.style.setProperty('--w', el.dataset.w + '%'); });
    root.querySelector('#in-send').disabled = !R.items.length; root.querySelector('#in-psave').disabled = !R.items.length;
  }

  /* ---------- calcolatore GS ---------- */
  function crIndex(val, col) { let i = CRT.findIndex(r => val <= r[col]); return i < 0 ? CRT.length - 1 : i; }
  function crCalc() {
    const g = id => +root.querySelector(id).value || 0;
    const hp = g('#cr-hp'), ac = g('#cr-ac'), dpr = g('#cr-dpr'), atk = g('#cr-atk'), useDc = root.querySelector('#cr-mode').value === 'dc';
    let d = crIndex(hp, 2); d = clamp(d + Math.trunc((ac - CRT[d][1]) / 2), 0, CRT.length - 1);
    let o = crIndex(dpr, 4); o = clamp(o + Math.trunc((atk - CRT[o][useDc ? 5 : 3]) / 2), 0, CRT.length - 1);
    const f = Math.round((d + o) / 2); const cr = CRT[f][0];
    root.querySelector('#cr-out').innerHTML = `<div class="res-top"><div><span>GS difensivo</span><b>${CRT[d][0]}</b></div><div><span>GS offensivo</span><b>${CRT[o][0]}</b></div>
      <div><span>GS finale</span><b class="dl">${cr}</b></div><div><span>PE</span><b>${fmtN(C.XP[cr] || 0)}</b></div></div>
      <p class="hint">Metodo della Guida del DM: GS dai punti ferita corretto con la CA, GS dai danni per round corretto con ${useDc ? 'la CD' : 'il bonus d\'attacco'}, poi la media dei due.</p>`;
    return { cr, hp, ac, dpr, atk: useDc ? atk - 8 : atk };
  }
  function fillFromForgia(id) {
    const c = forgia().chars.find(x => x.id === id); if (!c) return;
    const set = (k, v) => { root.querySelector(k).value = v; };
    set('#cr-name', c.name); set('#cr-hp', c.hpMax || c.hp); set('#cr-ac', acOf(c));
    let bestB = 0, bestD = 0;
    for (const w of (c.weapons || [])) { const sm = w.stat ? mod(c.stats[w.stat]) : 0; const b = w.fixed != null ? w.fixed : sm + (w.prof ? (+c.prof || 2) : 0) + (w.magic || 0); const dm = avgExpr(w.dmg) + (w.fixed != null ? 0 : sm + (w.magic || 0)); if (dm > bestD) { bestD = dm; bestB = b; } }
    const multi = (c.notes || '').match(/Multiattacco:.*?(\w+) attacchi|makes (\w+) /i); const w2 = { two: 2, three: 3, four: 4, due: 2, tre: 3, quattro: 4 };
    const n = multi ? (w2[(multi[1] || multi[2] || '').toLowerCase()] || 2) : 1;
    set('#cr-dpr', Math.round(bestD * n)); set('#cr-atk', bestB); root.querySelector('#cr-mode').value = 'atk'; crCalc();
  }

  /* ---------- montaggio ---------- */
  async function mount(el, comp) {
    C = comp; root = el; loadState();
    el.innerHTML = `<div class="view-head"><h2>Incontri</h2></div><p class="loading">Caricamento del bestiario…</p>`;
    try { M = (await C.loadMany(['monsters'], el.querySelector('.loading')))[0]; } catch (e) { el.querySelector('.loading').textContent = 'Non riesco a caricare il bestiario.'; return; }
    const fm = forgia().chars.filter(c => c.type !== 'PG');
    el.innerHTML = `<div class="view-head"><h2>Incontri</h2><p>Quanto è forte il party, quanto è difficile l'incontro e quale GS dare a un mostro tuo. Il party viene dalla Forgia; i mostri dal bestiario.</p></div>
    <div class="inc">
      <section class="panel"><div class="bar2"><h3>Forza del party</h3><span class="btnrow"><label class="f">Party<select id="in-src">${srcOptions()}</select></label><button class="btn small" id="in-reload">Aggiorna</button></span></div>
        <div id="in-party"></div></section>
      <section class="panel"><div class="bar2"><h3>Grado di sfida dell'incontro</h3><label class="f">Regole<select id="in-method"><option value="2024">2024 (5.5e)</option><option value="2014">2014 (5e)</option></select></label></div>
        <div class="enc-grid"><div>
          <label class="f" for="in-q">Aggiungi mostri</label><input type="search" id="in-q" placeholder="Cerca per nome, es. goblin, ogre…" autocomplete="off">
          <div class="pick" id="in-pick"></div><div id="in-enc"></div>
          <div class="actions"><label class="chk"><input type="checkbox" id="in-same" ${st.sameInit ? 'checked' : ''}> Stessa iniziativa per mostri uguali</label>
            <label class="chk"><input type="checkbox" id="in-withp" ${st.withParty ? 'checked' : ''}> Aggiungi anche il party</label>
            <button class="btn primary" id="in-send">Aggiungi all'Ordine con iniziativa tirata</button><button class="btn" id="in-forgia">Aggiungi i mostri alla Forgia</button><button class="btn" id="in-clear">Svuota incontro</button>
            <div class="btnrow in-save"><label class="f">Nome del party di nemici<input type="text" id="in-pname" maxlength="60" placeholder="es. Banditi del ponte"></label><button class="btn" id="in-psave">Salva come party di nemici</button></div></div>
        </div><div id="in-res" class="res"></div></div></section>
      <section class="panel"><h3>Calcolatore del GS di un mostro</h3>
        <div class="cr-grid"><div class="gen-form">
          ${fm.length ? `<label class="f">Prendi i valori da una scheda della Forgia<select id="cr-from"><option value="">—</option>${fm.map(c => `<option value="${E(c.id)}">${E(c.name)}</option>`).join('')}</select></label>` : ''}
          <label class="f">Nome<input type="text" id="cr-name" value="Mostro personalizzato"></label>
          <div class="two"><label class="f">Punti ferita<input type="number" id="cr-hp" min="1" value="45"></label><label class="f">Classe armatura<input type="number" id="cr-ac" min="1" value="13"></label></div>
          <div class="two"><label class="f">Danni per round<input type="number" id="cr-dpr" min="0" value="14"></label><label class="f">Misura offensiva<select id="cr-mode"><option value="atk">Bonus d'attacco</option><option value="dc">CD dei tiri salvezza</option></select></label></div>
          <label class="f">Valore<input type="number" id="cr-atk" value="4"></label>
          <button class="btn" id="cr-add">Aggiungi all'incontro</button></div>
          <div id="cr-out" class="res"></div></div></section>
    </div>`;
    el.querySelector('#in-src').value = st.src; el.querySelector('#in-method').value = st.method;
    draw(); crCalc();
    const q = el.querySelector('#in-q'), pick = el.querySelector('#in-pick'); let deb;
    q.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => {
      const t = q.value.trim().toLowerCase(); if (t.length < 2) { pick.innerHTML = ''; return; }
      const res = M.filter(m => C.okGroup(m.g) && m.n.toLowerCase().includes(t)).sort((a, b) => (a.n.toLowerCase().startsWith(t) ? 0 : 1) - (b.n.toLowerCase().startsWith(t) ? 0 : 1) || a.n.localeCompare(b.n)).slice(0, 8);
      pick.innerHTML = res.length ? res.map(m => `<button class="card" data-add="${m._i}"><span><b>${E(m.n)}</b><small>GS ${E(m.cr || '—')} · ${fmtN(C.XP[m.cr] || 0)} PE · ${E(m.s)}</small></span><span class="badge">Aggiungi</span></button>`).join('') : '<p class="hint">Nessun mostro con questo nome.</p>';
    }, 150); });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'in-src') { st.src = t.value; save(); draw(); }
      else if (t.id === 'in-method') { st.method = t.value; save(); draw(); }
      else if (t.id === 'in-same') { st.sameInit = t.checked; save(); }
      else if (t.id === 'in-withp') { st.withParty = t.checked; save(); }
      else if (t.dataset.on) { if (t.checked) delete st.off[t.dataset.on]; else st.off[t.dataset.on] = true; save(); draw(); }
      else if (t.dataset.lv) { st.lv[t.dataset.lv] = clamp(+t.value || 1, 1, 20); save(); draw(); }
      else if (t.id === 'in-mn') { st.mn = clamp(+t.value || 4, 1, 10); save(); draw(); }
      else if (t.id === 'in-ml') { st.ml = clamp(+t.value || 3, 1, 20); save(); draw(); }
      else if (t.id === 'cr-from') fillFromForgia(t.value);
      else if (/^cr-/.test(t.id)) crCalc();
    });
    el.addEventListener('input', e => { if (/^cr-(hp|ac|dpr|atk)$/.test(e.target.id)) crCalc(); });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.add) { const i = +b.dataset.add; const ex = st.enc.find(x => !x.custom && (x.mn ? x.mn === M[i].n : x.i === i)); if (ex) ex.q++; else st.enc.push({ i, q: 1 }); save(); draw(); q.value = ''; pick.innerHTML = ''; C.toast(`${M[i].n} aggiunto all'incontro`); }
      else if (b.dataset.q) { const [k, d] = b.dataset.q.split(':').map(Number); const it = st.enc[k]; it.q = Math.max(1, (it.q || 1) + d); save(); draw(); }
      else if (b.dataset.rm) { st.enc.splice(+b.dataset.rm, 1); save(); draw(); }
      else if (b.dataset.mon) { const m = M[+b.dataset.mon]; C.openDlg(m.n, C.monsterHTML(m).replace(/<h2>.*?<\/h2>/, '')); }
      else if (b.id === 'in-reload') { draw(); C.toast('Party aggiornato dalla Forgia'); }
      else if (b.id === 'in-clear') { st.enc = []; save(); draw(); }
      else if (b.id === 'in-send') sendOrdine();
      else if (b.id === 'in-psave') saveEnemies();
      else if (b.id === 'in-forgia') { const ch = []; encItems().forEach(x => { if (x.custom) return; for (let j = 0; j < x.q; j++) ch.push(C.monsterToChar(x.m, x.q > 1 ? `${x.n} ${j + 1}` : x.n)); }); if (ch.length) C.addToForgia(ch); else C.toast('Solo i mostri del bestiario si possono mandare alla Forgia.'); }
      else if (b.id === 'cr-add') { const r = crCalc(); st.enc.push({ custom: true, n: root.querySelector('#cr-name').value.trim().slice(0, 60) || 'Mostro personalizzato', cr: r.cr, hp: r.hp, ac: r.ac, dpr: r.dpr, atk: r.atk, dex: 10, q: 1 }); save(); draw(); C.toast('Aggiunto all\'incontro'); }
    });
  }
  function sendOrdine() {
    const out = [];
    for (const x of encItems()) {
      const group = st.sameInit ? C.rollInit(x.dex || 10, x.ini) : null;
      for (let j = 0; j < x.q; j++) { const r = group || C.rollInit(x.dex || 10, x.ini); out.push({ name: x.q > 1 ? `${x.n} ${j + 1}` : x.n, value: r.value, txt: r.txt }); }
    }
    if (st.withParty) party().list.filter(p => p.on && !p.manual).forEach(p => { const r = C.rollInit(p.c.stats.DES, p.c.iniz); out.push({ name: p.name, value: r.value, txt: r.txt }); });
    if (!out.length) return;
    C.addToOrdine(out);
    C.toast(`${out.length} combattenti aggiunti all'Ordine con iniziativa tirata`);
  }
  return { mount, refresh: () => { if (root && M.length) { loadState(); const s = root.querySelector('#in-src'); s.innerHTML = srcOptions(); s.value = st.src; if (s.value !== st.src) { st.src = 'scontro'; s.value = 'scontro'; } draw(); } } };
})();
