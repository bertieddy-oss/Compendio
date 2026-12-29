/* Pacchetti: un unico file con party, mappe, schede della Forgia, mostri personali e manuali importati.
   All'importazione si aggiunge solo quello che manca: ciò che c'è già (stesso nome) viene saltato. */
'use strict';
var PACCHETTO = (function () {
  let C, root;
  const K = { party: 'compendio-party-v1', mappe: 'compendio-dungeon-v1', forgia: 'forgia-scontri-v1' };
  const PARTS = [
    ['party', 'Party (con le cartelle)'],
    ['mappe', 'Mappe dei dungeon'],
    ['schede', 'Schede della Forgia'],
    ['mostri', 'I miei mostri'],
    ['manuali', 'Manuali importati (es. Essential NPCs)']
  ];
  const E = s => C.esc(s);
  const low = s => String(s || '').trim().toLowerCase();
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);

  /* ---------- cosa c'è su questo dispositivo ---------- */
  function current() {
    const P = C.STORE.get(K.party, null) || {}, D = C.STORE.get(K.mappe, null) || {}, F = C.STORE.get(K.forgia, null) || {};
    return {
      party: Array.isArray(P.parties) ? P.parties : [], cartelle: Array.isArray(P.folders) ? P.folders : [],
      mappe: Array.isArray(D.maps) ? D.maps : [],
      schede: Array.isArray(F.chars) ? F.chars : [],
      mostri: C.STORE.get(C.PERS_KEY, []) || [],
      manuali: C.PACKS.list.map(p => ({ name: p.name, monsters: p.monsters }))
    };
  }
  const counts = d => ({ party: d.party.length, mappe: d.mappe.length, schede: d.schede.length, mostri: d.mostri.length,
    manuali: d.manuali.reduce((t, p) => t + p.monsters.length, 0) });

  /* ---------- esportazione ---------- */
  async function exportFile() {
    await C.PACKS.load();
    const d = current(), want = Object.fromEntries(PARTS.map(([k]) => [k, root.querySelector(`[data-x="${k}"]`).checked]));
    const c = {};
    if (want.party) { c.party = d.party; c.cartelle = d.cartelle; }
    if (want.mappe) c.mappe = d.mappe;
    if (want.schede) c.schede = d.schede;
    if (want.mostri) c.mostri = d.mostri;
    if (want.manuali) c.manuali = d.manuali;
    if (!Object.keys(c).length) { C.toast('Scegli almeno una cosa da mettere nel pacchetto.'); return; }
    const name = (root.querySelector('#pk-name').value.trim() || 'Compendio').replace(/[\\/:*?"<>|]+/g, '').slice(0, 60);
    const data = JSON.stringify({ tipo: 'compendio-pacchetto', versione: 1, nome: name, creato: new Date().toISOString(), contenuto: c });
    const dl = await C.downloads();
    if (!dl) { C.toast('Qui il salvataggio dei file non è disponibile: apri il compendio dal browser o dall\'app.'); return; }
    try { await dl.save({ filename: `Pacchetto ${name}.json`, data }); C.toast('Pacchetto pronto'); }
    catch (err) { C.toast(err && err.code === 'declined' ? 'Salvataggio annullato.' : 'Non riesco a salvare il file qui.'); }
  }

  /* ---------- importazione: aggiunge solo quello che manca ---------- */
  async function importFile(file) {
    const out = root.querySelector('#pk-out');
    let o;
    try { o = JSON.parse(await file.text()); } catch (e) { out.innerHTML = '<p class="hint">Questo file non è un pacchetto del compendio.</p>'; return; }
    if (!o || o.tipo !== 'compendio-pacchetto' || !o.contenuto) { out.innerHTML = '<p class="hint">Questo file non è un pacchetto del compendio. Le mappe singole si aprono in Dungeon, i mostri in I miei mostri.</p>'; return; }
    out.innerHTML = '<p class="hint">Importo…</p>';
    await C.PACKS.load();
    const c = o.contenuto, add = {}, skip = {};
    const tally = (k, a, s) => { add[k] = (add[k] || 0) + a; skip[k] = (skip[k] || 0) + s; };

    // party e cartelle
    if (Array.isArray(c.party) || Array.isArray(c.cartelle)) {
      const P = C.partyStore(); if (!Array.isArray(P.folders)) P.folders = [];
      (c.cartelle || []).forEach(f => { if (f && !P.folders.some(x => low(x) === low(f))) P.folders.push(String(f).slice(0, 40)); });
      let a = 0, s = 0;
      for (const p of (c.party || [])) {
        if (!p || !Array.isArray(p.members)) continue;
        if (P.parties.some(x => low(x.name) === low(p.name) && low(x.folder) === low(p.folder))) { s++; continue; }
        const np = JSON.parse(JSON.stringify(p)); np.id = uid();
        if (np.folder && !P.folders.some(x => x === np.folder)) P.folders.push(np.folder);
        P.parties.push(np); a++;
      }
      if (!P.cur && P.parties[0]) P.cur = P.parties[0].id;
      C.partySave(P); tally('party', a, s);
    }
    // mappe
    if (Array.isArray(c.mappe)) {
      const D = C.STORE.get(K.mappe, null) || { maps: [] }; if (!Array.isArray(D.maps)) D.maps = [];
      let a = 0, s = 0;
      for (const m of c.mappe) {
        if (!m || !Array.isArray(m.cells)) continue;
        if (D.maps.some(x => low(x.name) === low(m.name))) { s++; continue; }
        const nm = JSON.parse(JSON.stringify(m)); nm.id = uid(); D.maps.push(nm); a++;
      }
      if (!D.cur && D.maps[0]) D.cur = D.maps[0].id;
      if (!C.STORE.set(K.mappe, D)) C.toast('Non riesco a salvare le mappe in questo browser.');
      tally('mappe', a, s);
      if (window.DUNGEON && DUNGEON.reload) DUNGEON.reload();
    }
    // schede della Forgia
    if (Array.isArray(c.schede)) {
      const F = C.STORE.get(K.forgia, null) || { chars: [] }; if (!Array.isArray(F.chars)) F.chars = [];
      let a = 0, s = 0;
      for (const ch of c.schede) {
        if (!ch || !ch.name) continue;
        if (F.chars.some(x => low(x.name) === low(ch.name) && low(x.type) === low(ch.type))) { s++; continue; }
        const nc = JSON.parse(JSON.stringify(ch)); nc.id = uid(); F.chars.push(nc); a++;
      }
      if (!C.STORE.set(K.forgia, F)) C.toast('Non riesco a salvare le schede in questo browser.');
      tally('schede', a, s); C.reloadTool('forgia');
    }
    // mostri personali
    if (Array.isArray(c.mostri)) {
      const L = C.STORE.get(C.PERS_KEY, []) || [];
      let a = 0, s = 0;
      for (const m of c.mostri) {
        if (!m || !m.n) continue;
        if (L.some(x => low(x.n) === low(m.n))) { s++; continue; }
        const nm = JSON.parse(JSON.stringify(m)); nm.id = 'p' + uid(); delete nm.g; delete nm.cu; delete nm.pk; L.push(nm); a++;
      }
      if (!C.STORE.set(C.PERS_KEY, L)) C.toast('Non riesco a salvare i mostri in questo browser.');
      tally('mostri', a, s);
    }
    // manuali importati: un manuale già presente (stesso nome) viene saltato per intero
    if (Array.isArray(c.manuali)) {
      let a = 0, s = 0;
      for (const p of c.manuali) {
        if (!p || !p.name || !Array.isArray(p.monsters)) continue;
        if (C.PACKS.list.some(x => low(x.name) === low(p.name))) { s += p.monsters.length; continue; }
        try { await C.PACKS.put(p.name, p.monsters.map(m => { const x = Object.assign({}, m); delete x.g; delete x.cu; delete x.pk; return x; })); a += p.monsters.length; }
        catch (e) { C.toast('Questo browser non permette di salvare un manuale così grande.'); }
      }
      tally('manuali', a, s);
    }
    C.syncCustom();
    const lab = { party: 'party', mappe: 'mappe', schede: 'schede della Forgia', mostri: 'mostri personali', manuali: 'mostri dei manuali' };
    const rows = Object.keys(lab).filter(k => k in add).map(k => `<tr><td>${lab[k]}</td><td class="n"><b>${add[k]}</b></td><td class="n">${skip[k]}</td></tr>`).join('');
    out.innerHTML = `<p class="ok">Pacchetto «${E(o.nome || file.name)}» importato.</p>
      <table class="pt"><thead><tr><th>Contenuto</th><th>Aggiunti</th><th>Già presenti, saltati</th></tr></thead><tbody>${rows}</tbody></table>`;
    drawHave();
  }

  function drawHave() {
    const n = counts(current());
    root.querySelector('#pk-have').innerHTML = PARTS.map(([k, l]) => `<label class="chk"><input type="checkbox" data-x="${k}" ${n[k] ? 'checked' : 'disabled'}> ${l} <small>(${n[k]})</small></label>`).join('');
  }

  function mount(el, comp) {
    C = comp; root = el;
    el.innerHTML = `<div class="view-head"><h2>Pacchetti</h2><p>Un unico file con tutto quello che serve: party, mappe, schede della Forgia, mostri personali e manuali importati. Crealo qui e dallo ai tuoi amici, o usalo per portare tutto su un altro dispositivo.</p></div>
      <div class="gen">
        <section class="panel gen-form"><h3>Importa un pacchetto</h3>
          <p class="hint">Si aggiunge solo quello che manca: ciò che hai già con lo stesso nome (un party, una mappa, una scheda, un mostro o un intero manuale) viene saltato, così puoi importare lo stesso pacchetto più volte senza doppioni.</p>
          <div class="btnrow"><button class="btn primary" id="pk-imp">Scegli il file del pacchetto</button><input type="file" id="pk-file" accept=".json,application/json" hidden></div>
          <div id="pk-out" aria-live="polite"></div>
        </section>
        <section class="panel gen-form"><h3>Crea un pacchetto</h3>
          <p class="hint">Mette in un file quello che hai su questo dispositivo.</p>
          <div id="pk-have"></div>
          <label class="f">Nome del pacchetto<input type="text" id="pk-name" maxlength="60" value="Pietralta"></label>
          <div class="btnrow"><button class="btn" id="pk-exp">Salva il pacchetto</button></div>
        </section>
      </div>`;
    C.PACKS.load().then(drawHave); drawHave();
    el.querySelector('#pk-file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importFile(f); });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'pk-imp') root.querySelector('#pk-file').click();
      else if (b.id === 'pk-exp') exportFile();
    });
  }
  return { mount, refresh: () => { if (root) C.PACKS.load().then(drawHave); } };
})();
