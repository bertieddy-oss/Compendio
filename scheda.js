/* Scheda del personaggio 5.5e interattiva */
'use strict';
var SCHEDA = (function () {
  const KEY = 'compendio-schede-v1';
  const AB = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
  const AB_FULL = { FOR: 'Forza', DES: 'Destrezza', COS: 'Costituzione', INT: 'Intelligenza', SAG: 'Saggezza', CAR: 'Carisma' };
  const ALIGN = ['Legale buono', 'Neutrale buono', 'Caotico buono', 'Legale neutrale', 'Neutrale', 'Caotico neutrale', 'Legale malvagio', 'Neutrale malvagio', 'Caotico malvagio'];
  const SIZES = ['Minuscola', 'Piccola', 'Media', 'Grande'];
  let C, root, store, sh, dataOk = false;

  /* ---------- modello ---------- */
  const blank = () => ({
    id: Math.random().toString(36).slice(2, 9), name: '', cls: '', sub: '', lvl: 1, species: '', bg: '', align: '', xp: '',
    abil: { FOR: 10, DES: 10, COS: 10, INT: 10, SAG: 10, CAR: 10 }, saves: {}, skills: {},
    ac: 10, initB: 0, speed: '9 m', size: 'Media', insp: false, hp: 10, hpMax: 10, hpTemp: 0, hd: '', hdSpent: 0, dsS: 0, dsF: 0,
    arm: { l: false, m: false, p: false, s: false }, weapProf: '', toolProf: '', langs: 'Comune',
    attacks: [], feats: [], featNotes: '', castStat: '', slots: {}, spells: [],
    look: '', story: '', equip: '', attune: ['', '', ''], coins: { mr: 0, ma: 0, me: 0, mo: 0, mp: 0 }
  });
  function loadStore() {
    store = C.STORE.get(KEY, null);
    if (!store || !Array.isArray(store.sheets) || !store.sheets.length) store = { sheets: [Object.assign(blank(), { name: 'Nuovo personaggio' })], cur: null };
    sh = store.sheets.find(s => s.id === store.cur) || store.sheets[0];
    store.sheets = store.sheets.map(s => Object.assign(blank(), s));
    sh = store.sheets.find(s => s.id === (sh && sh.id)) || store.sheets[0];
  }
  let saveT;
  function save() { clearTimeout(saveT); saveT = setTimeout(() => { store.cur = sh.id; if (!C.STORE.set(KEY, store)) C.toast('Non riesco a salvare: esporta la scheda in .json.'); }, 300); }

  /* ---------- calcoli ---------- */
  const mod = a => Math.floor(((+sh.abil[a] || 0) - 10) / 2);
  const pb = () => 2 + Math.floor((Math.max(1, Math.min(20, +sh.lvl || 1)) - 1) / 4);
  const sgn = C2 => (C2 >= 0 ? '+' : '') + C2;
  const SKILLS = () => Object.entries(C.SKILL).map(([k, v]) => ({ k, n: v[0], a: v[1] }));
  const skillVal = s => mod(s.a) + (+sh.skills[s.k] || 0) * pb();
  const findBy = (arr, n) => { const q = String(n || '').trim().toLowerCase(); return q ? arr.find(x => x.n.toLowerCase() === q && C.okGroup(x.g)) || arr.find(x => x.n.toLowerCase() === q) : null; };
  const clsObj = () => C.DATA.classes ? C.DATA.classes.find(c => c.n === sh.cls) : null;
  const atkBonus = a => (a.stat ? mod(a.stat) : 0) + (a.prof ? pb() : 0) + (+a.magic || 0);
  const atkDmg = a => { const m = (a.stat ? mod(a.stat) : 0) + (+a.magic || 0); return (a.dmg || '') + (a.dmg && m ? sgn(m) : ''); };

  function calc() {
    const set = (k, v) => root.querySelectorAll(`[data-c="${k}"]`).forEach(e => { e.textContent = v; });
    AB.forEach(a => { set('mod-' + a, sgn(mod(a))); set('sv-' + a, sgn(mod(a) + (sh.saves[a] ? pb() : 0))); });
    SKILLS().forEach(s => set('sk-' + s.k, sgn(skillVal(s))));
    set('pb', sgn(pb())); set('init', sgn(mod('DES') + (+sh.initB || 0)));
    set('pp', 10 + skillVal(SKILLS().find(s => s.k === 'perception')));
    const cs = sh.castStat; set('smod', cs ? sgn(mod(cs)) : '—'); set('sdc', cs ? 8 + pb() + mod(cs) : '—'); set('satk', cs ? sgn(pb() + mod(cs)) : '—');
    sh.attacks.forEach((a, i) => { set('ab-' + i, sgn(atkBonus(a))); set('dm-' + i, atkDmg(a)); });
    const c = clsObj(); set('hdtot', c && c.hd ? `${sh.lvl}d${c.hd}` : (sh.hd || '—'));
  }

  /* ---------- html ---------- */
  const E = s => C.esc(s);
  const inp = (k, v, o = {}) => `<input ${o.type ? `type="${o.type}"` : 'type="text"'} data-k="${k}" value="${E(v)}" ${o.list ? `list="${o.list}"` : ''} ${o.rr ? 'data-rr="1"' : ''} ${o.ph ? `placeholder="${E(o.ph)}"` : ''} ${o.min != null ? `min="${o.min}"` : ''} ${o.max != null ? `max="${o.max}"` : ''} aria-label="${E(o.al || k)}">`;
  const field = (lab, html, cls) => `<label class="${cls || ''}">${html}<span class="sub-l">${lab}</span></label>`;
  const box = (lab, html, cls) => /\bstat\b/.test(cls || '') ? `<div class="bx ${cls}">${html}<span class="lab2">${lab}</span></div>` : `<div class="bx ${cls || ''}"><span class="lab">${lab}</span>${html}</div>`;
  const blanks = (n, cols) => Array.from({ length: Math.max(0, n) }, () => `<tr class="blank-r">${'<td></td>'.repeat(cols)}</tr>`).join('');
  const dot = (key, v, sq) => `<button class="dot${sq ? ' sq' : ''}" data-dot="${key}" data-v="${v || 0}" aria-label="Competenza" aria-pressed="${!!v}"></button>`;
  const lk = (kind, name, label, extra) => `<button class="lk" data-lk="${kind}" data-n="${E(name)}">${E(label || name)}${extra ? ` <small>${E(extra)}</small>` : ''}</button>`;

  function datalists() {
    const D = C.DATA; const uniq = a => [...new Set(a)].sort((x, y) => x.localeCompare(y));
    const opt = a => a.map(n => `<option value="${E(n)}">`).join('');
    const wp = D.items.filter(i => (i.ty === 'M' || i.ty === 'R') && i.d1 && !i.m && !i.r && C.okGroup(i.g)).map(i => i.n);
    return `<datalist id="dl-sp">${opt(uniq(D.spells.filter(s => C.okGroup(s.g)).map(s => s.n)))}</datalist>
      <datalist id="dl-ft">${opt(uniq(D.feats.filter(s => C.okGroup(s.g)).map(s => s.n)))}</datalist>
      <datalist id="dl-wp">${opt(uniq(wp))}</datalist>
      <datalist id="dl-rc">${opt(uniq(D.races.filter(s => C.okGroup(s.g) && !/\(DMG\)/.test(s.n)).map(s => s.n)))}</datalist>
      <datalist id="dl-bg">${opt(uniq(D.backgrounds.filter(s => C.okGroup(s.g)).map(s => s.n)))}</datalist>`;
  }
  function abilityBox(a) {
    const sk = SKILLS().filter(s => s.a === a);
    return `<div class="bx c ab"><span class="lab">${AB_FULL[a]}</span>
      <div class="ab-top"><div class="ab-mod" data-c="mod-${a}"></div>
        <div class="ab-sc">${inp('abil.' + a, sh.abil[a], { type: 'number', min: 1, max: 30, al: 'Punteggio di ' + AB_FULL[a] })}<span class="sub-l">Punteggio</span></div></div>
      <div class="sk sv">${dot('save:' + a, sh.saves[a] ? 1 : 0, true)}<span class="val" data-c="sv-${a}"></span><span>Tiro salvezza</span></div>
      ${sk.map(s => `<div class="sk">${dot('skill:' + s.k, sh.skills[s.k])}<span class="val" data-c="sk-${s.k}"></span><span>${E(s.n)}</span></div>`).join('')}
    </div>`;
  }
  function featureChips() {
    const c = clsObj(); const out = [];
    if (c) {
      const seen = new Set();
      for (const f of c.f) { if (f[0] > sh.lvl || f[3] || C.SKIP_CF.test(f[1])) continue; const k = f[1].replace(/\s*\(.*\)$/, ''); if (seen.has(k)) continue; seen.add(k); out.push(lk('cf', f[1], f[1], f[0] + '°')); }
      const sub = c.sub.find(s => s.n === sh.sub);
      if (sub) { out.push(lk('sc', sub.n, sub.n, sub.lv + '°')); sub.f.filter(f => f[0] <= sh.lvl).forEach(f => out.push(lk('sf', f[1], f[1], f[0] + '°'))); }
    }
    return out.length ? out.join('') : '<span class="empty-s">Scegli classe e livello: i privilegi compaiono qui.</span>';
  }
  function speciesChips() {
    const r = findBy(C.DATA.races, sh.species);
    if (!r) return sh.species ? `<span class="lk off">${E(sh.species)}</span>` : '<span class="empty-s">Scegli la specie: i tratti compaiono qui.</span>';
    return lk('race', r.n, C.raceIt(r.n)) + r.tr.filter(t => !/^(Description|Age|Alignment|Size|Speed|Languages?|Ability Score Increase|Subrace)$/i.test(t[0])).map(t => lk('rt', t[0])).join('');
  }
  function render() {
    const c = clsObj();
    const subs = c ? c.sub.filter(s => C.okGroup(C.subGroup(s))) : [];
    const classes = C.DATA.classes.filter(x => C.okGroup(x.g) && x.hd);
    const bg = findBy(C.DATA.backgrounds, sh.bg);
    root.querySelector('.sh-wrap').innerHTML = `<div class="sheet">${datalists()}
    <section class="page" aria-label="Pagina 1">
      <div class="pg-title"><b>Scheda del personaggio</b><span>Compendio della Forgia · 5.5e</span></div>
      <div class="hd">
        <div class="bx big-in"><span class="lab">Nome del personaggio</span>${inp('name', sh.name, { al: 'Nome del personaggio' })}
          <div class="chips">${bg ? lk('bg', bg.n, 'Background: ' + bg.n) : ''}</div><label class="insp"><input type="checkbox" data-k="insp" ${sh.insp ? 'checked' : ''}> Ispirazione eroica</label></div>
        <div class="bx"><span class="lab">Identità</span><div class="hd-f">
          ${field('Classe', `<select data-k="cls" data-rr="1" aria-label="Classe"><option value="">—</option>${classes.map(x => `<option value="${E(x.n)}" ${x.n === sh.cls ? 'selected' : ''}>${E(C.clsIt(x.n))}</option>`).join('')}</select>`)}
          ${field('Sottoclasse', `<select data-k="sub" data-rr="1" aria-label="Sottoclasse"><option value="">—</option>${subs.map(s => `<option value="${E(s.n)}" ${s.n === sh.sub ? 'selected' : ''}>${E(s.n)}</option>`).join('')}</select>`)}
          ${field('Livello', inp('lvl', sh.lvl, { type: 'number', min: 1, max: 20, rr: 1, al: 'Livello' }))}
          ${field('Specie', inp('species', sh.species, { list: 'dl-rc', rr: 1, al: 'Specie' }))}
          ${field('Background', inp('bg', sh.bg, { list: 'dl-bg', rr: 1, al: 'Background' }))}
          ${field('Punti esperienza', inp('xp', sh.xp, { al: 'Punti esperienza' }))}
          ${field('Allineamento', `<select data-k="align" aria-label="Allineamento"><option value="">—</option>${ALIGN.map(a => `<option ${a === sh.align ? 'selected' : ''}>${a}</option>`).join('')}</select>`, 'w2')}
        </div></div>
      </div>
      <div class="cb">
        <div class="shield"><svg viewBox="0 0 100 110" preserveAspectRatio="none" aria-hidden="true"><path d="M50 3 94 16v34c0 28-19 46-44 57C25 96 6 78 6 50V16z" fill="#FFFDF8" stroke="#1E1B17" stroke-width="3"/><path d="M50 9 88 20v30c0 24-16 40-38 50C28 90 12 74 12 50V20z" fill="none" stroke="#CFC6B8" stroke-width="1.2"/></svg>
          <div class="in">${inp('ac', sh.ac, { type: 'number', min: 0, max: 40, al: 'Classe armatura' })}<span class="sub-l">Classe armatura</span></div></div>
        ${box('Iniziativa', `<div class="v" data-c="init"></div><label class="noprint"><span class="sub-l">bonus extra</span>${inp('initB', sh.initB, { type: 'number', al: 'Bonus extra iniziativa' })}</label>`, 'c stat')}
        ${box('Velocità', inp('speed', sh.speed, { al: 'Velocità' }), 'c stat')}
        ${box('Taglia', `<select data-k="size" aria-label="Taglia">${SIZES.map(s => `<option ${s === sh.size ? 'selected' : ''}>${s}</option>`).join('')}</select>`, 'c stat')}
        ${box('Percezione passiva', '<div class="v" data-c="pp"></div>', 'c stat')}
        ${box('Competenza', '<div class="v" data-c="pb"></div>', 'c stat')}
        ${box('Punti ferita', `<div class="hp"><label class="cur">${inp('hp', sh.hp, { type: 'number', al: 'PF attuali' })}<span class="sub-l">Attuali</span></label>
            <label>${inp('hpMax', sh.hpMax, { type: 'number', al: 'PF massimi' })}<span class="sub-l">Massimi</span></label>
            <label>${inp('hpTemp', sh.hpTemp, { type: 'number', al: 'PF temporanei' })}<span class="sub-l">Temporanei</span></label>
            <div class="quick"><input type="number" id="sh-q" min="0" aria-label="Quantità"><button class="mini-b del" data-a="dmg">Danno</button><button class="mini-b" data-a="heal">Cura</button></div></div>`)}
        ${box('Dadi vita', `<div class="hd2"><label><span class="v" data-c="hdtot"></span><span class="sub-l">Dadi vita</span></label>
            <label>${inp('hdSpent', sh.hdSpent, { type: 'number', min: 0, al: 'Dadi vita spesi' })}<span class="sub-l">Spesi</span></label></div>
            <span class="sub-l">Contro la morte</span><div class="ds"><div><b>Successi</b>${[1, 2, 3].map(i => dot('dsS:' + i, sh.dsS >= i ? 1 : 0)).join('')}</div><div><b>Fallimenti</b>${[1, 2, 3].map(i => dot('dsF:' + i, sh.dsF >= i ? 1 : 0)).join('')}</div></div>`)}
      </div>
      <div class="body1">
        <div class="col">${['FOR', 'DES', 'COS'].map(abilityBox).join('')}
          ${box('Competenze', `<div class="prof-l"><div class="r"><b class="sub-l">Armature</b>${[['l', 'Leggere'], ['m', 'Medie'], ['p', 'Pesanti'], ['s', 'Scudi']].map(([k, l]) => `<label><input type="checkbox" data-k="arm.${k}" ${sh.arm[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>
            ${field('Armi', inp('weapProf', sh.weapProf, { al: 'Competenze nelle armi' }))}${field('Strumenti', inp('toolProf', sh.toolProf, { al: 'Competenze negli strumenti' }))}</div>`)}
        </div>
        <div class="col">${['INT', 'SAG', 'CAR'].map(abilityBox).join('')}
          ${box('Lingue', inp('langs', sh.langs, { al: 'Lingue' }))}
        </div>
        <div class="col">
          ${box('Armi e trucchetti d\'attacco', `<div class="tw"><table class="st"><colgroup><col class="w-n"><col class="w-s ed"><col class="w-c ed"><col class="w-m ed"><col class="w-b"><col class="w-d"><col class="w-t ed"><col class="w-l ed"></colgroup>
            <thead><tr><th>Nome</th><th class="ed">Car.</th><th class="ed">Comp.</th><th class="ed">Magia</th><th>Colpire</th><th>Danni</th><th class="ed">Tipo</th><th class="ed"></th></tr></thead><tbody>
            ${sh.attacks.map((a, i) => `<tr><td>${inp(`attacks.${i}.name`, a.name, { list: 'dl-wp', rr: 1, al: 'Nome arma' })}</td>
              <td class="ed"><select data-k="attacks.${i}.stat" aria-label="Caratteristica">${['', ...AB].map(s => `<option value="${s}" ${s === a.stat ? 'selected' : ''}>${s || '—'}</option>`).join('')}</select></td>
              <td class="num ed"><input type="checkbox" data-k="attacks.${i}.prof" ${a.prof ? 'checked' : ''} aria-label="Competente"></td>
              <td class="ed">${inp(`attacks.${i}.magic`, a.magic || 0, { type: 'number', al: 'Bonus magico' })}</td>
              <td class="num" data-c="ab-${i}"></td>
              <td><span class="dmg-e">${inp(`attacks.${i}.dmg`, a.dmg, { al: 'Dado di danno', ph: '1d8' })}</span><span class="dmg-p"><b data-c="dm-${i}"></b> ${E(a.dtype)}</span></td>
              <td class="ed">${inp(`attacks.${i}.dtype`, a.dtype, { al: 'Tipo di danno' })}</td><td class="x ed"><button class="rm" data-a="rmAtk" data-i="${i}" aria-label="Togli">×</button></td></tr>`).join('')}${blanks(5 - sh.attacks.length, 3)}
            </tbody></table></div>${sh.attacks.length ? '<p class="empty-s noprint">«Colpire» e il danno finale si calcolano da caratteristica, competenza e magia.</p>' : '<p class="empty-s">Nessun attacco: aggiungine uno.</p>'}<button class="mini-b add" data-a="addAtk">+ Attacco</button>`)}
          ${box('Privilegi di classe', `<div class="chips">${featureChips()}</div>`)}
          ${box('Tratti della specie', `<div class="chips">${speciesChips()}</div>`)}
          ${box('Talenti', `<div class="feat-list">${sh.feats.map((f, i) => `<div class="feat-row">${inp(`feats.${i}`, f, { list: 'dl-ft', rr: 1, al: 'Talento' })}<button class="info" data-lk="feat" data-n="${E(f)}" aria-label="Descrizione">i</button><button class="rm" data-a="rmFeat" data-i="${i}" aria-label="Togli">×</button></div>`).join('')}</div>
            <button class="mini-b add" data-a="addFeat">+ Talento</button>
            <label><span class="sub-l">Altri privilegi e note</span><textarea data-k="featNotes" rows="4" aria-label="Altri privilegi e note">${E(sh.featNotes)}</textarea></label>`)}
        </div>
      </div>
    </section>
    <section class="page" aria-label="Pagina 2">
      <div class="pg-title"><b>Magia, inventario e storia</b><span>${E(sh.name || 'Personaggio')}</span></div>
      ${box('Incantesimi', `<div class="sc-top">
          ${field('Caratteristica', `<select data-k="castStat" aria-label="Caratteristica da incantatore"><option value="">—</option>${AB.filter(a => a !== 'FOR' && a !== 'DES' && a !== 'COS').map(a => `<option ${a === sh.castStat ? 'selected' : ''}>${a}</option>`).join('')}</select>`)}
          <div class="stat"><div class="v" data-c="smod"></div><span class="sub-l">Modificatore</span></div>
          <div class="stat"><div class="v" data-c="sdc"></div><span class="sub-l">CD tiro salvezza</span></div>
          <div class="stat"><div class="v" data-c="satk"></div><span class="sub-l">Bonus attacco</span></div></div>
        <h4 class="sub-l">Slot incantesimo</h4><div class="slots">${Array.from({ length: 9 }, (_, i) => { const L = i + 1, s = sh.slots[L] || { t: 0, u: 0 };
          return `<div class="slot"><b>${L}°</b>${inp(`slots.${L}.t`, s.t || 0, { type: 'number', min: 0, max: 9, rr: 1, al: `Slot di ${L}° livello` })}<div class="pips">${Array.from({ length: +s.t || 0 }, (_, j) => `<button class="pip${j < (s.u || 0) ? ' on' : ''}" data-pip="${L}:${j}" aria-label="Slot usato"></button>`).join('')}</div></div>`; }).join('')}</div>`)}
      <div class="body2">
        ${box('Trucchetti e incantesimi preparati', `<div class="tw"><table class="st"><colgroup><col class="w-l"><col class="w-n"><col class="w-c"><col><col><col><col class="w-l"><col class="w-l ed"></colgroup><thead><tr><th>Liv.</th><th>Nome</th><th>Prep.</th><th>Tempo</th><th>Gittata</th><th>Note</th><th></th><th class="ed"></th></tr></thead><tbody>
          ${sh.spells.map((s, i) => { const d = findBy(C.DATA.spells, s.name);
            return `<tr><td class="num">${inp(`spells.${i}.lvl`, s.lvl, { type: 'number', min: 0, max: 9, al: 'Livello' })}</td>
              <td>${inp(`spells.${i}.name`, s.name, { list: 'dl-sp', rr: 1, al: 'Incantesimo' })}${d ? `${/concentration/i.test(d.du) ? '<span class="tagc">C</span>' : ''}${d.ri ? '<span class="tagc">R</span>' : ''}${/\bM\b/.test(d.co) ? '<span class="tagc">M</span>' : ''}` : ''}</td>
              <td class="num"><input type="checkbox" data-k="spells.${i}.prep" ${s.prep ? 'checked' : ''} aria-label="Preparato"></td>
              <td class="sm">${E(d ? timeIt(d.ti) : '')}</td><td class="sm">${E(d ? rangeIt(d.ra) : '')}</td><td>${inp(`spells.${i}.notes`, s.notes, { al: 'Note' })}</td>
              <td class="x">${d ? `<button class="info" data-lk="spell" data-n="${E(d.n)}" aria-label="Descrizione">i</button>` : ''}</td><td class="x ed"><button class="rm" data-a="rmSp" data-i="${i}" aria-label="Togli">×</button></td></tr>`; }).join('')}${blanks(24 - sh.spells.length, 7)}
          </tbody></table></div>${sh.spells.length ? '' : '<p class="empty-s">Nessun incantesimo.</p>'}<button class="mini-b add" data-a="addSp">+ Incantesimo</button>
          <p class="empty-s noprint">C = concentrazione, R = rituale, M = componente materiale.</p>`)}
        <div class="col">
          ${box('Aspetto', `<textarea data-k="look" rows="4" aria-label="Aspetto">${E(sh.look)}</textarea>`)}
          ${box('Personalità e storia', `<textarea data-k="story" rows="7" aria-label="Personalità e storia">${E(sh.story)}</textarea>`)}
          ${box('Equipaggiamento', `<textarea data-k="equip" rows="7" aria-label="Equipaggiamento">${E(sh.equip)}</textarea>`)}
          ${box('Oggetti in sintonia', `<div class="att">${[0, 1, 2].map(i => inp(`attune.${i}`, sh.attune[i], { al: 'Oggetto in sintonia ' + (i + 1) })).join('')}</div>`)}
          ${box('Monete', `<div class="coins">${[['mr', 'MR'], ['ma', 'MA'], ['me', 'ME'], ['mo', 'MO'], ['mp', 'MP']].map(([k, l]) => field(l, inp('coins.' + k, sh.coins[k], { type: 'number', min: 0, al: l }))).join('')}</div>`)}
        </div>
      </div>
    </section></div>`;
    calc();
  }

  /* ---------- modifiche ---------- */
  function setPath(path, v) {
    const p = path.split('.'); let o = sh;
    for (let i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) o[p[i]] = /^\d+$/.test(p[i + 1]) ? [] : {}; o = o[p[i]]; }
    o[p[p.length - 1]] = v;
  }
  function valueOf(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'number') { const n = parseInt(el.value, 10); return isNaN(n) ? 0 : n; }
    return el.value;
  }
  function onStructural(path) {
    const c = clsObj();
    if (path === 'cls') {
      sh.sub = '';
      if (c) {
        const pr = (c.pr || '').split(',').map(x => x.trim());
        sh.saves = {}; pr.filter(x => /^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)$/i.test(x)).forEach(x => { sh.saves[C.statOf(x)] = true; });
        sh.castStat = c.sa && c.sa !== 'None' ? C.statOf(c.sa) : '';
        const arm = norm(c.arm); sh.arm = { l: /light/.test(arm), m: /medium/.test(arm), p: /heavy/.test(arm), s: /shield/.test(arm) };
        if (!sh.weapProf) sh.weapProf = c.wp || '';
      }
    }
    if ((path === 'cls' || path === 'lvl' || path === 'sub') && c) {
      sh.lvl = Math.max(1, Math.min(20, +sh.lvl || 1));
      const casters = /Bard|Cleric|Druid|Sorcerer|Wizard|Paladin|Ranger|Artificer/.test(c.n) || (/Fighter|Rogue/.test(c.n) && /Eldritch Knight|Arcane Trickster/.test(sh.sub));
      if (casters) { const row = String(c.sl[sh.lvl] || '').split(',').map(x => parseInt(x, 10) || 0); for (let L = 1; L <= 9; L++) { const t = row[L] || 0; sh.slots[L] = { t, u: Math.min((sh.slots[L] || {}).u || 0, t) }; } }
      if (c.n === 'Warlock') { const P = [0, [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]][sh.lvl]; for (let L = 1; L <= 9; L++) sh.slots[L] = { t: L === P[1] ? P[0] : 0, u: 0 }; }
    }
    if (path === 'species') {
      const r = findBy(C.DATA.races, sh.species);
      if (r) { const ft = parseInt(r.sp, 10) || 30; sh.speed = String(Math.round(ft * 0.3 * 10) / 10).replace('.', ',') + ' m'; sh.size = r.sz === 'S' ? 'Piccola' : 'Media'; }
    }
    const am = path.match(/^attacks\.(\d+)\.name$/);
    if (am) {
      const a = sh.attacks[+am[1]]; const it = findBy(C.DATA.items, a.name);
      if (it && it.d1) { a.dmg = it.d1; a.dtype = C.DMG_CODE[it.dt] || it.dt || ''; const fin = /\bF\b/.test(it.p || '') ; a.stat = it.ty === 'R' ? 'DES' : (fin && mod('DES') > mod('FOR') ? 'DES' : 'FOR'); a.prof = true; }
      else { const sp = findBy(C.DATA.spells, a.name); if (sp) { const f = C.spellToForgia(sp); a.dmg = f.dmg; a.dtype = f.dtype; a.stat = sh.castStat || 'CAR'; a.prof = true; } }
    }
    const sm = path.match(/^spells\.(\d+)\.name$/);
    if (sm) { const s = sh.spells[+sm[1]]; const d = findBy(C.DATA.spells, s.name); if (d) s.lvl = d.l; }
  }
  const norm = s => String(s || '').toLowerCase();
  const timeIt = t => String(t || '').replace(/, which.*$/i, '').replace(/bonus action/i, 'azione bonus').replace(/reaction/i, 'reazione').replace(/actions?/i, 'azione').replace(/minutes?/i, 'min').replace(/hours?/i, 'ore');
  const rangeIt = r => String(r || '').replace(/(\d+)\s*(feet|foot|ft\.?)/gi, (_, n) => String(Math.round(n * 0.3 * 10) / 10).replace('.', ',') + ' m').replace(/(\d+)\s*miles?/gi, '$1 mi').replace(/^Self/i, 'Sé').replace(/^Touch/i, 'Contatto').replace(/^Sight/i, 'Vista').replace(/Unlimited/i, 'Illimitata').replace(/Special/i, 'Speciale');

  /* ---------- dettagli dal compendio ---------- */
  function openLink(kind, n) {
    const D = C.DATA; const c = clsObj();
    const show = (t, html) => C.openDlg(t, html);
    const strip = h => h.replace(/<h2[^>]*>.*?<\/h2>/, '');
    if (kind === 'spell') { const s = findBy(D.spells, n); if (s) { show(s.n, strip(C.spellHTML(s))); C.bindSpell(s, document.querySelector('#dlg .dlg-b')); return; } }
    if (kind === 'feat') { const f = findBy(D.feats, n); if (f) return show(f.n, `${f.pre ? `<p class="d-sub">Prerequisito: ${E(f.pre)}</p>` : ''}${C.fmt(f.x)}<p class="d-src">Fonte: ${E(f.s)}</p>`); }
    if (kind === 'bg') { const b = findBy(D.backgrounds, n); if (b) return show(b.n, b.tr.map(t => `<h4>${E(t[0])}</h4>${C.fmt(t[1])}`).join('')); }
    if (kind === 'race') { const r = findBy(D.races, n); if (r) return show(C.raceIt(r.n), r.tr.map(t => `<h4>${E(t[0])}</h4>${C.fmt(t[1])}`).join('')); }
    if (kind === 'rt') { const r = findBy(D.races, sh.species); const t = r && r.tr.find(x => x[0] === n); if (t) return show(t[0], C.fmt(t[1])); }
    if (kind === 'cf' && c) { const f = c.f.find(x => x[1] === n); if (f) return show(f[1], C.fmt(f[2])); }
    if (kind === 'sc' && c) { const s = c.sub.find(x => x.n === n); if (s) return show(s.n, C.fmt(s.x)); }
    if (kind === 'sf' && c) { const s = c.sub.find(x => x.n === sh.sub); const f = s && s.f.find(x => x[1] === n); if (f) return show(f[1], C.fmt(f[2])); }
    C.toast(n ? `«${n}» non è nel Compendio.` : 'Scrivi prima un nome.');
  }

  /* ---------- Forgia ---------- */
  function toForgia() {
    const c = clsObj();
    const ch = C.blankChar({ name: sh.name || 'Personaggio', type: 'PG', cls: `${c ? C.clsIt(c.n) : ''} ${sh.lvl}${sh.sub ? ' (' + sh.sub + ')' : ''}`.trim(), race: sh.species ? C.raceIt(sh.species) : '',
      hp: +sh.hp || 1, hpMax: +sh.hpMax || 1, acMode: String(+sh.ac || 10), prof: pb(), speed: sh.speed, stats: Object.assign({}, sh.abil), saves: AB.filter(a => sh.saves[a]), castStat: sh.castStat });
    ch.weapons = sh.attacks.filter(a => a.name && a.dmg).map(a => ({ id: Math.random().toString(36).slice(2, 10), name: a.name, stat: a.stat, fixed: null, dmg: a.dmg, dtype: a.dtype || '', prof: !!a.prof, magic: +a.magic || 0 }));
    for (let L = 1; L <= 9; L++) if (sh.slots[L] && +sh.slots[L].t > 0) ch.slots[L] = +sh.slots[L].t;
    ch.spells = sh.spells.map(s => findBy(C.DATA.spells, s.name)).filter(Boolean).map(C.spellToForgia);
    return ch;
  }

  /* ---------- stampa e PDF ---------- */
  const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  function fitTextareas(on) { root.querySelectorAll('.sheet textarea').forEach(t => { t.rows = on ? Math.max(2, Math.ceil(t.scrollHeight / 20)) : t.rows; }); }
  async function exportPdf(btn) {
    const old = btn.textContent; btn.disabled = true; btn.textContent = 'Preparo il PDF…';
    const sheet = root.querySelector('.sheet');
    try {
      if (!window.html2canvas) await loadScript('html2canvas.min.js');
      if (!window.jspdf) await loadScript('jspdf.umd.min.js');
      sheet.classList.add('pm'); await document.fonts.ready; await frame();
      const pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pages = [...sheet.querySelectorAll('.page')];
      for (let i = 0; i < pages.length; i++) {
        const cv = await window.html2canvas(pages[i], { scale: 2, backgroundColor: '#FBF8F1', logging: false, useCORS: true });
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297);
      }
      sheet.classList.remove('pm');
      const blob = pdf.output('blob'); const name = (sh.name || 'scheda').replace(/[\\/:*?"<>|]+/g, '').slice(0, 60) + '.pdf';
      const d = await C.downloads();
      if (d) { try { await d.save({ filename: name, data: blob }); C.toast('Scheda pronta'); } catch (e) { C.toast(e && e.code === 'declined' ? 'Salvataggio annullato.' : 'Non riesco a salvare il file qui.'); } }
      else { const url = URL.createObjectURL(blob); C.openDlg('PDF della scheda', `<p class="hint">Qui il salvataggio dei file non è disponibile.</p><p><a href="${url}" target="_blank" rel="noopener">Apri il PDF</a></p>`); }
    } catch (e) { sheet.classList.remove('pm'); C.toast('Non riesco a creare il PDF.'); }
    finally { btn.disabled = false; btn.textContent = old; }
  }
  async function printNow() {
    const sheet = root.querySelector('.sheet');
    document.body.classList.add('printing'); sheet.classList.add('pm'); await document.fonts.ready; await frame();
    const done = () => { document.body.classList.remove('printing'); sheet.classList.remove('pm'); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    try { window.print(); } catch (e) { done(); C.toast('La stampa non è disponibile qui: usa «Salva PDF».'); }
    setTimeout(() => { if (!matchMedia('print').matches) done(); }, 1500);
  }

  /* ---------- montaggio ---------- */
  function toolbar() {
    root.querySelector('.sh-tools').innerHTML = `<label class="f">Personaggio<select id="sh-sel">${store.sheets.map(s => `<option value="${s.id}" ${s.id === sh.id ? 'selected' : ''}>${E(s.name || 'Senza nome')}${s.cls ? ' · ' + E(C.clsIt(s.cls)) + ' ' + E(s.lvl) : ''}</option>`).join('')}</select></label>
      <button class="btn small" data-t="new">Nuova</button><button class="btn small" data-t="dup">Duplica</button><button class="btn small" data-t="del">Elimina</button>
      ${window.claude ? '' : '<button class="btn small" data-t="print">Stampa</button>'}<button class="btn small primary" data-t="pdf">Salva PDF</button>
      <button class="btn small" data-t="forgia">Invia alla Forgia</button><button class="btn small" data-t="json">Esporta .json</button>
      <label class="btn small" for="sh-file">Importa .json</label><input type="file" id="sh-file" accept=".json,application/json" hidden>`;
  }
  async function mount(el, comp) {
    C = comp; root = el;
    el.innerHTML = `<div class="view-head"><h2>Scheda del personaggio</h2><p>Scheda 5.5e da compilare: i valori si calcolano da soli e ogni privilegio, talento o incantesimo si apre dal Compendio con un tocco. Si stampa su due fogli A4.</p></div><p class="loading">Caricamento…</p>`;
    try { await C.loadMany(['classes', 'races', 'spells', 'feats', 'backgrounds', 'items'], el.querySelector('.loading')); dataOk = true; }
    catch (e) { el.querySelector('.loading').textContent = 'Non riesco a caricare i dati del Compendio.'; return; }
    loadStore();
    el.innerHTML = `<div class="view-head"><h2>Scheda del personaggio</h2><p>Scheda 5.5e da compilare: i valori si calcolano da soli e ogni privilegio, talento o incantesimo si apre dal Compendio con un tocco. Si stampa su due fogli A4.</p></div>
      <div class="sh-tools"></div><div class="sh-wrap"></div>`;
    toolbar(); render();
    el.addEventListener('input', e => { const t = e.target; if (!t.dataset.k || t.dataset.rr) return; setPath(t.dataset.k, valueOf(t)); calc(); save(); });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'sh-sel') { sh = store.sheets.find(s => s.id === t.value); render(); save(); return; }
      if (t.id === 'sh-file') { importJson(t.files[0]).finally(() => { t.value = ''; }); return; }
      if (!t.dataset.k) return;
      setPath(t.dataset.k, valueOf(t));
      if (t.dataset.rr || t.tagName === 'SELECT' && /^(cls|sub)$/.test(t.dataset.k)) { onStructural(t.dataset.k); render(); }
      else calc();
      if (t.dataset.k === 'name' || t.dataset.k === 'cls' || t.dataset.k === 'lvl') toolbar();
      save();
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.dot) {
        const [k, v] = b.dataset.dot.split(':');
        if (k === 'save') { sh.saves[v] = !sh.saves[v]; b.dataset.v = sh.saves[v] ? 1 : 0; }
        else if (k === 'skill') { sh.skills[v] = ((+sh.skills[v] || 0) + 1) % 3; b.dataset.v = sh.skills[v]; }
        else { const n = +v; sh[k] = sh[k] >= n ? n - 1 : n; render(); save(); return; }
        b.setAttribute('aria-pressed', b.dataset.v !== '0'); calc(); save(); return;
      }
      if (b.dataset.pip) { const [L, j] = b.dataset.pip.split(':').map(Number); const s = sh.slots[L]; s.u = s.u > j ? j : j + 1; render(); save(); return; }
      if (b.dataset.lk) { openLink(b.dataset.lk, b.dataset.n); return; }
      const a = b.dataset.a;
      if (a === 'addAtk') { sh.attacks.push({ name: '', stat: 'FOR', prof: true, magic: 0, dmg: '', dtype: '' }); render(); save(); }
      else if (a === 'rmAtk') { sh.attacks.splice(+b.dataset.i, 1); render(); save(); }
      else if (a === 'addSp') { sh.spells.push({ name: '', lvl: 0, prep: false, notes: '' }); render(); save(); }
      else if (a === 'rmSp') { sh.spells.splice(+b.dataset.i, 1); render(); save(); }
      else if (a === 'addFeat') { sh.feats.push(''); render(); save(); }
      else if (a === 'rmFeat') { sh.feats.splice(+b.dataset.i, 1); render(); save(); }
      else if (a === 'dmg' || a === 'heal') {
        const q = Math.max(0, parseInt(root.querySelector('#sh-q').value, 10) || 0); if (!q) return;
        if (a === 'dmg') { let r = q; const t = Math.min(+sh.hpTemp || 0, r); sh.hpTemp = (+sh.hpTemp || 0) - t; r -= t; sh.hp = Math.max(0, (+sh.hp || 0) - r); }
        else sh.hp = Math.min(+sh.hpMax || 0, (+sh.hp || 0) + q);
        render(); save();
      }
      const t = b.dataset.t;
      if (t === 'new') { sh = Object.assign(blank(), { name: 'Nuovo personaggio' }); store.sheets.unshift(sh); toolbar(); render(); save(); }
      else if (t === 'dup') { sh = Object.assign(JSON.parse(JSON.stringify(sh)), { id: Math.random().toString(36).slice(2, 9), name: (sh.name || 'Personaggio') + ' (copia)' }); store.sheets.unshift(sh); toolbar(); render(); save(); }
      else if (t === 'del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Elimina'; }, 3000); return; }
        store.sheets = store.sheets.filter(s => s.id !== sh.id); if (!store.sheets.length) store.sheets.push(Object.assign(blank(), { name: 'Nuovo personaggio' }));
        sh = store.sheets[0]; toolbar(); render(); save();
      }
      else if (t === 'pdf') exportPdf(b);
      else if (t === 'print') printNow();
      else if (t === 'forgia') C.addToForgia([toForgia()]);
      else if (t === 'json') saveJson();
    });
  }
  async function saveJson() {
    const d = await C.downloads(); const txt = JSON.stringify({ tipo: 'scheda-compendio', versione: 1, scheda: sh }, null, 1);
    const name = (sh.name || 'scheda').replace(/[\\/:*?"<>|]+/g, '').slice(0, 60) + '.json';
    if (d) { try { await d.save({ filename: name, data: txt }); } catch (e) { C.toast('Salvataggio annullato.'); } }
    else C.copyText(txt, 'Copia questo testo per conservare la scheda');
  }
  async function importJson(f) {
    if (!f) return;
    try {
      const o = JSON.parse(await f.text()); const s = o && o.scheda;
      if (!s || typeof s !== 'object' || !s.abil) throw new Error('formato');
      const n = Object.assign(blank(), s, { id: Math.random().toString(36).slice(2, 9) });
      n.name = String(n.name || '').slice(0, 80);
      store.sheets.unshift(n); sh = n; toolbar(); render(); save(); C.toast(`«${n.name || 'Scheda'}» importata`);
    } catch (e) { C.toast('Questo file non è una scheda del Compendio.'); }
  }
  return { mount, refresh: () => { if (dataOk && root) render(); } };
})();
