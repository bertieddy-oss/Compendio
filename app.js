/* Compendio della Forgia — logica della pagina */
{
'use strict';

/* ================= utilità ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const uid = () => Math.random().toString(36).slice(2, 10);
const mod = v => Math.floor(((+v || 0) - 10) / 2);
const sgn = n => (n >= 0 ? '+' : '') + n;
const rnd = n => 1 + Math.floor(Math.random() * n);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const fmtN = n => Number(n).toLocaleString('it-IT');
const ftToM = ft => { const m = Math.round(ft * 0.3 * 10) / 10; return String(m).replace('.', ','); };
const speedIt = s => String(s || '').replace(/\bwalk\s*/i, '').replace(/(\d+)\s*ft\.?/g, (_, n) => ftToM(+n) + ' m')
  .replace(/\bfly\b/gi, 'volo').replace(/\bswim\b/gi, 'nuoto').replace(/\bclimb\b/gi, 'scalata').replace(/\bburrow\b/gi, 'scavo').replace(/\(hover\)/gi, '(fluttuare)');

const STORE = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};
const SET = Object.assign({ uff: true, ua: false, extra: false, pers: true }, STORE.get('compendio-fonti', {}));
const okGroup = g => !!SET[g || 'uff'];

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2800); }
const dlg = $('#dlg');
function openDlg(title, html) {
  dlg.innerHTML = `<div class="dlg-h"><h2>${esc(title)}</h2><button class="btn small" data-close>Chiudi</button></div><div class="dlg-b">${html}</div>`;
  dlg.showModal();
  afterRender(dlg.querySelector('.dlg-b'));
}
function afterRender(el) { try { if (window.IMMAGINI) IMMAGINI.fill(el); if (window.TRAD && TRAD.on) TRAD.translateIn(el); } catch (e) {} }
window.toastMsg = m => toast(m);
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
function copyText(text, label) {
  const fallback = () => { openDlg(label || 'Copia il testo', `<p class="hint">Seleziona e copia il testo.</p><textarea rows="14" readonly>${esc(text)}</textarea>`); const t = $('textarea', dlg); t.focus(); t.select(); };
  try { navigator.clipboard.writeText(text).then(() => toast('Copiato negli appunti'), fallback); } catch (e) { fallback(); }
}

/* ================= traduzioni ================= */
const SIZE = { T: 'Minuscola', S: 'Piccola', M: 'Media', L: 'Grande', H: 'Enorme', G: 'Mastodontica' };
const MTYPE = { aberration: 'Aberrazione', beast: 'Bestia', celestial: 'Celestiale', construct: 'Costrutto', dragon: 'Drago', elemental: 'Elementale', fey: 'Folletto', fiend: 'Immondo', giant: 'Gigante', humanoid: 'Umanoide', monstrosity: 'Mostruosità', ooze: 'Melma', plant: 'Vegetale', undead: 'Non morto', swarm: 'Sciame', vehicle: 'Veicolo' };
const SCHOOL = { A: 'Abiurazione', C: 'Evocazione', D: 'Divinazione', EN: 'Ammaliamento', EV: 'Invocazione', I: 'Illusione', N: 'Necromanzia', T: 'Trasmutazione' };
const ITYPE = { G: 'Equipaggiamento', $: 'Tesoro o merce', M: 'Arma da mischia', R: 'Arma a distanza', A: 'Munizioni', LA: 'Armatura leggera', MA: 'Armatura media', HA: 'Armatura pesante', S: 'Scudo', P: 'Pozione', RD: 'Verga', RG: 'Anello', ST: 'Bastone', SC: 'Pergamena', W: 'Oggetto meraviglioso', WD: 'Bacchetta' };
const ICAT = { armi: ['Armi', ['M', 'R', 'A']], armature: ['Armature e scudi', ['LA', 'MA', 'HA', 'S']], pozioni: ['Pozioni', ['P']], anelli: ['Anelli', ['RG']], bacchette: ['Bacchette, verghe e bastoni', ['WD', 'RD', 'ST']], meraviglie: ['Oggetti meravigliosi', ['W']], pergamene: ['Pergamene', ['SC']], equip: ['Equipaggiamento', ['G']], tesori: ['Tesori e merci', ['$']] };
const RAR = { common: 'Comune', uncommon: 'Non comune', rare: 'Raro', 'very rare': 'Molto raro', legendary: 'Leggendario', artifact: 'Artefatto' };
const RAR_ORDER = ['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact'];
const IPROP = { A: 'munizioni', F: 'accurata', H: 'pesante', L: 'leggera', LD: 'ricarica', R: 'portata', S: 'speciale', T: 'da lancio', '2H': 'a due mani', V: 'versatile', M: 'marziale', RLD: 'ricarica', BF: 'raffica' };
const DMG = { acid: 'acido', bludgeoning: 'contundente', cold: 'freddo', fire: 'fuoco', force: 'forza', lightning: 'fulmine', necrotic: 'necrotico', piercing: 'perforante', poison: 'veleno', psychic: 'psichico', radiant: 'radiante', slashing: 'tagliente', thunder: 'tuono' };
const DMG_CODE = { A: 'acido', B: 'contundente', C: 'freddo', F: 'fuoco', O: 'forza', L: 'fulmine', N: 'necrotico', P: 'perforante', I: 'veleno', Y: 'psichico', R: 'radiante', S: 'tagliente', T: 'tuono' };
const dmgIt = s => String(s || '').replace(/\b(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\b/gi, m => DMG[m.toLowerCase()])
  .replace(/from nonmagical attacks/gi, 'da attacchi non magici').replace(/that aren't silvered/gi, 'non argentati').replace(/that aren't adamantine/gi, 'non adamantini').replace(/\band\b/g, 'e');
const ENV = { arctic: 'Artico', coastal: 'Costa', desert: 'Deserto', forest: 'Foresta', grassland: 'Prateria', hill: 'Colline', mountain: 'Montagna', swamp: 'Palude', underdark: 'Sottosuolo', underwater: 'Sott\'acqua', urban: 'Città', any: 'Ovunque' };
const ABIL = ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR'];
const ABIL_EN = { str: 'FOR', dex: 'DES', con: 'COS', int: 'INT', wis: 'SAG', cha: 'CAR', for: 'FOR', des: 'DES', cos: 'COS', sag: 'SAG', car: 'CAR' };
const statOf = s => ABIL_EN[norm(s).slice(0, 3)] || '';
const CLS = { Artificer: 'Artefice', Barbarian: 'Barbaro', Bard: 'Bardo', Cleric: 'Chierico', Druid: 'Druido', Fighter: 'Guerriero', Monk: 'Monaco', Paladin: 'Paladino', Ranger: 'Ranger', Rogue: 'Ladro', Sorcerer: 'Stregone', Warlock: 'Warlock', Wizard: 'Mago', 'Blood Hunter': 'Cacciatore di sangue', 'Mystic (UA)': 'Mistico (UA)' };
const clsIt = n => CLS[n] || CLS[String(n).split(' (')[0]] && (CLS[String(n).split(' (')[0]] + ' ' + String(n).slice(String(n).indexOf(' ('))) || n;
const RACE = { 'Human': 'Umano', 'Human (Variant)': 'Umano (variante)', 'Elf (High)': 'Elfo alto', 'High Elf': 'Elfo alto', 'Elf (Wood)': 'Elfo dei boschi', 'Elf (Drow)': 'Drow', 'Dwarf (Hill)': 'Nano delle colline', 'Hill Dwarf': 'Nano delle colline', 'Dwarf (Mountain)': 'Nano delle montagne', 'Halfling (Lightfoot)': 'Halfling piedelesto', 'Lightfoot Halfling': 'Halfling piedelesto', 'Halfling (Stout)': 'Halfling tozzo', 'Gnome (Forest)': 'Gnomo delle foreste', 'Gnome (Rock)': 'Gnomo delle rocce', 'Rock Gnome': 'Gnomo delle rocce', 'Half-Elf': 'Mezzelfo', 'Half-Orc': 'Mezzorco', 'Dragonborn': 'Dragonide', 'Tiefling': 'Tiefling', 'Goliath': 'Goliath', 'Orc': 'Orco', 'Goblin': 'Goblin', 'Hobgoblin': 'Hobgoblin', 'Bugbear': 'Bugbear', 'Kobold': 'Coboldo', 'Tabaxi': 'Tabaxi', 'Firbolg': 'Firbolg', 'Kenku': 'Kenku', 'Lizardfolk': 'Uomo lucertola', 'Tortle': 'Tortle', 'Triton': 'Tritone', 'Genasi (Air)': 'Genasi dell\'aria', 'Genasi (Earth)': 'Genasi della terra', 'Genasi (Fire)': 'Genasi del fuoco', 'Genasi (Water)': 'Genasi dell\'acqua', 'Changeling': 'Mutaforma', 'Warforged': 'Forgiato', 'Centaur': 'Centauro', 'Minotaur': 'Minotauro', 'Satyr': 'Satiro', 'Yuan-ti Pureblood': 'Yuan-ti purosangue', 'Gith (Githyanki)': 'Githyanki', 'Gith (Githzerai)': 'Githzerai', 'Aasimar (Protector)': 'Aasimar protettore', 'Aasimar (Scourge)': 'Aasimar flagello', 'Aasimar (Fallen)': 'Aasimar caduto', 'Shifter (Beasthide)': 'Cangiante (pelle di bestia)', 'Shifter (Longtooth)': 'Cangiante (zanne lunghe)', 'Shifter (Swiftstride)': 'Cangiante (passo rapido)', 'Shifter (Wildhunt)': 'Cangiante (caccia selvaggia)', 'Aarakocra': 'Aarakocra', 'Locathah': 'Locathah', 'Grung': 'Grung', 'Kalashtar': 'Kalashtar', 'Loxodon': 'Loxodon', 'Vedalken': 'Vedalken', 'Leonin': 'Leonin', 'Custom Lineage': 'Lignaggio personalizzato' };
const raceIt = n => RACE[n] || n;
const SKILL = { 'acrobatics': ['Acrobazia', 'DES'], 'animal handling': ['Addestrare animali', 'SAG'], 'arcana': ['Arcano', 'INT'], 'athletics': ['Atletica', 'FOR'], 'deception': ['Inganno', 'CAR'], 'history': ['Storia', 'INT'], 'insight': ['Intuizione', 'SAG'], 'intimidation': ['Intimidire', 'CAR'], 'investigation': ['Indagare', 'INT'], 'medicine': ['Medicina', 'SAG'], 'nature': ['Natura', 'INT'], 'perception': ['Percezione', 'SAG'], 'performance': ['Intrattenere', 'CAR'], 'persuasion': ['Persuasione', 'CAR'], 'religion': ['Religione', 'INT'], 'sleight of hand': ['Rapidità di mano', 'DES'], 'stealth': ['Furtività', 'DES'], 'survival': ['Sopravvivenza', 'SAG'] };
const ALIGN_IT = s => String(s || '').replace(/\blawful\b/i, 'legale').replace(/\bchaotic\b/i, 'caotico').replace(/\bneutral\b/gi, 'neutrale').replace(/\bgood\b/i, 'buono').replace(/\bevil\b/i, 'malvagio').replace(/\bunaligned\b/i, 'senza allineamento').replace(/\bany alignment\b/i, 'qualsiasi allineamento').replace(/\bany\b/i, 'qualsiasi');

const CR_LIST = ['0', '1/8', '1/4', '1/2', ...Array.from({ length: 30 }, (_, i) => String(i + 1))];
const crNum = s => { s = String(s || '').trim(); if (!s) return -1; if (s.includes('/')) { const [a, b] = s.split('/'); return +a / +b; } return +s; };
const XP = { '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 25: 75000, 26: 90000, 27: 105000, 28: 120000, 29: 135000, 30: 155000 };
const profByCR = c => { const n = crNum(c); return n < 5 ? 2 : n < 9 ? 3 : n < 13 ? 4 : n < 17 ? 5 : n < 21 ? 6 : n < 25 ? 7 : n < 29 ? 8 : 9; };
const mtypeBase = t => norm(t).split(/[\s,(]/)[0];
const lvlLabel = l => l === 0 ? 'Trucchetto' : `${l}° livello`;
const rarCls = r => r ? 'rar-' + r.replace(' ', '-') : '';

/* ================= mostri personalizzati ================= */
const PERS_KEY = 'compendio-mostri-personali-v1';
/* pacchetti di mostri importati da file (es. un manuale intero): stanno in IndexedDB, che regge molti più dati di localStorage */
const PACKS = {
  db: null, list: [],
  open() { if (!this.db) this.db = new Promise((res, rej) => { try { const r = indexedDB.open('compendio-pacchetti', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); return this.db; },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('p', mode), st = t.objectStore('p'); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); },
  async load() { try { const all = await this.tx('readonly', st => st.getAll()); this.list = (all || []).filter(p => p && Array.isArray(p.monsters)); } catch (e) { this.list = []; } syncCustom(); return this.list; },
  async put(name, monsters) { await this.tx('readwrite', st => st.put({ name, monsters, at: Date.now() }, name)); return this.load(); },
  async del(name) { await this.tx('readwrite', st => st.delete(name)); return this.load(); }
};
const customMonsters = () => [...(STORE.get(PERS_KEY, []) || []), ...PACKS.list.flatMap(p => p.monsters.map(m => Object.assign({}, m, { pk: p.name })))].map(m => Object.assign({}, m, { g: 'pers', cu: 1 }));
function syncCustom() {
  const arr = DATA.monsters; if (!arr) return;
  for (let i = arr.length - 1; i >= 0; i--) if (arr[i].cu) arr.splice(i, 1);
  const base = arr.length; customMonsters().forEach((m, k) => { m._i = base + k; arr.push(m); });
  if (VIEWS.mostri && VIEWS.mostri.refresh) VIEWS.mostri.refresh();
  if (VIEWS.npc && VIEWS.npc.refresh) VIEWS.npc.refresh();
}

/* stima del GS col metodo della Guida del DM (stessa logica dei dati) */
const CRT = [['0',13,6,3,1,13],['1/8',13,35,3,3,13],['1/4',13,49,3,5,13],['1/2',13,70,3,8,13],['1',13,85,3,14,13],['2',13,100,3,20,13],['3',13,115,4,26,13],['4',14,130,5,32,14],['5',15,145,6,38,15],['6',15,160,6,44,15],['7',15,175,6,50,15],['8',16,190,7,56,16],['9',16,205,7,62,16],['10',17,220,7,68,16],['11',17,235,8,74,17],['12',17,250,8,80,17],['13',18,265,8,86,18],['14',18,280,8,92,18],['15',18,295,8,98,18],['16',18,310,9,104,18],['17',19,325,10,110,19],['18',19,340,10,116,19],['19',19,355,10,122,19],['20',19,400,10,140,19],['21',19,445,11,158,20],['22',19,490,11,176,20],['23',19,535,11,194,20],['24',19,580,12,212,21],['25',19,625,12,230,21],['26',19,670,12,248,21],['27',19,715,13,266,22],['28',19,760,13,284,22],['29',19,805,13,302,22],['30',19,850,14,320,23]];
function estimateCR(m) {
  const hp = parseInt(m.hp, 10) || 0, ac = parseInt(m.ac, 10) || 0; if (hp <= 0 || ac <= 0) return '';
  const avg = e => { let t = 0; for (const x of String(e || '').replace(/\s+/g, '').matchAll(/([+-]?)(?:(\d*)d(\d+)|(\d+))/g)) { const s = x[1] === '-' ? -1 : 1; if (x[3]) t += s * (+x[2] || 1) * (+x[3] + 1) / 2; else if (x[4]) t += s * +x[4]; } return t; };
  let best = 0, bonus = null, dc = null, n = 1; const W = { two: 2, three: 3, four: 4, five: 5, due: 2, tre: 3, quattro: 4, cinque: 5 };
  for (const a of (m.act || [])) {
    let tot = 0, b = null;
    for (const at of (a[2] || [])) { const p = at.split('|'); tot += avg(p[2]); if (b === null && /^[+-]?\d+$/.test((p[1] || '').trim())) b = parseInt(p[1], 10); }
    const md = (a[1] || '').match(/(?:DC|CD) (\d+)/); if (tot > best) { best = tot; if (b !== null) bonus = b; } if (md && b === null) dc = Math.max(dc || 0, +md[1]);
    if (/^multiatta/i.test(a[0])) { const mm = (a[1] || '').toLowerCase().match(/(?:makes|fa|effettua|compie) (\w+) /); n = mm ? (W[mm[1]] || 2) : 2; }
  }
  const dpr = best * n, cl = v => Math.max(0, Math.min(CRT.length - 1, v)), idx = (v, c) => { const i = CRT.findIndex(r => v <= r[c]); return i < 0 ? CRT.length - 1 : i; };
  let d = idx(hp, 2); d = cl(d + Math.trunc((ac - CRT[d][1]) / 2));
  let o = dpr ? idx(dpr, 4) : 0; if (dpr && bonus !== null) o = cl(o + Math.trunc((bonus - CRT[o][3]) / 2)); else if (dpr && dc !== null) o = cl(o + Math.trunc((dc - CRT[o][5]) / 2));
  return CRT[Math.round((d + o) / 2)][0];
}

/* ================= caricamento dati ================= */
const DATA = {};
const LOADING = {};
const FILES = { monsters: 'mostri', spells: 'incantesimi', items: 'oggetti', classes: 'classi', races: 'razze', feats: 'talenti', backgrounds: 'background' };
function load(name, onProgress) {
  if (DATA[name]) return Promise.resolve(DATA[name]);
  if (LOADING[name]) return LOADING[name];
  LOADING[name] = (async () => {
    const res = await fetch(`${name}.json`);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    let text;
    if (res.body && res.body.getReader) {
      const reader = res.body.getReader(); const chunks = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress && onProgress(got); }
      const all = new Uint8Array(got); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
      text = new TextDecoder().decode(all);
    } else text = await res.text();
    const arr = JSON.parse(text);
    if (name === 'monsters') arr.push(...customMonsters());
    arr.forEach((x, i) => { x._i = i; });
    DATA[name] = arr; return arr;
  })();
  LOADING[name].catch(() => { delete LOADING[name]; });
  return LOADING[name];
}
function loadMany(names, el) {
  const got = {};
  const upd = () => { if (el) el.textContent = `Caricamento di ${names.map(n => FILES[n]).join(', ')}… ${(Object.values(got).reduce((a, b) => a + b, 0) / 1048576).toFixed(1).replace('.', ',')} MB`; };
  return Promise.all(names.map(n => load(n, b => { got[n] = b; upd(); })));
}

/* ================= testo formattato ================= */
function fmt(t) {
  const lines = String(t || '').split('\n');
  let out = '', tbl = [], ul = [];
  const flushT = () => { if (tbl.length) { out += `<div class="tbl"><table>${tbl.map(r => `<tr>${r.split('|').map(c => `<td>${esc(c.trim())}</td>`).join('')}</tr>`).join('')}</table></div>`; tbl = []; } };
  const flushU = () => { if (ul.length) { out += `<ul>${ul.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`; ul = []; } };
  for (const raw of lines) {
    const l = raw.trim();
    if (l.includes(' | ') || /^\|/.test(l)) { flushU(); tbl.push(l.replace(/^\||\|$/g, '')); continue; }
    flushT();
    if (/^[•\-*]\s/.test(l)) { ul.push(l.replace(/^[•\-*]\s*/, '')); continue; }
    flushU();
    if (l) out += `<p>${esc(l)}</p>`;
  }
  flushT(); flushU();
  return `<div class="txt">${out}</div>`;
}

/* ================= integrazione con Forgia e Ordine ================= */
const FORGIA_KEY = 'forgia-scontri-v1', ORDINE_KEY = 'ordine-personaggi-v1';
function addToForgia(chars) {
  let S = STORE.get(FORGIA_KEY, null);
  if (!S || !Array.isArray(S.chars)) S = { chars: [] };
  S.chars.push(...chars);
  if (!STORE.set(FORGIA_KEY, S)) { toast('Il browser non permette di salvare: usa «Copia testo» e importalo nella Forgia.'); return; }
  reloadTool('forgia');
  toast(chars.length > 1 ? `${chars.length} schede aggiunte alla Forgia` : `${chars[0].name} aggiunto alla Forgia`);
}
function addToOrdine(entries) {
  const st = Object.assign({ list: [], saved: [], activeId: null, round: 1, seq: 0 }, STORE.get(ORDINE_KEY, {}));
  const names = new Set(st.list.map(c => c.name));
  for (const e of entries) {
    let n = e.name, k = 2; while (names.has(n)) n = `${e.name} ${k++}`; names.add(n);
    st.list.push({ id: Date.now().toString(36) + uid().slice(0, 5), name: n, value: e.value, damage: 0, order: st.seq++ });
  }
  st.list.sort((a, b) => b.value - a.value || a.order - b.order);
  if (!st.activeId && st.list.length) st.activeId = st.list[0].id;
  if (!STORE.set(ORDINE_KEY, st)) { toast('Il browser non permette di salvare.'); return; }
  reloadTool('ordine');
  toast(entries.length > 1 ? `${entries.length} aggiunti all'Ordine` : `${entries[0].name} aggiunto all'Ordine con ${entries[0].value} (${entries[0].txt})`);
}
// modificatore d'iniziativa: quello scritto (mostri 2024, PNG, schede) oppure la Destrezza
const initMod = (dex, ini) => (ini !== undefined && ini !== null && ini !== '' && !isNaN(+ini)) ? +ini : mod(dex);
const rollInit = (dex, ini) => { const d = rnd(20), m = initMod(dex, ini); return { value: d + m, txt: `d20 ${d} ${m >= 0 ? '+' : '−'} ${Math.abs(m)}` }; };

function forgiaText(c) {
  const L = [`NOME: ${c.name}`, `TIPO: ${c.type}`];
  if (c.cls) L.push(`CLASSE: ${c.cls}`); if (c.race) L.push(`RAZZA: ${c.race}`);
  L.push(`PF: ${c.hp}/${c.hpMax}`, `CA: ${c.acMode}`, `COMPETENZA: ${sgn(c.prof)}`);
  if (c.speed) L.push(`VELOCITÀ: ${c.speed}`);
  L.push(ABIL.map(s => `${s} ${c.stats[s]}`).join(' | '));
  if (c.saves.length) L.push(`TS: ${c.saves.join(', ')}`);
  if (c.resist.length) L.push(`RESISTENZE: ${c.resist.join(', ')}`);
  if (c.immune.length) L.push(`IMMUNITÀ: ${c.immune.join(', ')}`);
  if (c.vuln.length) L.push(`VULNERABILITÀ: ${c.vuln.join(', ')}`);
  if (c.castStat) L.push(`CAR_INCANTATORE: ${c.castStat}`);
  const sl = Object.entries(c.slots).filter(([, v]) => +v > 0); if (sl.length) L.push(`SLOT: ${sl.map(([k, v]) => k + '=' + v).join(', ')}`);
  if (c.notes) c.notes.split('\n').forEach(n => L.push(`NOTE: ${n}`));
  if (c.weapons.length) { L.push('', '[ARMI]'); c.weapons.forEach(w => { const p = [w.name, w.fixed != null ? sgn(w.fixed) : (w.stat || 'nessuna'), `${w.dmg}${w.dtype ? ' ' + w.dtype : ''}`]; if (w.fixed == null) p.push(w.prof ? 'competente' : 'non competente'); if (w.magic) p.push(`magica ${sgn(w.magic)}`); L.push(p.join(' | ')); }); }
  if (c.armors.length) { L.push('', '[ARMATURE]'); c.armors.forEach(a => L.push([a.name, (a.kind === 'scudo' || a.kind === 'bonus') ? sgn(a.ac) : a.ac, a.kind].join(' | '))); }
  if (c.spells.length) { L.push('', '[INCANTESIMI]'); c.spells.forEach(s => { const p = [s.name, s.level, s.kind === 'ts' ? `TS ${s.save}` : s.kind]; if (s.dmg) p.push(`${s.dmg}${s.dtype ? ' ' + s.dtype : ''}`); if (s.half) p.push('metà'); if (s.targets > 1) p.push(`bersagli ${s.targets}`); L.push(p.join(' | ')); }); }
  return L.join('\n');
}
const blankChar = o => Object.assign({ id: uid(), name: '', type: 'PNG', cls: '', race: '', hp: 10, hpMax: 10, acMode: 'auto', prof: 2, speed: '9 m', stats: { FOR: 10, DES: 10, COS: 10, INT: 10, SAG: 10, CAR: 10 }, saves: [], resist: [], immune: [], vuln: [], castStat: '', slots: {}, notes: '', weapons: [], armors: [], spells: [] }, o);

/* incantesimo → riga della Forgia */
function spellToForgia(sp) {
  const t = sp.x || '';
  const s = { id: uid(), name: sp.n, level: sp.l, kind: 'altro', save: 'DES', dmg: '', dtype: '', half: false, targets: 1 };
  const sv = t.match(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i);
  const dm = t.match(/(\d+d\d+(?:\s*\+\s*\d+)?)\s+(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\s+damage/i);
  if (/^magic missile$/i.test(sp.n)) { s.kind = 'automatico'; s.dmg = '3d4+3'; s.dtype = 'forza'; return s; }
  if (/regains? (a number of )?hit points equal to (\d+d\d+)/i.test(t) && !dm) {
    const h = t.match(/hit points equal to (\d+d\d+)/i); s.kind = 'cura'; s.dmg = h[1] + '+mod'; return s;
  }
  if (/spell attack/i.test(t)) s.kind = 'attacco';
  else if (sv) { s.kind = 'ts'; s.save = statOf(sv[1]); if (/half as much damage/i.test(t)) s.half = true; }
  if (dm) { s.dmg = dm[1].replace(/\s+/g, ''); s.dtype = DMG[dm[2].toLowerCase()]; }
  else s.kind = 'altro';
  return s;
}
function npcToChar(n) {
  return blankChar({
    name: n.name, type: 'PNG', cls: `${n.clsLabel} ${n.lvl}${n.sub ? ' (' + n.sub + ')' : ''}`, race: n.raceLabel, hp: n.hp, hpMax: n.hp, acMode: n.acMode, prof: n.prof, speed: n.speed,
    stats: Object.assign({}, n.stats), saves: n.saves.slice(), castStat: n.castStat, slots: Object.assign({}, n.slots), notes: `${n.align}. ${Object.entries(n.persona).map(([k, v]) => k + ': ' + v).join('. ')}`,
    weapons: n.weapons.map(w => Object.assign({}, w, { id: uid() })), armors: n.armors.map(a => Object.assign({}, a, { id: uid() })), spells: n.fspells.map(s => Object.assign({}, s, { id: uid() }))
  });
}

/* ================= party salvati ================= */
const PARTY_KEY = 'compendio-party-v1';
const partyStore = () => { const s = STORE.get(PARTY_KEY, null); return s && Array.isArray(s.parties) ? s : { parties: [], cur: null }; };
function partySave(s) { if (!STORE.set(PARTY_KEY, s)) { toast('Non riesco a salvare i party in questo browser.'); return false; } return true; }
function partyAdd(p) { const s = partyStore(); s.parties.unshift(p); s.cur = p.id; return partySave(s); }
// combattenti nel simulatore della Forgia, con l'iniziativa già tirata (entries: {c, name, init, team})
function addToCombat(entries) {
  let S = STORE.get(FORGIA_KEY, null);
  if (!S || !Array.isArray(S.chars)) S = { chars: [] };
  const C = Object.assign({ cbs: [], idx: 0, round: 1, started: false, log: [], last: null }, S.combat || {});
  if (!Array.isArray(C.cbs)) C.cbs = [];
  const names = new Set(C.cbs.map(x => x.name)), act = C.cbs[C.idx];
  for (const e of entries) {
    let c = S.chars.find(x => x.name === e.c.name && x.type === e.c.type);
    if (!c) { c = JSON.parse(JSON.stringify(e.c)); c.id = uid(); S.chars.push(c); }
    let n = e.name, k = 2; while (names.has(n)) n = `${e.name} ${k++}`; names.add(n);
    const cc = JSON.parse(JSON.stringify(e.c)); cc.id = c.id;
    C.cbs.push({ cid: uid(), refId: c.id, c: cc, name: n, team: e.team, hp: cc.hp, hpMax: cc.hpMax, init: e.init, status: 'ok', ds: { s: 0, f: 0 }, slots: Object.assign({}, cc.slots), pre: !C.started });
  }
  C.cbs.sort((a, b) => b.init - a.init || mod(b.c.stats.DES) - mod(a.c.stats.DES));
  if (C.started && act) C.idx = Math.max(0, C.cbs.indexOf(act));
  S.combat = C;
  if (!STORE.set(FORGIA_KEY, S)) { toast('Il browser non permette di salvare.'); return false; }
  reloadTool('forgia'); return true;
}

const isCombatSpell = sp => /\d+d\d+\s+\w+\s+damage|regains? .*hit points/i.test(sp.x || '');

/* mostro → scheda della Forgia */
function monsterToChar(m, name) {
  const stats = {}; ABIL.forEach((k, i) => { stats[k] = m.ab[i]; });
  const c = blankChar({ name: name || m.n, type: 'Mostro', hp: parseInt(m.hp, 10) || 1, acMode: String(parseInt(m.ac, 10) || 10), prof: profByCR(m.cr), speed: speedIt(m.sp), stats });
  c.hpMax = c.hp; if (m.ini !== undefined && m.ini !== null && !isNaN(+m.ini)) c.iniz = +m.ini;
  c.saves = (m.sv || '').split(',').map(x => statOf(x.trim())).filter(Boolean);
  const lst = s => dmgIt(s || '').split(/[;,]/).map(x => x.trim()).filter(Boolean);
  c.resist = lst(m.rs); c.immune = lst(m.im); c.vuln = lst(m.vu);
  const notes = [];
  for (const a of (m.act || [])) {
    const text = a[1] || '';
    if (/^multiatta/i.test(a[0])) { notes.push('Multiattacco: ' + text.replace(/\s+/g, ' ').slice(0, 160)); const nw = { two: 2, three: 3, four: 4, five: 5, due: 2, tre: 3, quattro: 4, cinque: 5 }, mm = text.toLowerCase().match(/\b(two|three|four|five|due|tre|quattro|cinque)\b/); if (mm) c.attacks = nw[mm[1]]; continue; }
    let types = [...text.matchAll(/\)\s*(acid|bludgeoning|cold|fire|force|lightning|necrotic|piercing|poison|psychic|radiant|slashing|thunder)\s+damage/gi)].map(x => DMG[x[1].toLowerCase()]);
    if (!types.length) { const SG = { taglienti: 'tagliente', perforanti: 'perforante', contundenti: 'contundente', necrotici: 'necrotico', psichici: 'psichico', radiosi: 'radiante' }; types = [...text.matchAll(/danni (?:da )?([a-zàèéìòù]+)/gi)].map(x => SG[x[1].toLowerCase()] || x[1].toLowerCase()); }
    let used = false;
    for (const at of (a[2] || [])) {
      const p = at.split('|'); const bonus = (p[1] || '').trim(), dmg = (p[2] || '').replace(/\s+/g, '');
      if (!dmg) continue;
      if (bonus !== '' && !isNaN(parseInt(bonus, 10))) {
        c.weapons.push({ id: uid(), name: (a[2].length === 1 ? a[0] : p[0]) || a[0], stat: '', fixed: parseInt(bonus, 10), dmg, dtype: types[0] || '', prof: true, magic: 0 });
        used = true;
      } else {
        const last = c.weapons[c.weapons.length - 1];
        if (last && used) last.dmg += '+' + dmg; else { const en = text.match(/DC (\d+) (\w+) saving throw/i), it = text.match(/TS (\w+) CD (\d+)/i); const dc = en ? [null, en[1], en[2]] : it ? [null, it[2], it[1]] : null; notes.push(`${a[0]}: ${dc && dc[1] ? `TS ${statOf(dc[2])} CD ${dc[1]}, ` : ''}${dmg}${types[0] ? ' ' + types[0] : ''}`); }
      }
    }
  }
  if (m.le) notes.push('Azioni leggendarie: ' + m.le.filter(l => l[0]).map(l => l[0]).join(', '));
  c.notes = notes.join('\n');
  return c;
}

/* ================= vista elenco generica ================= */
const VIEWS = {};
const EMPTY_PIC = `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M60 8 106 34v52L60 112 14 86V34z"/><path d="M60 8 34 50h52zM34 50 14 86M86 50l20 36M34 50l26 62 26-62M14 34l20 16M106 34 86 50"/></g></svg>`;

function srcBoxes() {
  return `<div class="srcs" role="group" aria-label="Fonti">
    <label class="chk"><input type="checkbox" data-src="uff" ${SET.uff ? 'checked' : ''}> Manuali ufficiali</label>
    <label class="chk"><input type="checkbox" data-src="ua" ${SET.ua ? 'checked' : ''}> Unearthed Arcana</label>
    <label class="chk"><input type="checkbox" data-src="extra" ${SET.extra ? 'checked' : ''}> Terze parti e homebrew</label>
    <label class="chk"><input type="checkbox" data-src="pers" ${SET.pers ? 'checked' : ''}> I miei mostri</label></div>`;
}
function bindSrc(root, onChange) {
  root.addEventListener('change', e => {
    const k = e.target.dataset && e.target.dataset.src; if (!k) return;
    SET[k] = e.target.checked; STORE.set('compendio-fonti', SET);
    $$(`[data-src="${k}"]`).forEach(x => { x.checked = SET[k]; });
    onChange();
  });
}

function makeList(cfg) {
  const st = { q: '', f: {}, sort: cfg.sorts[0][0], shown: 80, sel: null, txt: false };
  let root, data, src, list = [];
  function filterOpts() {
    return cfg.filters.map(f => {
      if (f.type === 'check') return `<label class="chk"><input type="checkbox" data-f="${f.id}"> ${esc(f.label)}</label>`;
      const opts = f.opts(data);
      return `<label class="f">${esc(f.label)}<select data-f="${f.id}"><option value="">${esc(f.any || 'Qualsiasi')}</option>${opts.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`;
    }).join('');
  }
  function apply() {
    const q = norm(st.q).trim(); const words = q ? q.split(/\s+/) : [];
    list = data.filter(it => {
      if (!okGroup(it.g)) return false;
      if (cfg.hide && cfg.hide(it)) return false;
      if (words.length) { const h = norm(cfg.hay(it, st.txt) + (cfg.trn && window.TRAD && TRAD.on ? ' ' + (TRAD.name(it.n) || '') : '')); if (!words.every(w => h.includes(w))) return false; }
      for (const f of cfg.filters) { const v = st.f[f.id]; if (v === undefined || v === '' || v === false) continue; if (!f.test(it, v)) return false; }
      return true;
    });
    const s = cfg.sorts.find(x => x[0] === st.sort); list.sort(s[2]);
    if (words.length && st.sort === cfg.sorts[0][0]) { const nm = it => { const n = norm(it.n + ' ' + (cfg.alt ? cfg.alt(it) : '')); return n.startsWith(q) ? 0 : words.every(w => n.includes(w)) ? 1 : 2; }; list = list.map(it => [nm(it), it]).sort((a, b) => a[0] - b[0]).map(x => x[1]); }
    renderRows();
  }
  function renderRows() {
    const box = $('.rows', root), cnt = $('.count', root);
    const active = Object.values(st.f).filter(v => v !== '' && v !== false && v !== undefined).length;
    $('.more>summary span', root).textContent = active ? `Altri filtri (${active} attivi)` : 'Altri filtri';
    cnt.innerHTML = `<span>${fmtN(list.length)} ${list.length === 1 ? cfg.one : cfg.many} su ${fmtN(cfg.hide ? data.filter(x => !cfg.hide(x)).length : data.length)}</span><span class="btnrow">${cfg.trn && window.TRAD && TRAD.on ? '<button class="btn small" data-trn>Traduci i nomi</button>' : ''}${(st.q || active) ? '<button class="btn small" data-reset>Azzera filtri</button>' : ''}</span>`;
    if (!list.length) { box.innerHTML = `<p class="empty">Nessun risultato. Prova a togliere qualche filtro o ad attivare altre fonti.</p>`; $('.more-btn', root).hidden = true; return; }
    const trn = cfg.trn && window.TRAD && TRAD.on;
    box.innerHTML = list.slice(0, st.shown).map(it => { const r = cfg.row(it); const tn = trn && TRAD.name(it.n); if (tn && tn !== it.n) { r.s = it.n + ' · ' + r.s; r.t = tn; } return `<button class="row" data-i="${it._i}" ${st.sel === it._i ? 'aria-current="true"' : ''}><span><b>${esc(r.t)}</b><small>${esc(r.s)}</small></span>${r.b != null ? `<span class="badge ${r.bc || ''}">${esc(r.b)}</span>` : ''}</button>`; }).join('');
    const mb = $('.more-btn', root); mb.hidden = list.length <= st.shown; mb.textContent = `Mostra altri (${fmtN(list.length - st.shown)} rimanenti)`;
  }
  function show(i) {
    st.sel = i; const it = data[i]; const d = $('.detail', root);
    d.innerHTML = `<button class="btn small d-close">← Torna all'elenco</button>` + cfg.detail(it);
    d.classList.add('open'); d.scrollTop = 0;
    if (matchMedia('(max-width: 899px)').matches) document.body.classList.add('locked');
    $$('.row', root).forEach(r => r.setAttribute('aria-current', r.dataset.i == i ? 'true' : 'false'));
    cfg.bind && cfg.bind(it, d);
    afterRender(d);
  }
  function close() { const d = $('.detail', root); d.classList.remove('open'); document.body.classList.remove('locked'); }
  async function mount(el) {
    root = el;
    el.innerHTML = `<div class="view-head"><h2>${esc(cfg.title)}</h2><p>${esc(cfg.intro)}</p></div><p class="loading">Caricamento…</p>`;
    try { src = await loadMany([cfg.file], $('.loading', el)).then(r => r[0]); data = cfg.prep ? cfg.prep(src) : src; }
    catch (e) { $('.loading', el).textContent = 'Non riesco a caricare i dati. Ricarica la pagina.'; return; }
    el.innerHTML = `<div class="view-head"><h2>${esc(cfg.title)}</h2><p>${esc(cfg.intro)}</p></div>
    <div class="lv"><div>
      <div class="panel filters">
        <div class="searchrow"><label class="f" for="q-${cfg.key}">Cerca</label></div>
        <input type="search" id="q-${cfg.key}" placeholder="${esc(cfg.ph)}" autocomplete="off">
        ${cfg.textSearch ? `<label class="chk"><input type="checkbox" data-txt> Cerca anche nel testo</label>` : ''}
        <details class="more"><summary><span>Altri filtri</span></summary>
          <div class="fgrid">${filterOpts()}
            <label class="f">Ordina per<select data-sort>${cfg.sorts.map(s => `<option value="${s[0]}">${esc(s[1])}</option>`).join('')}</select></label>
          </div>${srcBoxes()}</details>
      </div>
      <div class="count"></div><div class="rows"></div>
      <button class="btn more-btn" hidden>Mostra altri</button>
    </div>
    <aside class="detail" aria-live="polite"><div class="d-empty">${EMPTY_PIC}<p>Scegli una voce dall'elenco per vederne la scheda completa.</p></div></aside></div>`;
    $('.searchrow', el).remove();
    const qi = $('input[type=search]', el);
    qi.setAttribute('aria-label', 'Cerca');
    let deb; qi.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(() => { st.q = qi.value; st.shown = 80; apply(); }, 120); });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.dataset.f) { st.f[t.dataset.f] = t.type === 'checkbox' ? t.checked : t.value; st.shown = 80; apply(); }
      else if (t.dataset.sort !== undefined) { st.sort = t.value; apply(); }
      else if (t.dataset.txt !== undefined) { st.txt = t.checked; apply(); }
    });
    bindSrc(el, () => { st.shown = 80; apply(); });
    el.addEventListener('click', e => {
      const r = e.target.closest('.row'); if (r && r.closest('.rows')) { show(+r.dataset.i); return; }
      if (e.target.closest('.more-btn')) { st.shown += 80; renderRows(); return; }
      if (e.target.closest('.d-close')) { close(); return; }
      const tb = e.target.closest('[data-trn]');
      if (tb) {
        tb.disabled = true; const all = data.filter(x => okGroup(x.g)).map(x => x.n);
        TRAD.translateNames(all, (d, t) => { tb.textContent = `Traduco i nomi… ${d}/${t}`; if (d % 80 === 0) renderRows(); })
          .then(n => { toast(n ? `${fmtN(n)} nomi tradotti` : 'Nomi già tradotti'); renderRows(); })
          .catch(err => { toast('Traduzione dei nomi non riuscita.'); tb.disabled = false; tb.textContent = 'Traduci i nomi'; });
        return;
      }
      if (e.target.closest('[data-reset]')) { st.q = ''; st.f = {}; qi.value = ''; $$('[data-f]', el).forEach(x => { if (x.type === 'checkbox') x.checked = false; else x.value = ''; }); apply(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.open) close(); });
    apply();
  }
  // i filtri a tendina si ricostruiscono (es. un manuale importato aggiunge una fonte)
  function refreshOpts() {
    $$('select[data-f]', root).forEach(sel => { const f = cfg.filters.find(x => x.id === sel.dataset.f); if (!f || f.type) return; const v = sel.value;
      sel.innerHTML = `<option value="">${esc(f.any || 'Qualsiasi')}</option>` + f.opts(data).map(([a, l]) => `<option value="${esc(a)}">${esc(l)}</option>`).join(''); sel.value = v; });
  }
  return { mount, refresh: () => { if (!data) return; if (cfg.live && cfg.prep) data = cfg.prep(src); refreshOpts(); apply(); }, closeDetail: () => root && close() };
}

/* ---------- schede di dettaglio riutilizzabili ---------- */
function monsterHTML(m) {
  const sz = SIZE[m.sz] || m.sz;
  const tb = MTYPE[mtypeBase(m.t)] || m.t;
  const extra = m.t.includes('(') ? ' ' + m.t.slice(m.t.indexOf('(')) : '';
  const blocks = (arr, title) => arr && arr.length ? `<h3>${title}</h3>${arr.map(b => `<div class="blk">${b[0] ? `<span class="nm">${esc(b[0])}.</span> ` : ''}${fmt(b[1]).replace('<div class="txt"><p>', '<div class="txt"><p>')}</div>`).join('')}` : '';
  const kv = [['Classe Armatura', m.ac], ['Iniziativa', sgn(initMod(m.ab[1], m.ini))], ['Punti ferita', m.hp], ['Velocità', speedIt(m.sp)]];
  const kv2 = [['Tiri salvezza', m.sv], ['Abilità', m.sk], ['Vulnerabilità', m.vu && dmgIt(m.vu)], ['Resistenze', m.rs && dmgIt(m.rs)], ['Immunità ai danni', m.im && dmgIt(m.im)], ['Immunità alle condizioni', m.ci], ['Sensi', [m.se, m.pp ? `Percezione passiva ${m.pp}` : ''].filter(Boolean).join(', ')], ['Linguaggi', m.lg], ['Grado di sfida', m.cr ? `${m.cr} (${fmtN(XP[m.cr] || 0)} PE) · competenza ${sgn(profByCR(m.cr))}${m.cre ? ` · stimato col calcolatore${m.crn ? ', ' + m.crn : ''}` : ''}` : m.crv ? 'variabile: dipende dal livello del personaggio o dell\'incantatore' : '—'], ['Ambiente', m.env && m.env.split(',').map(x => ENV[x.trim().toLowerCase()] || x.trim()).join(', ')]];
  const mk = m.cu ? 'p:' + m.id : m.n + '|' + m.s;
  return `<h2>${esc(m.n)}</h2><p class="d-sub">${esc(tb)}${esc(extra)} di taglia ${esc(sz.toLowerCase())}, ${esc(ALIGN_IT(m.al))}</p>
  <figure class="mfig" data-mk="${esc(mk)}" data-mt="${esc(mtypeBase(m.t))}" data-mn="${esc(m.n)}"></figure>
  <hr class="rule"><dl class="kv">${kv.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><hr class="rule">
  <div class="abil">${ABIL.map((a, i) => `<div><b>${a}</b><span>${m.ab[i]} (${sgn(mod(m.ab[i]))})</span></div>`).join('')}</div><hr class="rule">
  <dl class="kv">${kv2.filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  ${blocks(m.tr, 'Tratti')}${blocks(m.act, 'Azioni')}${blocks(m.ba, 'Azioni bonus')}${blocks(m.re, 'Reazioni')}${blocks(m.le, 'Azioni leggendarie')}
  ${m.spl ? `<h3>Incantesimi</h3><p>${esc(m.spl)}</p>${m.sl ? `<p class="hint">Slot: ${esc(m.sl)}</p>` : ''}` : ''}
  ${m.d ? `<h3>Descrizione</h3>${fmt(m.d)}` : ''}
  <p class="d-src">Fonte: ${esc(m.s)}</p>`;
}
function monsterActions() {
  return `<div class="actions"><label class="f">Quanti <input type="number" min="1" max="20" value="1" data-qty></label>
    <button class="btn primary" data-act="forgia">Aggiungi alla Forgia</button>
    <button class="btn" data-act="ordine">Aggiungi all'Ordine</button>
    <button class="btn" data-act="testo">Copia testo Forgia</button></div>`;
}
function bindMonster(m, d, baseName) {
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const q = Math.max(1, Math.min(20, +($('[data-qty]', d) || { value: 1 }).value || 1));
    const nm = baseName || m.n;
    const names = q > 1 ? Array.from({ length: q }, (_, i) => `${nm} ${i + 1}`) : [nm];
    if (b.dataset.act === 'forgia') addToForgia(names.map(n => monsterToChar(m, n)));
    else if (b.dataset.act === 'ordine') addToOrdine(names.map(n => Object.assign({ name: n }, rollInit(m.ab[1], m.ini))));
    else if (b.dataset.act === 'testo') copyText(names.map(n => forgiaText(monsterToChar(m, n))).join('\n---\n'), 'Testo per «Importa da testo»');
  });
}
function spellHTML(s) {
  const head = s.l === 0 ? `Trucchetto di ${(SCHOOL[s.sc] || s.sc).toLowerCase()}` : `${SCHOOL[s.sc] || s.sc} di ${s.l}° livello`;
  return `<h2>${esc(s.n)}</h2><p class="d-sub">${esc(head)}${s.ri ? ' (rituale)' : ''}</p><hr class="rule">
  <dl class="kv"><dt>Tempo di lancio</dt><dd>${esc(s.ti)}</dd><dt>Gittata</dt><dd>${esc(s.ra)}</dd><dt>Componenti</dt><dd>${esc(s.co)}</dd><dt>Durata</dt><dd>${esc(s.du)}</dd>
  <dt>Classi</dt><dd>${esc(s.c.map(clsIt).join(', '))}</dd></dl><hr class="rule">${fmt(s.x)}
  <div class="actions"><button class="btn" data-act="sp-forgia">Copia riga per la Forgia</button></div>
  <p class="d-src">Fonte: ${esc(s.s)}</p>`;
}
function bindSpell(s, d) {
  d.addEventListener('click', e => {
    if (!e.target.closest('[data-act="sp-forgia"]')) return;
    const f = spellToForgia(s); const p = [f.name, f.level, f.kind === 'ts' ? `TS ${f.save}` : f.kind];
    if (f.dmg) p.push(`${f.dmg}${f.dtype ? ' ' + f.dtype : ''}`); if (f.half) p.push('metà');
    copyText(p.join(' | '), 'Riga per la sezione [INCANTESIMI]');
  });
}
function itemHTML(it) {
  const kv = [['Tipo', ITYPE[it.ty] || it.ty], ['Dettagli', it.de], ['Rarità', it.r ? RAR[it.r] : ''], ['Sintonia', it.at ? 'Richiesta' : ''],
    ['Valore', it.v ? `${fmtN(+it.v)} mo` : ''], ['Peso', it.w ? `${it.w} lb (${String(Math.round(it.w * 0.45 * 100) / 100).replace('.', ',')} kg)` : ''],
    ['Danni', it.d1 ? `${it.d1} ${DMG_CODE[it.dt] || it.dt || ''}${it.d2 ? ` (a due mani ${it.d2})` : ''}` : ''],
    ['Proprietà', it.p ? it.p.split(',').map(x => IPROP[x.trim()] || x.trim()).join(', ') : ''], ['Gittata', it.ra ? it.ra + ' ft' : ''],
    ['Classe Armatura', it.ac || ''], ['Forza richiesta', it.st || ''], ['Furtività', it.sh ? 'Svantaggio' : '']];
  return `<h2 class="${rarCls(it.r)}">${esc(it.n)}</h2><p class="d-sub">${esc(ITYPE[it.ty] || '')}${it.r ? ', ' + esc(RAR[it.r].toLowerCase()) : ''}${it.at ? ' (richiede sintonia)' : ''}</p><hr class="rule">
  <dl class="kv">${kv.filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${it.x ? '<hr class="rule">' + fmt(it.x) : ''}
  <p class="d-src">Fonte: ${esc(it.s)}</p>`;
}
function traitsHTML(tr) { return (tr || []).map(t => `<h4>${esc(t[0])}</h4>${fmt(t[1])}`).join(''); }
function raceAb(s) {
  const out = {}; for (const m of String(s || '').matchAll(/(Str|Dex|Con|Int|Wis|Cha)\w*\s*([+-]?\d+)/gi)) { const k = statOf(m[1]); out[k] = (out[k] || 0) + parseInt(m[2], 10); }
  return out;
}
const abTxt = o => Object.entries(o).map(([k, v]) => `${sgn(v)} ${k}`).join(', ');

/* ================= definizioni delle viste elenco ================= */
const srcOpts = d => [...new Set(d.filter(x => okGroup(x.g)).map(x => x.s))].sort((a, b) => a.localeCompare(b, 'it')).map(s => [s, s]);

VIEWS.mostri = makeList({
  key: 'mostri', trn: true, file: 'monsters', hide: m => !!m.pk, title: 'Mostri', intro: 'Bestiario completo con statistiche, azioni e tratti. Ogni mostro si manda alla Forgia o all\'Ordine con un tocco. GS con * = stimato col calcolatore.',
  ph: 'Nome del mostro, es. goblin, drago rosso…', one: 'mostro', many: 'mostri',
  textSearch: true,
  hay: (m, txt) => m.n + ' ' + m.t + ' ' + (MTYPE[mtypeBase(m.t)] || '') + (txt ? ' ' + [m.tr, m.act, m.ba, m.re, m.le].map(a => (a || []).map(b => b[0] + ' ' + b[1]).join(' ')).join(' ') + ' ' + (m.d || '') + ' ' + (m.sk || '') + ' ' + (m.lg || '') : ''),
  filters: [
    { id: 'tipo', label: 'Tipo', opts: () => Object.entries(MTYPE).sort((a, b) => a[1].localeCompare(b[1], 'it')), test: (m, v) => mtypeBase(m.t) === v },
    { id: 'taglia', label: 'Taglia', opts: () => Object.entries(SIZE), test: (m, v) => m.sz === v },
    { id: 'crmin', label: 'GS minimo', opts: () => CR_LIST.map(c => [c, c]), test: (m, v) => crNum(m.cr) >= crNum(v) },
    { id: 'crmax', label: 'GS massimo', opts: () => CR_LIST.map(c => [c, c]), test: (m, v) => m.cr !== '' && crNum(m.cr) <= crNum(v) },
    { id: 'env', label: 'Ambiente', opts: () => Object.entries(ENV), test: (m, v) => norm(m.env).includes(v) },
    { id: 'src', label: 'Manuale', opts: d => srcOpts(d.filter(x => !x.pk)), test: (m, v) => m.s === v },
    { id: 'leg', label: 'Solo con azioni leggendarie', type: 'check', test: m => !!m.le },
    { id: 'cast', label: 'Solo incantatori', type: 'check', test: m => !!m.spl }
  ],
  sorts: [['nome', 'Nome', (a, b) => a.n.localeCompare(b.n)], ['gs', 'Grado di sfida, crescente', (a, b) => crNum(a.cr) - crNum(b.cr) || a.n.localeCompare(b.n)], ['gsd', 'Grado di sfida, decrescente', (a, b) => crNum(b.cr) - crNum(a.cr) || a.n.localeCompare(b.n)], ['pf', 'Punti ferita', (a, b) => parseInt(b.hp) - parseInt(a.hp)], ['ca', 'Classe Armatura', (a, b) => parseInt(b.ac) - parseInt(a.ac)]],
  row: m => ({ t: m.n, s: `${MTYPE[mtypeBase(m.t)] || m.t} · ${SIZE[m.sz] || m.sz} · ${m.s}`, b: m.cr ? 'GS ' + m.cr + (m.cre ? '*' : '') : m.crv ? 'GS var.' : '—' }),
  detail: m => monsterHTML(m) + monsterActions(),
  bind: (m, d) => bindMonster(m, d)
});

/* NPC: solo i manuali di PNG importati da file (es. Essential NPCs) */
const npcArch = m => m.n.split(' GS ')[0].replace(/ \(.*$/, '');
VIEWS.npc = makeList({
  key: 'npc', trn: true, file: 'monsters', live: true, title: 'NPC', intro: 'I PNG con statistiche dei manuali importati (I miei mostri › Importa da file, oppure un pacchetto). Si mandano alla Forgia, all\'Ordine con l\'iniziativa già tirata, ai Party e agli Incontri.',
  ph: 'Nome o archetipo, es. guardia, capitano…', one: 'NPC', many: 'NPC', textSearch: true,
  prep: all => all.filter(m => m.pk).map((m, k) => Object.assign({}, m, { _i: k })),
  hay: (m, txt) => m.n + (txt ? ' ' + [m.tr, m.act, m.ba, m.re, m.le].map(a => (a || []).map(b => b[0] + ' ' + b[1]).join(' ')).join(' ') + ' ' + (m.d || '') : ''),
  filters: [
    { id: 'arch', label: 'Archetipo', opts: d => [...new Set(d.map(npcArch))].sort((a, b) => a.localeCompare(b, 'it')).map(a => [a, a]), test: (m, v) => npcArch(m) === v },
    { id: 'crmin', label: 'GS minimo', opts: () => CR_LIST.map(c => [c, c]), test: (m, v) => crNum(m.cr) >= crNum(v) },
    { id: 'crmax', label: 'GS massimo', opts: () => CR_LIST.map(c => [c, c]), test: (m, v) => m.cr !== '' && crNum(m.cr) <= crNum(v) },
    { id: 'src', label: 'Manuale', opts: d => [...new Set(d.map(m => m.pk))].map(s => [s, s]), test: (m, v) => m.pk === v },
    { id: 'cast', label: 'Solo incantatori', type: 'check', test: m => !!m.spl || [m.tr, m.act].some(a => (a || []).some(b => /spellcasting/i.test(b[0]))) }
  ],
  sorts: [['nome', 'Archetipo e GS', (a, b) => npcArch(a).localeCompare(npcArch(b), 'it') || crNum(a.cr) - crNum(b.cr)], ['gs', 'Grado di sfida, crescente', (a, b) => crNum(a.cr) - crNum(b.cr) || a.n.localeCompare(b.n)], ['gsd', 'Grado di sfida, decrescente', (a, b) => crNum(b.cr) - crNum(a.cr) || a.n.localeCompare(b.n)]],
  row: m => ({ t: m.n, s: `${SIZE[m.sz] || m.sz} · ${m.pk}`, b: m.cr ? 'GS ' + m.cr : '—' }),
  detail: m => monsterHTML(m) + monsterActions(),
  bind: (m, d) => bindMonster(m, d)
});

VIEWS.incantesimi = makeList({
  key: 'incantesimi', trn: true, file: 'spells', title: 'Incantesimi', intro: 'Tutti gli incantesimi, filtrabili per livello, scuola, classe e tempo di lancio. I testi sono in inglese, come nei manuali di origine.',
  ph: 'Nome dell\'incantesimo, es. fireball…', one: 'incantesimo', many: 'incantesimi', textSearch: true,
  hay: (s, txt) => s.n + (txt ? ' ' + s.x : ''),
  filters: [
    { id: 'lv', label: 'Livello', opts: () => Array.from({ length: 10 }, (_, i) => [String(i), lvlLabel(i)]), test: (s, v) => s.l === +v },
    { id: 'sc', label: 'Scuola', opts: () => Object.entries(SCHOOL).sort((a, b) => a[1].localeCompare(b[1], 'it')), test: (s, v) => s.sc === v },
    { id: 'cl', label: 'Classe', opts: () => Object.keys(CLS).filter(k => !/Mystic|Blood/.test(k)).map(k => [k, CLS[k]]).sort((a, b) => a[1].localeCompare(b[1], 'it')), test: (s, v) => s.c.some(c => c === v || c.startsWith(v + ' (')) },
    { id: 'ti', label: 'Tempo di lancio', opts: () => [['a', 'Azione'], ['b', 'Azione bonus'], ['r', 'Reazione'], ['l', 'Più lungo']], test: (s, v) => { const t = norm(s.ti); const k = /bonus/.test(t) ? 'b' : /reaction/.test(t) ? 'r' : /^1 action/.test(t) ? 'a' : 'l'; return k === v; } },
    { id: 'src', label: 'Manuale', opts: srcOpts, test: (s, v) => s.s === v },
    { id: 'ri', label: 'Solo rituali', type: 'check', test: s => s.ri },
    { id: 'co', label: 'Solo concentrazione', type: 'check', test: s => /concentration/i.test(s.du) },
    { id: 'nc', label: 'Escludi concentrazione', type: 'check', test: s => !/concentration/i.test(s.du) },
    { id: 'dm', label: 'Solo che infliggono danni', type: 'check', test: s => /\d+d\d+\s+\w+\s+damage/i.test(s.x) }
  ],
  sorts: [['nome', 'Nome', (a, b) => a.n.localeCompare(b.n)], ['lv', 'Livello', (a, b) => a.l - b.l || a.n.localeCompare(b.n)]],
  row: s => ({ t: s.n, s: `${lvlLabel(s.l)} · ${SCHOOL[s.sc] || s.sc}${/concentration/i.test(s.du) ? ' · concentrazione' : ''}${s.ri ? ' · rituale' : ''}`, b: s.l === 0 ? 'T' : s.l + '°' }),
  detail: spellHTML, bind: bindSpell
});

VIEWS.oggetti = makeList({
  key: 'oggetti', trn: true, file: 'items', title: 'Oggetti', intro: 'Armi, armature, equipaggiamento e oggetti magici, con rarità e sintonia.',
  ph: 'Nome dell\'oggetto, es. bag of holding…', one: 'oggetto', many: 'oggetti', textSearch: true,
  hay: (it, txt) => it.n + ' ' + (ITYPE[it.ty] || '') + (txt ? ' ' + it.x : ''),
  filters: [
    { id: 'cat', label: 'Categoria', opts: () => Object.entries(ICAT).map(([k, v]) => [k, v[0]]), test: (it, v) => ICAT[v][1].includes(it.ty) },
    { id: 'rar', label: 'Rarità', opts: () => RAR_ORDER.map(r => [r, RAR[r]]), test: (it, v) => it.r === v },
    { id: 'mag', label: 'Magia', any: 'Tutti', opts: () => [['1', 'Solo magici'], ['0', 'Solo non magici']], test: (it, v) => (v === '1') === !!(it.m || it.r) },
    { id: 'at', label: 'Sintonia', opts: () => [['1', 'Richiesta'], ['0', 'Non richiesta']], test: (it, v) => (v === '1') === !!it.at },
    { id: 'src', label: 'Manuale', opts: srcOpts, test: (it, v) => it.s === v }
  ],
  sorts: [['nome', 'Nome', (a, b) => a.n.localeCompare(b.n)], ['rar', 'Rarità', (a, b) => RAR_ORDER.indexOf(b.r) - RAR_ORDER.indexOf(a.r) || a.n.localeCompare(b.n)], ['val', 'Valore', (a, b) => (+b.v || 0) - (+a.v || 0)]],
  row: it => ({ t: it.n, s: `${ITYPE[it.ty] || it.ty}${it.at ? ' · sintonia' : ''} · ${it.s}`, b: it.r ? RAR[it.r] : (it.v ? fmtN(+it.v) + ' mo' : null), bc: rarCls(it.r) }),
  detail: itemHTML
});

/* ---------- classi ---------- */
const subGroup = s => /\(UA\)/.test(s.n) ? 'ua' : /\((Twitter|Livestream|PSA|Homebrew)\)/.test(s.n) ? 'extra' : s.g;
function slotsTable(c) {
  const rows = Object.entries(c.sl || {}).map(([l, v]) => [+l, String(v).split(',').map(x => parseInt(x, 10) || 0)]);
  if (!rows.some(r => r[1].slice(1).some(n => n > 0))) return '';
  const max = Math.max(...rows.map(r => { let m = 0; r[1].forEach((n, i) => { if (n > 0 && i > 0) m = i; }); return m; }));
  return `<h3>Slot incantesimo per livello</h3>${/Fighter|Rogue/.test(c.n) ? '<p class="hint">Per Guerriero e Ladro valgono solo con Cavaliere mistico e Mistificatore arcano.</p>' : ''}
  <div class="tbl"><table class="sl"><thead><tr><th>Liv.</th><th>Trucch.</th>${Array.from({ length: max }, (_, i) => `<th>${i + 1}°</th>`).join('')}</tr></thead>
  <tbody>${rows.sort((a, b) => a[0] - b[0]).map(([l, v]) => `<tr><th>${l}</th>${Array.from({ length: max + 1 }, (_, i) => `<td>${v[i] || '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function classHTML(c) {
  const pr = (c.pr || '').split(',').map(x => x.trim()).filter(Boolean);
  const saves = pr.filter(x => statOf(x) && /^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)$/i.test(x)).map(statOf);
  const skills = pr.filter(x => SKILL[x.toLowerCase()]).map(x => SKILL[x.toLowerCase()][0]);
  const feats = c.f.map(f => `<details class="feat"><summary><span class="lvl">${f[0]}°</span><span>${esc(f[1])}${f[3] ? ' <small class="hint">(opzionale)</small>' : ''}</span></summary>${fmt(f[2])}</details>`).join('');
  const subs = c.sub.filter(s => okGroup(subGroup(s)));
  return `<h2>${esc(clsIt(c.n))}</h2><p class="d-sub">${esc(c.n)} · ${esc(c.s)}</p><hr class="rule">
  <dl class="kv">${c.hd ? `<dt>Dado vita</dt><dd>d${esc(c.hd)} (al 1° livello ${esc(c.hd)} + COS)</dd>` : ''}
  ${saves.length ? `<dt>Tiri salvezza</dt><dd>${esc(saves.join(', '))}</dd>` : ''}
  ${skills.length ? `<dt>Abilità</dt><dd>${esc(c.ns || '?')} a scelta tra ${esc(skills.join(', '))}</dd>` : ''}
  ${c.arm ? `<dt>Armature</dt><dd>${esc(c.arm)}</dd>` : ''}${c.wp ? `<dt>Armi</dt><dd>${esc(c.wp)}</dd>` : ''}${c.to ? `<dt>Strumenti</dt><dd>${esc(c.to)}</dd>` : ''}
  ${c.sa && c.sa !== 'None' ? `<dt>Incantatore</dt><dd>${esc(statOf(c.sa) || c.sa)}</dd>` : ''}${c.we ? `<dt>Ricchezza iniziale</dt><dd>${esc(c.we)} mo</dd>` : ''}</dl>
  ${slotsTable(c)}<h3>Privilegi per livello</h3>${feats}
  <h3>Sottoclassi (${subs.length})</h3>${subs.map(s => `<details class="sub"><summary><span>${esc(s.n)}</span><small class="hint">dal ${s.lv}° · ${esc(s.s)}</small></summary><div>${fmt(s.x)}${s.f.map(f => `<details class="feat"><summary><span class="lvl">${f[0]}°</span><span>${esc(f[1])}</span></summary>${fmt(f[2])}</details>`).join('')}</div></details>`).join('') || '<p class="hint">Nessuna sottoclasse nelle fonti attive.</p>'}`;
}
VIEWS.classi = makeList({
  key: 'classi', file: 'classes', title: 'Classi', intro: 'Ogni classe con privilegi livello per livello, slot incantesimo e tutte le sottoclassi. Tocca un privilegio per leggerlo.',
  ph: 'Classe o sottoclasse, es. paladino, champion…', one: 'classe', many: 'classi',
  hay: c => c.n + ' ' + clsIt(c.n) + ' ' + c.sub.map(s => s.n).join(' '), alt: c => clsIt(c.n),
  filters: [{ id: 'cast', label: 'Solo incantatori', type: 'check', test: c => c.sa && c.sa !== 'None' }],
  sorts: [['nome', 'Nome', (a, b) => clsIt(a.n).localeCompare(clsIt(b.n), 'it')]],
  row: c => ({ t: clsIt(c.n), s: `${c.n}${c.hd ? ' · d' + c.hd : ''} · ${c.sub.filter(s => okGroup(subGroup(s))).length} sottoclassi`, b: c.hd ? 'd' + c.hd : null }),
  detail: classHTML
});

VIEWS.razze = makeList({
  key: 'razze', file: 'races', title: 'Razze', intro: 'Razze e sottorazze con aumenti di caratteristica, velocità e tratti.',
  ph: 'Nome della razza, es. elfo, tiefling…', one: 'razza', many: 'razze',
  hay: r => r.n + ' ' + raceIt(r.n), alt: r => raceIt(r.n),
  filters: [
    { id: 'sz', label: 'Taglia', opts: () => [['S', 'Piccola'], ['M', 'Media']], test: (r, v) => r.sz === v },
    { id: 'ab', label: 'Aumenta', opts: () => ABIL.map(a => [a, a]), test: (r, v) => (raceAb(r.ab)[v] || 0) > 0 },
    { id: 'src', label: 'Manuale', opts: srcOpts, test: (r, v) => r.s === v },
    { id: 'nodmg', label: 'Nascondi versioni per mostri (DMG)', type: 'check', test: r => !/\(DMG\)/.test(r.n) }
  ],
  sorts: [['nome', 'Nome', (a, b) => raceIt(a.n).localeCompare(raceIt(b.n), 'it')]],
  row: r => ({ t: raceIt(r.n), s: `${raceIt(r.n) !== r.n ? r.n + ' · ' : ''}${abTxt(raceAb(r.ab)) || 'aumenti a scelta'} · ${r.s}`, b: SIZE[r.sz] || r.sz }),
  detail: r => `<h2>${esc(raceIt(r.n))}</h2><p class="d-sub">${esc(r.n)}</p><hr class="rule"><dl class="kv">
    <dt>Caratteristiche</dt><dd>${esc(abTxt(raceAb(r.ab)) || 'a scelta')}</dd><dt>Taglia</dt><dd>${esc(SIZE[r.sz] || r.sz)}</dd>
    <dt>Velocità</dt><dd>${esc(r.sp)} ft (${ftToM(+r.sp || 30)} m)</dd>${r.pr ? `<dt>Competenze</dt><dd>${esc(r.pr)}</dd>` : ''}${r.sa ? `<dt>Incantatore</dt><dd>${esc(statOf(r.sa) || r.sa)}</dd>` : ''}</dl>
    <hr class="rule">${traitsHTML(r.tr)}<p class="d-src">Fonte: ${esc(r.s)}</p>`
});

VIEWS.talenti = makeList({
  key: 'talenti', trn: true, file: 'feats', title: 'Talenti e background', intro: 'Talenti con prerequisiti e background con privilegi e tratti suggeriti.',
  ph: 'Nome del talento o del background…', one: 'voce', many: 'voci', textSearch: true,
  prep: () => DATA.feats.map(f => Object.assign({}, f, { k: 'f' })).concat(DATA.backgrounds.map(b => Object.assign({}, b, { k: 'b' }))).map((x, i) => Object.assign(x, { _i: i })),
  hay: (x, txt) => x.n + (txt ? ' ' + (x.x || '') + ' ' + (x.tr || []).map(t => t[1]).join(' ') : ''),
  filters: [
    { id: 'k', label: 'Mostra', any: 'Talenti e background', opts: () => [['f', 'Solo talenti'], ['b', 'Solo background']], test: (x, v) => x.k === v },
    { id: 'pre', label: 'Prerequisito', opts: () => [['0', 'Senza prerequisiti'], ['1', 'Con prerequisiti']], test: (x, v) => x.k === 'f' && (v === '1') === !!x.pre },
    { id: 'src', label: 'Manuale', opts: srcOpts, test: (x, v) => x.s === v }
  ],
  sorts: [['nome', 'Nome', (a, b) => a.n.localeCompare(b.n)]],
  row: x => ({ t: x.n, s: x.k === 'f' ? (x.pre ? 'Prerequisito: ' + x.pre : 'Nessun prerequisito') + ' · ' + x.s : (x.pr ? 'Competenze: ' + x.pr : '') + ' · ' + x.s, b: x.k === 'f' ? 'Talento' : 'Background' }),
  detail: x => x.k === 'f'
    ? `<h2>${esc(x.n)}</h2><p class="d-sub">Talento${x.pre ? ' · prerequisito: ' + esc(x.pre) : ''}</p><hr class="rule">${fmt(x.x)}<p class="d-src">Fonte: ${esc(x.s)}</p>`
    : `<h2>${esc(x.n)}</h2><p class="d-sub">Background${x.pr ? ' · competenze: ' + esc(x.pr) : ''}</p><hr class="rule">${traitsHTML(x.tr)}<p class="d-src">Fonte: ${esc(x.s)}</p>`
});
// i talenti hanno bisogno anche dei background
{ const orig = VIEWS.talenti.mount; VIEWS.talenti.mount = async el => { el.innerHTML = '<p class="loading">Caricamento…</p>'; await loadMany(['feats', 'backgrounds'], $('.loading', el)); return orig(el); }; }

/* ================= generatore di PNG ================= */
const KITS = {
  Barbarian: { pri: ['FOR', 'COS', 'DES'], w: [['Ascia bipenne', 'FOR', '1d12', 'tagliente'], ['Giavellotto', 'FOR', '1d6', 'perforante']], a: [], un: 'bar' },
  Bard: { pri: ['CAR', 'DES', 'COS'], w: [['Stocco', 'DES', '1d8', 'perforante'], ['Pugnale', 'DES', '1d4', 'perforante']], a: [['Armatura di cuoio', 11, 'leggera']] },
  Cleric: { pri: ['SAG', 'COS', 'FOR'], w: [['Mazza', 'FOR', '1d6', 'contundente'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [['Corazza di scaglie', 14, 'media'], ['Scudo', 2, 'scudo']] },
  Druid: { pri: ['SAG', 'COS', 'DES'], w: [['Scimitarra', 'DES', '1d6', 'tagliente'], ['Bastone ferrato', 'FOR', '1d6', 'contundente']], a: [['Armatura di pelle', 12, 'media'], ['Scudo di legno', 2, 'scudo']] },
  Fighter: { pri: ['FOR', 'COS', 'DES'], w: [['Spada lunga', 'FOR', '1d8', 'tagliente'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [['Cotta di maglia', 16, 'pesante'], ['Scudo', 2, 'scudo']] },
  Monk: { pri: ['DES', 'SAG', 'COS'], w: [['Spada corta', 'DES', '1d6', 'perforante'], ['Colpo senz\'armi', 'DES', 'MA', 'contundente']], a: [], un: 'monk' },
  Paladin: { pri: ['FOR', 'CAR', 'COS'], w: [['Spada lunga', 'FOR', '1d8', 'tagliente'], ['Giavellotto', 'FOR', '1d6', 'perforante']], a: [['Cotta di maglia', 16, 'pesante'], ['Scudo', 2, 'scudo']] },
  Ranger: { pri: ['DES', 'SAG', 'COS'], w: [['Arco lungo', 'DES', '1d8', 'perforante'], ['Spada corta', 'DES', '1d6', 'perforante']], a: [['Cuoio borchiato', 12, 'leggera']] },
  Rogue: { pri: ['DES', 'INT', 'COS'], w: [['Stocco', 'DES', '1d8', 'perforante'], ['Arco corto', 'DES', '1d6', 'perforante']], a: [['Armatura di cuoio', 11, 'leggera']] },
  Sorcerer: { pri: ['CAR', 'COS', 'DES'], w: [['Pugnale', 'DES', '1d4', 'perforante'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [] },
  Warlock: { pri: ['CAR', 'COS', 'DES'], w: [['Pugnale', 'DES', '1d4', 'perforante'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [['Armatura di cuoio', 11, 'leggera']] },
  Wizard: { pri: ['INT', 'COS', 'DES'], w: [['Bastone ferrato', 'FOR', '1d6', 'contundente'], ['Pugnale', 'DES', '1d4', 'perforante']], a: [] },
  Artificer: { pri: ['INT', 'COS', 'DES'], w: [['Martello leggero', 'FOR', '1d4', 'contundente'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [['Corazza di scaglie', 14, 'media'], ['Scudo', 2, 'scudo']] },
  'Blood Hunter': { pri: ['FOR', 'COS', 'INT'], w: [['Spada lunga', 'FOR', '1d8', 'tagliente'], ['Balestra leggera', 'DES', '1d8', 'perforante']], a: [['Cuoio borchiato', 12, 'leggera']] },
  '': { pri: [], w: [['Randello', 'FOR', '1d4', 'contundente'], ['Pugnale', 'DES', '1d4', 'perforante']], a: [] }
};
const CASTERS = { Bard: 'full', Cleric: 'full', Druid: 'full', Sorcerer: 'full', Wizard: 'full', Paladin: 'half', Ranger: 'half', Artificer: 'half', Warlock: 'pact' };
const PACT = [0, [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5]];
const COMMON_RACES = ['Human', 'Human', 'Human', 'Human', 'Elf (High)', 'Elf (Wood)', 'Elf (Drow)', 'Dwarf (Hill)', 'Dwarf (Mountain)', 'Halfling (Lightfoot)', 'Halfling (Stout)', 'Gnome (Forest)', 'Gnome (Rock)', 'Half-Elf', 'Half-Elf', 'Half-Orc', 'Dragonborn', 'Tiefling'];
const SKIP_RT = /^(Description|Age|Alignment|Size|Speed|Languages?|Ability Score Increase|Subrace|Creature Type|Variant.*)$/i;
const SKIP_CF = /^(Starting |Multiclass )|Ability Score Improvement|feature$|^Fighting Style:|Proficiency Versatility|Optional Class Features/i;
const roll4d6 = () => { const r = [rnd(6), rnd(6), rnd(6), rnd(6)].sort((a, b) => b - a); return r[0] + r[1] + r[2]; };

const NPCV = (() => {
  let root, cur = null;
  const saved = () => STORE.get('compendio-png-salvati', []);
  const opts = { race: '', cls: '', sub: '', lvl: 'r1', align: '', method: 'array', people: '', gender: '' };

  function racePool() {
    return DATA.races.filter(r => okGroup(r.g) && !/\(DMG\)|Custom Lineage|\(Variant\)/.test(r.n));
  }
  function findRace(n) { return DATA.races.find(r => r.n === n && okGroup(r.g)) || DATA.races.find(r => r.n === n); }
  function classPool() { return DATA.classes.filter(c => okGroup(c.g) && c.hd && KITS[c.n.split(' (')[0]] && !/\(/.test(c.n)); }
  function levelFrom(v) { if (v === 'r1') return rnd(4); if (v === 'r2') return 4 + rnd(6); if (v === 'r3') return 10 + rnd(10); return Math.max(1, Math.min(20, +v || 1)); }

  function gen(keepName) {
    const o = opts;
    const race = o.race === 'tutte' ? pick(racePool()) : findRace(o.race || pick(COMMON_RACES)) || pick(racePool());
    const clsName = o.cls === '' ? pick(classPool()).n : o.cls;
    const C = clsName === 'none' ? null : DATA.classes.find(c => c.n === clsName);
    const lvl = levelFrom(o.lvl);
    const kit = KITS[C ? C.n : ''] || KITS[''];
    // caratteristiche
    let base = o.method === '4d6' ? Array.from({ length: 6 }, roll4d6).sort((a, b) => b - a) : o.method === 'pop' ? shuffle([13, 12, 11, 10, 10, 9]) : [15, 14, 13, 12, 10, 8];
    const stats = {}; const order = kit.pri.length ? kit.pri.concat(shuffle(ABIL.filter(a => !kit.pri.includes(a)))) : shuffle(ABIL);
    order.forEach((a, i) => { stats[a] = base[i]; });
    let rab = raceAb(race.ab); if (!Object.keys(rab).length && order.length) rab = { [order[0]]: 2, [order[1]]: 1 };
    Object.entries(rab).forEach(([k, v]) => { stats[k] = Math.max(1, stats[k] + v); });
    if (C) {
      const asi = [4, 8, 12, 16, 19].concat(C.n === 'Fighter' ? [6, 14] : C.n === 'Rogue' ? [10] : []).filter(l => l <= lvl).length;
      for (let i = 0; i < asi; i++) { let pts = 2; for (const a of order) { while (pts > 0 && stats[a] < 20) { stats[a]++; pts--; } if (!pts) break; } }
    }
    const prof = 2 + Math.floor((lvl - 1) / 4);
    const hd = C ? +C.hd : 8;
    let hp = hd + mod(stats.COS) + (lvl - 1) * (Math.floor(hd / 2) + 1 + mod(stats.COS));
    if ((race.tr || []).some(t => /Dwarven Toughness/i.test(t[0]))) hp += lvl;
    hp = Math.max(1, hp);
    // sottoclasse
    let sub = null;
    if (C) {
      const subs = C.sub.filter(s => okGroup(subGroup(s)));
      if (o.sub && o.sub !== 'none') sub = subs.find(s => s.n === o.sub) || null;
      else if (!o.sub && subs.length) { const cand = subs.filter(s => s.lv <= lvl); if (cand.length) sub = pick(cand); }
      if (sub && sub.lv > lvl) sub = null;
    }
    // competenze
    const pr = C ? (C.pr || '').split(',').map(x => x.trim()) : [];
    const saves = pr.filter(x => /^(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma)$/i.test(x)).map(statOf).slice(0, 2);
    const skillPool = pr.filter(x => SKILL[x.toLowerCase()]);
    const skills = shuffle(skillPool).slice(0, +(C && C.ns) || 2).map(x => SKILL[x.toLowerCase()]);
    if (!C) skills.push(...shuffle(Object.values(SKILL)).slice(0, 2));
    // armi e armature
    const magic = lvl >= 17 ? 2 : lvl >= 11 ? 1 : 0;
    const maDie = lvl >= 17 ? '1d10' : lvl >= 11 ? '1d8' : lvl >= 5 ? '1d6' : '1d4';
    const weapons = kit.w.map(([n, s, d, t], i) => ({ id: uid(), name: n + (magic && i === 0 ? ` +${magic}` : ''), stat: s, fixed: null, dmg: d === 'MA' ? maDie : d, dtype: t, prof: true, magic: i === 0 ? magic : 0 }));
    const armors = kit.a.map(([n, ac, k]) => {
      let name = n, a = ac;
      if (k === 'pesante' && lvl >= 9) { name = 'Armatura a piastre'; a = 18; } else if (k === 'pesante' && lvl >= 5) { name = 'Armatura a strisce'; a = 17; }
      if (k === 'media' && lvl >= 5) { name = 'Mezza armatura'; a = 15; }
      if (k === 'leggera' && lvl >= 5) { name = 'Cuoio borchiato'; a = 12; }
      return { id: uid(), name, ac: a, kind: k, equipped: true };
    });
    let acMode = 'auto';
    if (kit.un === 'bar') acMode = String(10 + mod(stats.DES) + mod(stats.COS));
    if (kit.un === 'monk') acMode = String(10 + mod(stats.DES) + mod(stats.SAG));
    if (C && C.n === 'Sorcerer' && sub && /Draconic/.test(sub.n)) acMode = String(13 + mod(stats.DES));
    const ac = acMode !== 'auto' ? +acMode : (() => { let b = 10 + mod(stats.DES); for (const a of armors) { if (a.kind === 'leggera') b = a.ac + mod(stats.DES); if (a.kind === 'media') b = a.ac + Math.min(2, mod(stats.DES)); if (a.kind === 'pesante') b = a.ac; } return b + armors.filter(a => a.kind === 'scudo').reduce((s, a) => s + a.ac, 0); })();
    // incantesimi
    let spells = [], slots = {}, castStat = '';
    let casterCls = C ? C.n : '', slotRow = null;
    if (C && CASTERS[C.n]) slotRow = String(C.sl[lvl] || '').split(',').map(x => parseInt(x, 10) || 0);
    if (C && (C.n === 'Fighter' || C.n === 'Rogue') && sub && /Eldritch Knight|Arcane Trickster/.test(sub.n)) { casterCls = 'Wizard'; slotRow = String(C.sl[lvl] || '').split(',').map(x => parseInt(x, 10) || 0); }
    if (C && C.n === 'Warlock') { const p = PACT[lvl]; slotRow = [parseInt(String(C.sl[lvl] || '2'), 10) || 2]; for (let i = 1; i <= 5; i++) slotRow[i] = i === p[1] ? p[0] : 0; }
    if (slotRow && slotRow.slice(1).some(n => n > 0) || (slotRow && slotRow[0] > 0)) {
      castStat = casterCls === 'Wizard' ? 'INT' : statOf(C.sa) || kit.pri[0];
      slotRow.slice(1).forEach((n, i) => { if (n > 0) slots[i + 1] = n; });
      const maxL = Math.max(0, ...Object.keys(slots).map(Number));
      const pool = DATA.spells.filter(s => okGroup(s.g) && s.c.some(c => c === casterCls || c === casterCls + ' (' + (sub ? sub.n.split(' (')[0] : '') + ')'));
      const take = (lv, n) => { const p = pool.filter(s => s.l === lv); const cmb = shuffle(p.filter(isCombatSpell)), oth = shuffle(p.filter(s => !isCombatSpell(s))); const out = []; while (out.length < n && (cmb.length || oth.length)) out.push((Math.random() < .65 && cmb.length) || !oth.length ? cmb.pop() : oth.pop()); return out; };
      spells = take(0, slotRow[0] || 0);
      const lo = C.n === 'Warlock' ? 1 : 1;
      for (let L = lo; L <= maxL; L++) spells = spells.concat(take(L, L === maxL ? 2 : (L <= 2 ? 3 : 2)));
    }
    const fspells = spells.map(spellToForgia);
    // privilegi
    const seen = new Set(); const feats = [];
    if (C) {
      for (const f of C.f) { if (f[0] > lvl || f[3] || SKIP_CF.test(f[1])) continue; const k = f[1].replace(/\s*\(.*\)$/, ''); if (seen.has(k)) continue; seen.add(k); feats.push([f[1], f[2]]); }
      const styles = C.f.filter(f => /^Fighting Style:/.test(f[1]) && f[0] <= lvl); if (styles.length) { const s = pick(styles); feats.push([s[1], s[2]]); }
      if (sub) { feats.push([sub.n, sub.x]); sub.f.filter(f => f[0] <= lvl).forEach(f => feats.push([f[1], f[2]])); }
    }
    const rtraits = (race.tr || []).filter(t => !SKIP_RT.test(t[0])).map(t => [t[0], t[1]]);
    // nome e personalità
    const people = o.people || NAMES.peopleFor(race.n);
    const nm = keepName && cur ? { full: cur.name, people: cur.people, g: cur.gender } : NAMES.one(people, o.gender);
    const T = NAMES.TRAITS;
    const persona = keepName && cur ? cur.persona : { Aspetto: pick(T.aspetto), Carattere: pick(T.carattere), Motivazione: pick(T.motivazione), Segreto: pick(T.segreto), Manierismo: pick(T.manierismo) };
    if (!C && !(keepName && cur)) persona.Mestiere = pick(NAMES.JOBS);
    const speedFt = parseInt(race.sp, 10) || 30;
    const perc = skills.some(s => s[0] === 'Percezione') ? prof : 0;
    cur = {
      name: nm.full, people: nm.people, gender: nm.g, race: race.n, raceLabel: raceIt(race.n), cls: C ? C.n : '', clsLabel: C ? clsIt(C.n) : 'Popolano', sub: sub ? sub.n : '', lvl,
      align: o.align || pick(NAMES.ALIGN), stats, hp, ac, acMode, prof, speed: ftToM(speedFt) + ' m', saves, skills, weapons, armors, castStat, slots, spellNames: spells.map(s => s.n), fspells,
      feats, rtraits, persona, pp: 10 + mod(stats.SAG) + perc
    };
    return cur;
  }
  const toChar = npcToChar;
  function wLine(n, w) { const m = w.stat ? mod(n.stats[w.stat]) : 0; return `${w.name}: ${sgn(m + n.prof + (w.magic || 0))} per colpire, ${w.dmg}${sgn(m + (w.magic || 0)).replace('+0', '')} ${w.dtype}`; }
  function card(n) {
    const cm = n.castStat ? mod(n.stats[n.castStat]) : 0;
    const byL = {}; n.fspells.forEach(s => { (byL[s.level] = byL[s.level] || []).push(s.name); });
    return `<div class="panel npc"><div class="npc-head"><h2>${esc(n.name)}</h2><button class="btn small" data-g="rename">Altro nome</button></div>
    <p class="d-sub">${esc(n.raceLabel)} · ${esc(n.clsLabel)} ${n.lvl}° livello${n.sub ? ' · ' + esc(n.sub) : ''} · ${esc(n.align)}</p>
    <div class="stats3"><div><b>Classe Armatura</b><span>${n.ac}</span></div><div><b>Punti ferita</b><span>${n.hp}</span></div><div><b>Velocità</b><span>${esc(n.speed)}</span></div><div><b>Competenza</b><span>${sgn(n.prof)}</span></div></div>
    <div class="abil">${ABIL.map(a => `<div><b>${a}</b><span>${n.stats[a]} (${sgn(mod(n.stats[a]))})</span></div>`).join('')}</div>
    <dl class="kv">${n.saves.length ? `<dt>Tiri salvezza</dt><dd>${n.saves.map(s => `${s} ${sgn(mod(n.stats[s]) + n.prof)}`).join(', ')}</dd>` : ''}
    <dt>Abilità</dt><dd>${esc(n.skills.map(s => `${s[0]} ${sgn(mod(n.stats[s[1]]) + n.prof)}`).join(', '))}</dd><dt>Percezione passiva</dt><dd>${n.pp}</dd>
    <dt>Armi</dt><dd>${n.weapons.map(w => esc(wLine(n, w))).join('<br>')}</dd>
    ${n.armors.length ? `<dt>Armatura</dt><dd>${esc(n.armors.map(a => a.name).join(', '))}</dd>` : ''}
    ${n.castStat ? `<dt>Incantesimi</dt><dd>CD ${8 + n.prof + cm}, attacco ${sgn(n.prof + cm)} (${n.castStat})${Object.keys(n.slots).length ? ' · slot ' + Object.entries(n.slots).map(([k, v]) => `${k}°: ${v}`).join(', ') : ''}</dd>` : ''}</dl>
    ${n.castStat ? Object.keys(byL).sort((a, b) => a - b).map(l => `<h4>${lvlLabel(+l) === 'Trucchetto' ? 'Trucchetti' : lvlLabel(+l)}</h4><div class="tags">${byL[l].map(s => `<button class="tag btn small" data-sp="${esc(s)}">${esc(s)}</button>`).join('')}</div>`).join('') : ''}
    ${n.feats.length ? `<h4>Privilegi di classe</h4><div class="tags">${n.feats.map((f, i) => `<button class="tag btn small" data-cf="${i}">${esc(f[0])}</button>`).join('')}</div>` : ''}
    ${n.rtraits.length ? `<h4>Tratti razziali</h4><div class="tags">${n.rtraits.map((f, i) => `<button class="tag btn small" data-rt="${i}">${esc(f[0])}</button>`).join('')}</div>` : ''}
    <h4>Personalità</h4><div class="persona">${Object.entries(n.persona).map(([k, v]) => `<div><b>${esc(k)}</b>${esc(v)}</div>`).join('')}</div>
    <div class="actions"><button class="btn primary" data-g="forgia">Aggiungi alla Forgia</button><button class="btn" data-g="ordine">Aggiungi all'Ordine</button>
    <button class="btn" data-g="save">Salva PNG</button><button class="btn" data-g="text">Copia testo Forgia</button><button class="btn" data-g="persona">Altra personalità</button></div></div>`;
  }
  function renderSaved() {
    const s = saved(); const box = $('#png-saved', root);
    box.innerHTML = s.length ? s.map((n, i) => `<div class="row" role="group"><span><b>${esc(n.name)}</b><small>${esc(n.raceLabel)} · ${esc(n.clsLabel)} ${n.lvl}</small></span><span class="btnrow"><button class="btn small" data-open="${i}">Apri</button><button class="btn small" data-del="${i}" aria-label="Elimina ${esc(n.name)}">Elimina</button></span></div>`).join('') : '<p class="hint">Nessun PNG salvato. Quelli che salvi restano in questo browser.</p>';
  }
  function show() { $('#png-out', root).innerHTML = card(cur); }
  function fillSubs() {
    const sel = $('#png-sub', root); const C = DATA.classes.find(c => c.n === opts.cls);
    if (!C) { sel.innerHTML = '<option value="">Casuale</option>'; sel.disabled = !!opts.cls && opts.cls === 'none'; return; }
    sel.disabled = false;
    sel.innerHTML = `<option value="">Casuale</option><option value="none">Nessuna</option>` + C.sub.filter(s => okGroup(subGroup(s))).map(s => `<option value="${esc(s.n)}">${esc(s.n)} (dal ${s.lv}°)</option>`).join('');
    opts.sub = '';
  }
  async function mount(el) {
    root = el;
    el.innerHTML = '<div class="view-head"><h2>PNG rapido</h2></div><p class="loading">Caricamento…</p>';
    try { await loadMany(['races', 'classes', 'spells'], $('.loading', el)); } catch (e) { $('.loading', el).textContent = 'Non riesco a caricare i dati.'; return; }
    const races = racePool().map(r => r.n).filter((v, i, a) => a.indexOf(v) === i).sort((a, b) => raceIt(a).localeCompare(raceIt(b), 'it'));
    el.innerHTML = `<div class="view-head"><h2>PNG rapido</h2><p>Un personaggio completo in un tocco: caratteristiche, armi, incantesimi, privilegi e personalità. Lascia «Casuale» dove non ti interessa scegliere.</p></div>
    <div class="gen"><div>
      <form class="panel gen-form" id="png-form">
        <label class="f">Razza<select data-o="race"><option value="">Casuale (razze comuni)</option><option value="tutte">Casuale (tutte le razze)</option>${races.map(r => `<option value="${esc(r)}">${esc(raceIt(r))}${raceIt(r) !== r ? ' · ' + esc(r) : ''}</option>`).join('')}</select></label>
        <label class="f">Classe<select data-o="cls"><option value="">Casuale</option><option value="none">Nessuna (popolano)</option>${classPool().map(c => `<option value="${esc(c.n)}">${esc(clsIt(c.n))}</option>`).join('')}</select></label>
        <label class="f">Sottoclasse<select data-o="sub" id="png-sub"><option value="">Casuale</option></select></label>
        <div class="two"><label class="f">Livello<select data-o="lvl"><option value="r1">Casuale 1–4</option><option value="r2">Casuale 5–10</option><option value="r3">Casuale 11–20</option>${Array.from({ length: 20 }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}</select></label>
        <label class="f">Caratteristiche<select data-o="method"><option value="array">Serie standard</option><option value="4d6">4d6, scarta il più basso</option><option value="pop">Persona comune</option></select></label></div>
        <div class="two"><label class="f">Allineamento<select data-o="align"><option value="">Casuale</option>${NAMES.ALIGN.map(a => `<option>${a}</option>`).join('')}</select></label>
        <label class="f">Genere del nome<select data-o="gender"><option value="">Casuale</option><option value="m">Maschile</option><option value="f">Femminile</option></select></label></div>
        <label class="f">Stile del nome<select data-o="people"><option value="">In base alla razza</option>${NAMES.PEOPLES.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
        <button class="btn primary" type="submit">Genera PNG</button>
        ${srcBoxes()}
      </form>
      <div class="panel" ><h3>PNG da statblock pronto</h3><p class="hint">Pesca un umanoide dal bestiario (bandito, guardia, cultista…) e gli dà un nome.</p>
        <div class="two gen-form"><label class="f">GS minimo<select id="sb-min">${CR_LIST.slice(0, 24).map(c => `<option ${c === '0' ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="f">GS massimo<select id="sb-max">${CR_LIST.slice(0, 24).map(c => `<option ${c === '5' ? 'selected' : ''}>${c}</option>`).join('')}</select></label></div>
        <div class="btnrow"><button class="btn" id="sb-go">Pesca uno statblock</button></div><div id="sb-out"></div></div>
      <div class="panel"><h3>PNG salvati</h3><div class="saved" id="png-saved"></div></div>
    </div><div id="png-out"></div></div>`;
    const f = $('#png-form', el);
    f.addEventListener('change', e => { const k = e.target.dataset.o; if (!k) return; opts[k] = e.target.value; if (k === 'cls') fillSubs(); });
    f.addEventListener('submit', e => { e.preventDefault(); gen(); show(); if (matchMedia('(max-width: 899px)').matches) $('#png-out', el).scrollIntoView({ behavior: 'smooth' }); });
    bindSrc(el, () => {});
    el.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      const g = t.dataset.g;
      if (g === 'rename') { const nm = NAMES.one(opts.people || NAMES.peopleFor(cur.race), opts.gender); cur.name = nm.full; show(); }
      else if (g === 'persona') { const T = NAMES.TRAITS; cur.persona = Object.assign({ Aspetto: pick(T.aspetto), Carattere: pick(T.carattere), Motivazione: pick(T.motivazione), Segreto: pick(T.segreto), Manierismo: pick(T.manierismo) }, cur.cls ? {} : { Mestiere: pick(NAMES.JOBS) }); show(); }
      else if (g === 'forgia') addToForgia([toChar(cur)]);
      else if (g === 'ordine') addToOrdine([Object.assign({ name: cur.name }, rollInit(cur.stats.DES, cur.iniz))]);
      else if (g === 'text') copyText(forgiaText(toChar(cur)), 'Testo per «Importa da testo»');
      else if (g === 'save') { const s = saved(); s.unshift(JSON.parse(JSON.stringify(cur))); STORE.set('compendio-png-salvati', s.slice(0, 100)); renderSaved(); toast(`${cur.name} salvato`); }
      else if (t.dataset.sp) { const sp = DATA.spells.find(s => s.n === t.dataset.sp); if (sp) openDlg(sp.n, spellHTML(sp).replace(/<h2>.*?<\/h2>/, '')); }
      else if (t.dataset.cf) { const ft = cur.feats[+t.dataset.cf]; openDlg(ft[0], fmt(ft[1])); }
      else if (t.dataset.rt) { const ft = cur.rtraits[+t.dataset.rt]; openDlg(ft[0], fmt(ft[1])); }
      else if (t.dataset.open) { cur = saved()[+t.dataset.open]; show(); $('#png-out', el).scrollIntoView({ behavior: 'smooth' }); }
      else if (t.dataset.del) { const s = saved(); const n = s.splice(+t.dataset.del, 1)[0]; STORE.set('compendio-png-salvati', s); renderSaved(); toast(`${n.name} eliminato`); }
      else if (t.id === 'sb-go') statblock();
    });
    renderSaved(); gen(); show();
  }
  async function statblock() {
    const out = $('#sb-out', root); out.innerHTML = '<p class="loading">Caricamento del bestiario…</p>';
    const M = await loadMany(['monsters'], $('.loading', out)).then(r => r[0]);
    const lo = crNum($('#sb-min', root).value), hi = crNum($('#sb-max', root).value);
    const pool = M.filter(m => okGroup(m.g) && mtypeBase(m.t) === 'humanoid' && crNum(m.cr) >= Math.min(lo, hi) && crNum(m.cr) <= Math.max(lo, hi) && (m.act || []).some(a => a[2]));
    if (!pool.length) { out.innerHTML = '<p class="hint">Nessun umanoide in quell\'intervallo di GS.</p>'; return; }
    const m = pick(pool); const rm = /\((\w[\w\s-]*)\)/.exec(m.t); const raceGuess = rm && !/any race/i.test(rm[1]) ? rm[1] : pick(COMMON_RACES);
    const nm = NAMES.one(NAMES.peopleFor(raceGuess), '').full; const full = `${nm} (${m.n})`;
    out.innerHTML = `<button class="card new" data-mon="${m._i}"><span><b>${esc(full)}</b><small>${esc(raceIt(raceGuess.replace(/^\w/, c => c.toUpperCase())))} · GS ${esc(m.cr)} · CA ${esc(parseInt(m.ac))} · PF ${esc(parseInt(m.hp))}</small></span><span class="badge">Scheda</span></button>`;
    $('[data-mon]', out).addEventListener('click', () => { openDlg(full, monsterHTML(m).replace(/<h2>.*?<\/h2>/, '') + monsterActions()); bindMonster(m, $('.dlg-b', dlg), nm); });
  }
  return { mount, refresh: () => {} };
})();
VIEWS.png = NPCV;

/* ================= estrattore casuale ================= */
VIEWS.estrattore = (() => {
  let root;
  async function mount(el) {
    root = el;
    el.innerHTML = `<div class="view-head"><h2>Estrattore casuale</h2><p>Pesca oggetti e incantesimi a caso, con i filtri che vuoi. Tocca un risultato per leggerne la scheda.</p></div>
    <div class="twopanels">
      <section class="panel"><h3>Oggetti</h3><div class="gen-form">
        <div class="two"><label class="f">Rarità<select id="ex-rar"><option value="">Qualsiasi</option>${RAR_ORDER.map(r => `<option value="${r}">${RAR[r]}</option>`).join('')}</select></label>
        <label class="f">Categoria<select id="ex-cat"><option value="">Qualsiasi</option>${Object.entries(ICAT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label></div>
        <div class="two"><label class="f">Sintonia<select id="ex-at"><option value="">Indifferente</option><option value="1">Richiesta</option><option value="0">Non richiesta</option></select></label>
        <label class="f">Quanti<select id="ex-n">${[1, 2, 3, 4, 5, 6, 8, 10].map(n => `<option ${n === 3 ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
        <label class="chk"><input type="checkbox" id="ex-mag" checked> Solo oggetti magici</label>
        <div class="btnrow"><button class="btn primary" id="ex-items">Estrai oggetti</button><button class="btn" id="ex-items-copy" hidden>Copia elenco</button></div></div>
        <div class="draw" id="ex-items-out"></div></section>
      <section class="panel"><h3>Incantesimi</h3><div class="gen-form">
        <div class="two"><label class="f">Livello minimo<select id="sp-min">${Array.from({ length: 10 }, (_, i) => `<option value="${i}">${lvlLabel(i)}</option>`).join('')}</select></label>
        <label class="f">Livello massimo<select id="sp-max">${Array.from({ length: 10 }, (_, i) => `<option value="${i}" ${i === 9 ? 'selected' : ''}>${lvlLabel(i)}</option>`).join('')}</select></label></div>
        <div class="two"><label class="f">Classe<select id="sp-cl"><option value="">Qualsiasi</option>${Object.keys(CLS).filter(k => !/Mystic|Blood|Barbarian|Monk|Fighter|Rogue/.test(k)).map(k => `<option value="${k}">${CLS[k]}</option>`).join('')}</select></label>
        <label class="f">Scuola<select id="sp-sc"><option value="">Qualsiasi</option>${Object.entries(SCHOOL).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div>
        <label class="f">Quanti<select id="sp-n">${[1, 2, 3, 4, 5, 6, 8, 10].map(n => `<option ${n === 3 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" id="sp-dm"> Solo incantesimi che infliggono danni</label>
        <div class="btnrow"><button class="btn primary" id="ex-spells">Estrai incantesimi</button><button class="btn" id="ex-spells-copy" hidden>Copia elenco</button></div></div>
        <div class="draw" id="ex-spells-out"></div></section>
    </div><div class="panel">${srcBoxes()}</div>`;
    bindSrc(el, () => {});
    let lastI = [], lastS = [];
    el.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'ex-items') {
        const out = $('#ex-items-out', el); out.innerHTML = '<p class="loading">Caricamento…</p>';
        const I = (await loadMany(['items'], $('.loading', out)))[0];
        const r = $('#ex-rar', el).value, c = $('#ex-cat', el).value, at = $('#ex-at', el).value, mg = $('#ex-mag', el).checked, n = +$('#ex-n', el).value;
        const pool = I.filter(it => okGroup(it.g) && (!r || it.r === r) && (!c || ICAT[c][1].includes(it.ty)) && (!at || (at === '1') === !!it.at) && (!mg || it.m || it.r));
        lastI = shuffle(pool).slice(0, n);
        out.innerHTML = lastI.length ? lastI.map(it => `<button class="card new" data-it="${it._i}"><span><b class="${rarCls(it.r)}">${esc(it.n)}</b><small>${esc(ITYPE[it.ty] || '')}${it.at ? ' · sintonia' : ''} · ${esc(it.s)}</small></span><span class="badge ${rarCls(it.r)}">${esc(it.r ? RAR[it.r] : (it.v ? fmtN(+it.v) + ' mo' : '—'))}</span></button>`).join('') : '<p class="hint">Nessun oggetto con questi filtri.</p>';
        $('#ex-items-copy', el).hidden = !lastI.length;
      } else if (b.id === 'ex-spells') {
        const out = $('#ex-spells-out', el); out.innerHTML = '<p class="loading">Caricamento…</p>';
        const S = (await loadMany(['spells'], $('.loading', out)))[0];
        const lo = +$('#sp-min', el).value, hi = +$('#sp-max', el).value, cl = $('#sp-cl', el).value, sc = $('#sp-sc', el).value, n = +$('#sp-n', el).value, dm = $('#sp-dm', el).checked;
        const pool = S.filter(s => okGroup(s.g) && s.l >= Math.min(lo, hi) && s.l <= Math.max(lo, hi) && (!cl || s.c.some(c => c === cl || c.startsWith(cl + ' ('))) && (!sc || s.sc === sc) && (!dm || /\d+d\d+\s+\w+\s+damage/i.test(s.x)));
        lastS = shuffle(pool).slice(0, n);
        out.innerHTML = lastS.length ? lastS.map(s => `<button class="card new" data-spi="${s._i}"><span><b>${esc(s.n)}</b><small>${esc(SCHOOL[s.sc] || '')} · ${esc(s.ti)} · ${esc(s.ra)}</small></span><span class="badge">${s.l === 0 ? 'Trucchetto' : s.l + '° liv.'}</span></button>`).join('') : '<p class="hint">Nessun incantesimo con questi filtri.</p>';
        $('#ex-spells-copy', el).hidden = !lastS.length;
      } else if (b.dataset.it) { const it = DATA.items[+b.dataset.it]; openDlg(it.n, itemHTML(it).replace(/<h2.*?<\/h2>/, '')); }
      else if (b.dataset.spi) { const s = DATA.spells[+b.dataset.spi]; openDlg(s.n, spellHTML(s).replace(/<h2>.*?<\/h2>/, '')); bindSpell(s, $('.dlg-b', dlg)); }
      else if (b.id === 'ex-items-copy') copyText(lastI.map(it => `${it.n}${it.r ? ' (' + RAR[it.r].toLowerCase() + ')' : ''}`).join('\n'), 'Oggetti estratti');
      else if (b.id === 'ex-spells-copy') copyText(lastS.map(s => `${s.n} (${lvlLabel(s.l).toLowerCase()})`).join('\n'), 'Incantesimi estratti');
    });
  }
  return { mount, refresh: () => {} };
})();

/* ================= generatore di nomi ================= */
VIEWS.nomi = (() => {
  function mount(el) {
    el.innerHTML = `<div class="view-head"><h2>Generatore di nomi</h2><p>Nomi per PNG di ogni popolo, più locande e luoghi. Tocca un nome per copiarlo.</p></div>
    <div class="panel gen-form"><div class="fgrid">
      <label class="f">Popolo<select id="nm-p">${NAMES.PEOPLES.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
      <label class="f">Genere<select id="nm-g"><option value="">Misto</option><option value="m">Maschile</option><option value="f">Femminile</option></select></label>
      <label class="f">Quanti<select id="nm-n"><option>6</option><option selected>12</option><option>24</option></select></label></div>
      <div class="btnrow"><button class="btn primary" id="nm-go">Genera nomi</button><button class="btn" id="nm-tav">Nomi di locande</button><button class="btn" id="nm-pl">Nomi di luoghi</button></div></div>
    <div class="names" id="nm-out"></div>`;
    const out = $('#nm-out', el);
    const go = () => { const n = +$('#nm-n', el).value; out.innerHTML = Array.from({ length: n }, () => NAMES.one($('#nm-p', el).value, $('#nm-g', el).value)).map(x => `<button data-copy="${esc(x.full)}">${esc(x.full)}<small>${x.g === 'm' ? 'maschile' : 'femminile'}</small></button>`).join(''); };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'nm-go') go();
      else if (b.id === 'nm-tav') out.innerHTML = Array.from({ length: +$('#nm-n', el).value }, () => NAMES.tavern()).map(x => `<button data-copy="${esc(x)}">${esc(x)}<small>locanda</small></button>`).join('');
      else if (b.id === 'nm-pl') out.innerHTML = Array.from({ length: +$('#nm-n', el).value }, () => NAMES.place()).map(x => `<button data-copy="${esc(x)}">${esc(x)}<small>luogo</small></button>`).join('');
      else if (b.dataset.copy) copyText(b.dataset.copy);
    });
    go();
  }
  return { mount, refresh: () => {} };
})();

/* ================= generatore di dungeon ================= */
let dlP = null;
const downloads = () => dlP || (dlP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('downloads').catch(() => null) : Promise.resolve(window.APP_DOWNLOADS || null));
VIEWS.dungeon = { mount: el => DUNGEON.mount(el, { toast, openDlg, esc, STORE, downloads }), refresh: () => DUNGEON.refresh() };

/* ================= scheda del personaggio ================= */
const COMP = { PACKS, initMod, PARTY_KEY, partyStore, partySave, partyAdd, addToCombat, npcToChar, reloadTool, estimateCR, PERS_KEY, syncCustom, CR_LIST, SIZE, MTYPE, ABIL, DMG, crNum, XP, monsterHTML, monsterToChar, rollInit, addToOrdine, STORE, toast, openDlg, esc, copyText, loadMany, DATA, SKILL, okGroup, raceIt, clsIt, subGroup, SKIP_CF, statOf, DMG_CODE, spellToForgia, spellHTML, bindSpell, fmt, blankChar, addToForgia, downloads };
VIEWS.scheda = { mount: el => SCHEDA.mount(el, COMP), refresh: () => SCHEDA.refresh() };
VIEWS.incontri = { mount: el => INCONTRI.mount(el, COMP), refresh: () => INCONTRI.refresh() };
VIEWS.personali = { mount: el => PERSONALI.mount(el, COMP), refresh: () => PERSONALI.refresh() };
VIEWS.party = { mount: el => PARTY.mount(el, COMP), refresh: () => PARTY.refresh() };
VIEWS.pacchetto = { mount: el => PACCHETTO.mount(el, COMP), refresh: () => PACCHETTO.refresh() };

/* ================= strumenti incorporati ================= */
const TOOLS = {
  forgia: { file: 'forgia.html', title: 'Forgia degli scontri', text: 'Schede, scontri simulati e regolamento del combattimento dinamico. I mostri e i PNG che aggiungi dal compendio compaiono qui tra le schede.' },
  ordine: { file: 'ordine.html', title: 'Ordine dei personaggi', text: 'L\'ordine di iniziativa al tavolo. Mostri e PNG aggiunti dal compendio entrano con l\'iniziativa già tirata.' }
};
const frames = {};
function syncTheme(fr) { try { const t = document.documentElement.getAttribute('data-theme'); const r = fr.contentDocument.documentElement; if (t) r.setAttribute('data-theme', t); else r.removeAttribute('data-theme'); } catch (e) {} }
function reloadTool(k) { const fr = frames[k]; if (fr) { try { fr.contentWindow.location.reload(); } catch (e) { fr.src = TOOLS[k].file; } } }
new MutationObserver(() => Object.values(frames).forEach(syncTheme)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
for (const k of Object.keys(TOOLS)) {
  VIEWS[k] = {
    mount(el) {
      const t = TOOLS[k];
      el.innerHTML = `<div class="tool"><div class="bar"><p>${esc(t.text)}</p><button class="btn small" data-reload>Ricarica</button></div><iframe title="${esc(t.title)}" src="${t.file}"></iframe></div>`;
      const fr = $('iframe', el); frames[k] = fr;
      fr.addEventListener('load', () => syncTheme(fr));
      $('[data-reload]', el).addEventListener('click', () => reloadTool(k));
    }, refresh: () => {}
  };
}

/* ================= interruttore della traduzione ================= */
function trButton() { const b = $('#tr-tog'); if (!b) return; b.setAttribute('aria-pressed', window.TRAD && TRAD.on ? 'true' : 'false'); b.textContent = window.TRAD && TRAD.on ? 'Traduzione: attiva' : 'Traduci in italiano'; }
function trRefresh() { Object.values(VIEWS).forEach(v => { try { v.refresh && v.refresh(); } catch (e) {} }); $$('.detail.open, .detail').forEach(d => { if (d.querySelector('h2')) afterRender(d); }); }
document.addEventListener('click', e => {
  if (!e.target.closest('#tr-tog')) return;
  if (!window.TRAD || !TRAD.avail) { openDlg('Traduzione automatica', '<p>La traduzione automatica delle descrizioni funziona nell\'app installata dal sito su GitHub, perché lì il telefono può scaricare il traduttore. Qui su Claude restano tradotte le parti fisse: attacchi, distanze, danni, sensi, lingue, tempi e durate.</p>'); return; }
  if (TRAD.on) { TRAD.disable(); trButton(); trRefresh(); toast('Traduzione automatica spenta'); return; }
  openDlg('Traduzione automatica', `<p>Le descrizioni in inglese vengono tradotte in italiano direttamente sul tuo dispositivo, quando apri una voce. Ogni traduzione viene ricordata e poi funziona anche offline.</p>
    <p>La prima volta serve scaricare il traduttore: circa <b>100 MB</b>, meglio con il Wi-Fi. È una traduzione automatica: buona, ma qualche termine di gioco può uscire strano. Puoi sempre vedere l'originale.</p>
    <div class="btnrow"><button class="btn primary" id="tr-go">Scarica e attiva</button></div><p class="hint" id="tr-prog" aria-live="polite"></p>`);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('#tr-go'); if (!b) return;
  b.disabled = true; const p = $('#tr-prog'); const files = {};
  try {
    await TRAD.enable(m => { if (m.file && m.total) { files[m.file] = [m.loaded, m.total]; const l = Object.values(files).reduce((s, x) => s + x[0], 0), t = Object.values(files).reduce((s, x) => s + x[1], 0); p.textContent = `Download del traduttore: ${(l / 1048576).toFixed(0)} MB di ${(t / 1048576).toFixed(0)} MB`; } });
    dlg.close(); trButton(); trRefresh(); toast('Traduzione automatica attiva');
  } catch (err) { p.textContent = 'Download non riuscito: controlla la connessione e riprova.'; b.disabled = false; }
});
trButton();

/* ================= navigazione ================= */
const main = $('#main');
const sections = {};
const ORDER = ['mostri', 'npc', 'personali', 'incantesimi', 'oggetti', 'classi', 'razze', 'talenti', 'png', 'estrattore', 'nomi', 'dungeon', 'scheda', 'party', 'incontri', 'forgia', 'ordine', 'pacchetto'];
let curView = null;
function route() {
  let h = location.hash.slice(1); if (!ORDER.includes(h)) h = STORE.get('compendio-vista', 'mostri'); if (!ORDER.includes(h)) h = 'mostri';
  if (h === curView) return;
  if (curView && VIEWS[curView].closeDetail) VIEWS[curView].closeDetail();
  curView = h; STORE.set('compendio-vista', h);
  $$('nav.menu a').forEach(a => a.setAttribute('aria-current', a.getAttribute('href') === '#' + h ? 'page' : 'false'));
  const cur = $(`nav.menu a[href="#${h}"]`); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (!sections[h]) { const s = document.createElement('section'); s.id = 'v-' + h; main.appendChild(s); sections[h] = s; VIEWS[h].mount(s); }
  else VIEWS[h].refresh && VIEWS[h].refresh();
  Object.entries(sections).forEach(([k, s]) => { s.hidden = k !== h; });
  const ld = $('#main > .loading'); if (ld) ld.remove();
}
const setTop = () => document.documentElement.style.setProperty('--top', $('header.top').offsetHeight + 'px');
new ResizeObserver(setTop).observe($('header.top'));
window.addEventListener('hashchange', route);
route();
PACKS.load();
}
