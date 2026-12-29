/* Generatore ed editor di dungeon */
'use strict';
var DUNGEON = (function () {
  const KEY = 'compendio-dungeon-v1';
  const JSPDF = 'jspdf.umd.min.js';
  const INK = '#1B2836', EMPTY = '#F4F1EA', EMPTY_GRID = '#DDD5C4';
  const TOOLS = [
    ['stanza', 'Stanza', 'Trascina per disegnare un rettangolo'],
    ['corridoio', 'Corridoio', 'Trascina da un punto all\'altro: il corridoio fa una curva a L'],
    ['pennello', 'Pennello', 'Colora una casella alla volta trascinando'],
    ['gomma', 'Gomma', 'Cancella trascinando'],
    ['gommarett', 'Cancella area', 'Trascina un rettangolo da svuotare'],
    ['ricolora', 'Ricolora', 'Tocca una stanza o un corridoio per dargli il colore scelto'],
    ['contagocce', 'Contagocce', 'Tocca una casella per prenderne il colore'],
    ['sposta', 'Sposta vista', 'Trascina per scorrere la mappa. Con due dita ingrandisci o rimpicciolisci in qualsiasi strumento']
  ];
  let H, root, cv, ctx, wrap;
  let kind = 's', maps, cur, tool = 'stanza', color = '#C9B48A', recent = [], size = 1, zoom = 24, numbers = true, gridOn = true;
  let undo = [], redo = [], drag = null;

  /* ---------- utilità ---------- */
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const uid = () => Math.random().toString(36).slice(2, 9);
  function hsl2hex(h, s, l) {
    s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
    return '#' + f(0) + f(8) + f(4);
  }
  function darker(hex, amt) {
    const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const d = x => Math.max(0, Math.round(x * (1 - amt))).toString(16).padStart(2, '0');
    return '#' + d(r) + d(g) + d(b);
  }
  const cellIdx = (x, y) => y * cur.w + x;
  const get = (x, y) => (x < 0 || y < 0 || x >= cur.w || y >= cur.h) ? '' : cur.cells[cellIdx(x, y)];
  function put(x, y, v) { if (x >= 0 && y >= 0 && x < cur.w && y < cur.h) cur.cells[cellIdx(x, y)] = v; }

  /* ---------- archivio ---------- */
  function blank(w, h, name) { return { id: uid(), name: name || 'Nuovo dungeon', w, h, cells: new Array(w * h).fill('') }; }
  function loadAll() {
    const s = H.STORE.get(KEY, null);
    maps = s && Array.isArray(s.maps) && s.maps.length ? s.maps : [];
    recent = (s && s.recent) || ['#C9B48A', '#A9B8C9', '#B7C9A1', '#D9A6A0', '#8E8E8E', '#E8D9A0'];
    if (!maps.length) { const m = blank(40, 28, 'Il mio primo dungeon'); generateInto(m, defaultsGen()); maps.push(m); }
    cur = maps.find(m => m.id === (s && s.cur)) || maps[0];
  }
  let saveT;
  function saveAll() { clearTimeout(saveT); saveT = setTimeout(() => { if (!H.STORE.set(KEY, { maps, cur: cur.id, recent })) H.toast('Non riesco a salvare in questo browser: esporta la mappa in .json per non perderla.'); }, 250); }
  function snapshot() { undo.push(cur.cells.slice()); if (undo.length > 60) undo.shift(); redo = []; updUndo(); }

  /* ---------- generazione casuale ---------- */
  function defaultsGen() { return { n: 9, minS: 4, maxS: 9, corrW: 1, loops: 2, roomColor: '#C9B48A', corrColor: '#A9A196', randomColors: false, winding: false }; }
  function carveCorr(m, x1, y1, x2, y2, w, col, hFirst, set) {
    const line = (ax, ay, bx, by) => {
      const dx = Math.sign(bx - ax), dy = Math.sign(by - ay); let x = ax, y = ay;
      for (;;) {
        for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) set(x + i, y + j, col);
        if (x === bx && y === by) break; x += dx; y += dy;
      }
    };
    if (hFirst) { line(x1, y1, x2, y1); line(x2, y1, x2, y2); } else { line(x1, y1, x1, y2); line(x1, y2, x2, y2); }
  }
  function generateInto(m, o) {
    m.cells = new Array(m.w * m.h).fill('');
    const rooms = [];
    for (let t = 0; t < 600 && rooms.length < o.n; t++) {
      const rw = rint(o.minS, o.maxS), rh = rint(o.minS, Math.max(o.minS, o.maxS - 1));
      if (rw > m.w - 4 || rh > m.h - 4) continue;
      const x = rint(1, m.w - rw - 2), y = rint(1, m.h - rh - 2);
      if (rooms.some(r => x < r.x + r.w + 2 && x + rw + 2 > r.x && y < r.y + r.h + 2 && y + rh + 2 > r.y)) continue;
      rooms.push({ x, y, w: rw, h: rh, cx: x + Math.floor(rw / 2), cy: y + Math.floor(rh / 2) });
    }
    const setC = (x, y, col) => { if (x >= 0 && y >= 0 && x < m.w && y < m.h && !m.cells[y * m.w + x]) m.cells[y * m.w + x] = 'c' + col; };
    // stanze
    rooms.forEach(r => {
      const col = o.randomColors ? hsl2hex(rint(0, 359), rint(35, 60), rint(72, 84)) : o.roomColor;
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) m.cells[y * m.w + x] = 's' + col;
    });
    // collegamenti: albero minimo più qualche anello
    if (rooms.length > 1) {
      const inT = [0], edges = [];
      const d = (a, b) => Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy);
      while (inT.length < rooms.length) {
        let best = null;
        for (const i of inT) rooms.forEach((r, j) => { if (!inT.includes(j)) { const dd = d(rooms[i], r); if (!best || dd < best[2]) best = [i, j, dd]; } });
        inT.push(best[1]); edges.push(best);
      }
      for (let k = 0; k < o.loops; k++) { const a = rint(0, rooms.length - 1), b = rint(0, rooms.length - 1); if (a !== b) edges.push([a, b]); }
      for (const [a, b] of edges) {
        const A = rooms[a], B = rooms[b];
        if (o.winding) {
          const mx = rint(Math.min(A.cx, B.cx), Math.max(A.cx, B.cx)), my = rint(Math.min(A.cy, B.cy), Math.max(A.cy, B.cy));
          carveCorr(m, A.cx, A.cy, mx, my, o.corrW, o.corrColor, Math.random() < .5, setC);
          carveCorr(m, mx, my, B.cx, B.cy, o.corrW, o.corrColor, Math.random() < .5, setC);
        } else carveCorr(m, A.cx, A.cy, B.cx, B.cy, o.corrW, o.corrColor, Math.random() < .5, setC);
      }
    }
    return rooms.length;
  }

  /* ---------- numerazione stanze ---------- */
  function roomLabels(m) {
    const seen = new Uint8Array(m.w * m.h), out = [];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const i = y * m.w + x; if (seen[i] || !m.cells[i] || m.cells[i][0] !== 's') continue;
      const v0 = m.cells[i], same = v => v && (m.iw ? v === v0 : v[0] === 's');
      const cells = [], st = [[x, y]]; seen[i] = 1;
      while (st.length) {
        const [cx, cy] = st.pop(); cells.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy, j = ny * m.w + nx;
          if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[j] || !same(m.cells[j])) continue;
          seen[j] = 1; st.push([nx, ny]);
        }
      }
      if (cells.length < 4) continue;
      const ax = cells.reduce((s, c) => s + c[0], 0) / cells.length, ay = cells.reduce((s, c) => s + c[1], 0) / cells.length;
      let best = cells[0], bd = Infinity; for (const c of cells) { const dd = (c[0] - ax) ** 2 + (c[1] - ay) ** 2; if (dd < bd) { bd = dd; best = c; } }
      out.push({ x: best[0], y: best[1], top: Math.min(...cells.map(c => c[1] * 1000 + c[0])) });
    }
    out.sort((a, b) => a.top - b.top); out.forEach((r, i) => { r.n = i + 1; });
    return out;
  }

  /* ---------- disegno (schermo ed esportazione) ---------- */
  function paint(c, m, px, opt) {
    const W = m.w * px, Hh = m.h * px;
    c.fillStyle = opt.print ? '#FFFFFF' : EMPTY; c.fillRect(0, 0, W, Hh);
    if (opt.grid && !opt.print) {
      c.fillStyle = EMPTY_GRID;
      for (let y = 0; y <= m.h; y++) for (let x = 0; x <= m.w; x++) c.fillRect(x * px - 1, y * px - 1, 2, 2);
    }
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      const v = m.cells[y * m.w + x]; if (!v) continue;
      c.fillStyle = v.slice(1); c.fillRect(x * px, y * px, px, px);
    }
    if (opt.grid) {
      c.lineWidth = Math.max(1, px / 24); c.strokeStyle = 'rgba(27,40,54,.16)'; c.beginPath();
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        if (!m.cells[y * m.w + x]) continue;
        if (x + 1 < m.w && m.cells[y * m.w + x + 1]) { c.moveTo((x + 1) * px, y * px); c.lineTo((x + 1) * px, (y + 1) * px); }
        if (y + 1 < m.h && m.cells[(y + 1) * m.w + x]) { c.moveTo(x * px, (y + 1) * px); c.lineTo((x + 1) * px, (y + 1) * px); }
      }
      c.stroke();
    }
    if (m.iw) {
      c.lineWidth = Math.max(1, px / 12); c.strokeStyle = INK; c.lineCap = 'butt'; c.beginPath();
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
        const v = m.cells[y * m.w + x]; if (!v) continue;
        const r = x + 1 < m.w ? m.cells[y * m.w + x + 1] : '', d = y + 1 < m.h ? m.cells[(y + 1) * m.w + x] : '';
        if (r && r !== v) { c.moveTo((x + 1) * px, y * px); c.lineTo((x + 1) * px, (y + 1) * px); }
        if (d && d !== v) { c.moveTo(x * px, (y + 1) * px); c.lineTo((x + 1) * px, (y + 1) * px); }
      }
      c.stroke();
    }
    // muri: ogni lato tra pavimento e vuoto
    c.lineWidth = Math.max(2, px / 7); c.strokeStyle = INK; c.lineCap = 'square'; c.beginPath();
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
      if (!m.cells[y * m.w + x]) continue;
      const e = (xx, yy) => xx < 0 || yy < 0 || xx >= m.w || yy >= m.h || !m.cells[yy * m.w + xx];
      if (e(x, y - 1)) { c.moveTo(x * px, y * px); c.lineTo((x + 1) * px, y * px); }
      if (e(x, y + 1)) { c.moveTo(x * px, (y + 1) * px); c.lineTo((x + 1) * px, (y + 1) * px); }
      if (e(x - 1, y)) { c.moveTo(x * px, y * px); c.lineTo(x * px, (y + 1) * px); }
      if (e(x + 1, y)) { c.moveTo((x + 1) * px, y * px); c.lineTo((x + 1) * px, (y + 1) * px); }
    }
    c.stroke();
    if (opt.numbers) {
      for (const r of roomLabels(m)) {
        const cx = (r.x + .5) * px, cy = (r.y + .5) * px, rad = px * .42;
        c.fillStyle = '#FFFFFF'; c.strokeStyle = INK; c.lineWidth = Math.max(1.5, px / 16);
        c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = INK; c.font = `700 ${Math.round(px * (r.n > 9 ? .42 : .5))}px "Alegreya Sans", system-ui, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(r.n), cx, cy + px * .02);
      }
    }
  }
  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const W = cur.w * zoom, Hh = cur.h * zoom;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hh * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); cv.style.width = W + 'px'; cv.style.height = Hh + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(ctx, cur, zoom, { grid: gridOn, numbers });
    // anteprima del gesto in corso
    if (drag && drag.preview) {
      ctx.fillStyle = drag.erase ? 'rgba(168,35,27,.35)' : color + 'B0';
      ctx.strokeStyle = drag.erase ? '#A8231B' : INK; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      for (const [x, y] of drag.preview) ctx.fillRect(x * zoom, y * zoom, zoom, zoom);
      if (drag.rect) { const r = drag.rect; ctx.strokeRect(r.x * zoom + 1, r.y * zoom + 1, r.w * zoom - 2, r.h * zoom - 2); }
      ctx.setLineDash([]);
    }
  }

  /* ---------- gesti ---------- */
  function cellAt(e) {
    const r = cv.getBoundingClientRect();
    return [clamp(Math.floor((e.clientX - r.left) / zoom), 0, cur.w - 1), clamp(Math.floor((e.clientY - r.top) / zoom), 0, cur.h - 1)];
  }
  const rectOf = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]) + 1, h: Math.abs(a[1] - b[1]) + 1 });
  function rectCells(r) { const o = []; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) o.push([x, y]); return o; }
  function corrCells(a, b, w) {
    const o = [], set = (x, y) => { if (x < cur.w && y < cur.h) o.push([x, y]); };
    const hFirst = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    carveCorr(cur, a[0], a[1], b[0], b[1], w, '', hFirst, set);
    return o;
  }
  function brush(x, y, v) { for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) put(x + i, y + j, v); }
  function flood(x, y, v) {
    const target = get(x, y); if (!target) return false;
    const kind = target[0], st = [[x, y]], seen = new Set();
    while (st.length) {
      const [cx, cy] = st.pop(); const k = cy * cur.w + cx; if (seen.has(k)) continue; seen.add(k);
      if (get(cx, cy) !== target) continue; put(cx, cy, kind + v);
      st.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
    }
    return true;
  }
  function onDown(e) {
    if (tool === 'sposta') return;
    e.preventDefault(); cv.setPointerCapture(e.pointerId);
    const p = cellAt(e);
    if (tool === 'contagocce') { const v = get(p[0], p[1]); if (v) setColor(v.slice(1)); else H.toast('Casella vuota: nessun colore da prendere.'); return; }
    if (tool === 'ricolora') { const v = get(p[0], p[1]); if (!v) { H.toast('Tocca una stanza o un corridoio.'); return; } if (v.slice(1).toLowerCase() === color.toLowerCase()) return; snapshot(); flood(p[0], p[1], color); useColor(); commit(); return; }
    drag = { start: p, last: p };
    if (tool === 'pennello' || tool === 'gomma') { snapshot(); drag.snap = true; brush(p[0], p[1], tool === 'gomma' ? '' : kind + color); draw(); }
    else onMove(e);
  }
  function onMove(e) {
    if (!drag) return;
    const p = cellAt(e);
    if (tool === 'pennello' || tool === 'gomma') {
      // riempi i salti quando il dito si muove veloce
      const [x0, y0] = drag.last, n = Math.max(Math.abs(p[0] - x0), Math.abs(p[1] - y0));
      for (let i = 1; i <= n; i++) brush(Math.round(x0 + (p[0] - x0) * i / n), Math.round(y0 + (p[1] - y0) * i / n), tool === 'gomma' ? '' : kind + color);
      drag.last = p; draw(); return;
    }
    if (tool === 'stanza' || tool === 'gommarett') { drag.rect = rectOf(drag.start, p); drag.preview = rectCells(drag.rect); drag.erase = tool === 'gommarett'; }
    if (tool === 'corridoio') { drag.rect = null; drag.preview = corrCells(drag.start, p, size); }
    drag.last = p; draw();
  }
  function onUp() {
    if (!drag) return;
    if (tool === 'pennello' || tool === 'gomma') { if (tool === 'pennello') useColor(); drag = null; commit(); return; }
    if (drag.preview && drag.preview.length) {
      snapshot();
      if (tool === 'stanza') drag.preview.forEach(([x, y]) => put(x, y, kind + color));
      if (tool === 'gommarett') drag.preview.forEach(([x, y]) => put(x, y, ''));
      if (tool === 'corridoio') drag.preview.forEach(([x, y]) => { const v = get(x, y); if (!v || v[0] === 'c') put(x, y, 'c' + color); });
      if (tool !== 'gommarett') useColor();
    }
    drag = null; commit();
  }
  function commit() { draw(); saveAll(); pagesHint(); }
  // zoom mantenendo fermo il punto indicato (dita, puntatore o centro della vista)
  function zoomAt(z, cx, cy) {
    const nz = clamp(Math.round(z), 4, 60); if (!wrap) { zoom = nz; return; }
    const r = wrap.getBoundingClientRect(); const ox = cx - r.left, oy = cy - r.top;
    const gx = (wrap.scrollLeft + ox) / zoom, gy = (wrap.scrollTop + oy) / zoom;
    zoom = nz; draw();
    wrap.scrollLeft = gx * zoom - ox; wrap.scrollTop = gy * zoom - oy;
    const sl = root.querySelector('#dg-zoom'); if (sl) sl.value = zoom;
    const p = root.querySelector('#dg-zpct'); if (p) p.textContent = Math.round(zoom / 24 * 100) + '%';
  }

  /* ---------- colori ---------- */
  function setColor(c) { color = c; const i = root.querySelector('#dg-color'); if (i) i.value = c; renderRecent(); }
  function useColor() { recent = [color].concat(recent.filter(c => c.toLowerCase() !== color.toLowerCase())).slice(0, 12); renderRecent(); }
  function renderRecent() {
    const box = root.querySelector('#dg-recent'); if (!box) return;
    box.innerHTML = recent.map(c => `<button class="sw${c.toLowerCase() === color.toLowerCase() ? ' on' : ''}" data-sw="${c}" aria-label="Colore ${c}" title="${c}"><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" fill="${c}"/></svg></button>`).join('');
  }

  /* ---------- interfaccia ---------- */
  function updUndo() { const u = root.querySelector('[data-a=undo]'), r = root.querySelector('[data-a=redo]'); if (u) u.disabled = !undo.length; if (r) r.disabled = !redo.length; }
  function mapList() {
    const sel = root.querySelector('#dg-maps');
    sel.innerHTML = maps.map(m => `<option value="${m.id}" ${m.id === cur.id ? 'selected' : ''}>${H.esc(m.name)} (${m.w}×${m.h})</option>`).join('');
    root.querySelector('#dg-name').value = cur.name;
    const iwd = root.querySelector('#dg-w'), ihd = root.querySelector('#dg-h'); if (iwd && ihd) { iwd.value = cur.w; ihd.value = cur.h; if (typeof dimHint === 'function') dimHint(); }
    const sc = root.querySelector('#dg-sc'); if (sc) sc.value = String(cur.sc || 1.5);
    const iw = root.querySelector('#dg-iw'); if (iw) iw.checked = !!cur.iw;
    const nt = root.querySelector('#dg-notes'); if (nt) nt.value = cur.notes || '';
  }
  // dopo aver creato o aperto una mappa: la mostra intera e la porta in vista
  function showWhole() { requestAnimationFrame(() => { const f = root.querySelector('[data-z="fit"]'), c = root.querySelector('.dg-wrap, #dg-wrap'); if (f) f.click(); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); }); }
  function switchTo(m) { cur = m; undo = []; redo = []; updUndo(); mapList(); draw(); saveAll(); pagesHint(); }

  function mount(el, helpers) {
    H = helpers; root = el; loadAll();
    const g = defaultsGen();
    el.innerHTML = `<div class="view-head"><h2>Generatore di dungeon</h2><p>Disegna stanze e corridoi su una griglia, oppure parti da una base casuale e modificala come vuoi. Esporta in PDF A4 da stampare o in PNG.</p></div>
    <div class="dg">
      <div class="dg-side">
        <section class="panel"><h3>Mappa</h3>
          <label class="f">Dungeon salvati<select id="dg-maps"></select></label>
          <label class="f">Nome<input type="text" id="dg-name" maxlength="80"></label>
          <div class="btnrow"><button class="btn small" data-a="new">Nuova vuota</button><button class="btn small" data-a="dup">Duplica</button><button class="btn small" data-a="del">Elimina</button></div>
          <details class="more"><summary><span>Mappa scritta da Claude</span></summary>
            <p class="hint">Chiedi a Claude una mappa «nel formato del compendio», incolla qui il testo che ti dà e premi «Crea mappa». Diventa una nuova mappa che puoi modificare come le altre.</p>
            <label class="f">Testo della mappa<textarea id="dg-txt" rows="6" spellcheck="false" placeholder="MAPPA: Cripta del lich&#10;LEGENDA:&#10;# = stanza #8C5A3C&#10;. = corridoio #E8E0D0&#10;GRIGLIA:&#10;###...###"></textarea></label>
            <div class="btnrow"><button class="btn small primary" data-a="txt">Crea mappa</button><button class="btn small" data-a="rules">Copia le regole del formato</button></div>
          </details>
          <label class="f">Legenda e note<textarea id="dg-notes" rows="5" placeholder="1. Locanda del Cinghiale…  Si stampa nell'ultima pagina del PDF."></textarea></label>
          <details class="more" open><summary><span>Dimensioni della mappa</span></summary>
            <div class="two"><label class="f">Formato in fogli A4<select id="dg-fmt"><option value="">Personalizzato</option><option value="1">1 foglio</option><option value="2">2 × 2 fogli</option><option value="3">3 × 3 fogli</option><option value="4">4 × 4 fogli</option></select></label>
            <label class="f">Fogli<select id="dg-ori"><option value="land">Orizzontali</option><option value="port">Verticali</option></select></label></div>
            <div class="two"><label class="f">Larghezza<input type="number" id="dg-w" min="10" max="200" value="${cur.w}"></label><label class="f">Altezza<input type="number" id="dg-h" min="10" max="200" value="${cur.h}"></label></div>
            <div class="two"><label class="f">Scala: 1 casella =<select id="dg-sc"><option value="1.5">1,5 m</option><option value="3">3 m</option><option value="5">5 m</option><option value="10">10 m</option></select></label>
            <label class="chk"><input type="checkbox" id="dg-iw"> Muri tra aree diverse</label></div>
            <p class="hint" id="dg-dimhint" aria-live="polite"></p>
            <button class="btn small" data-a="resize">Ridimensiona la mappa aperta</button>
            <p class="hint">Valgono per «Nuova vuota», per la base casuale e per «Ridimensiona», fino a 200 × 200 caselle. Una casella equivale a 1,5 m. Il conto dei fogli usa la «Casella in stampa» scelta in Esporta.</p></details>
        </section>
        <section class="panel"><h3>Base casuale</h3>
          <div class="two"><label class="f">Stanze<input type="number" id="dg-n" min="1" max="40" value="${g.n}"></label>
          <label class="f">Anelli extra<input type="number" id="dg-loops" min="0" max="10" value="${g.loops}"></label></div>
          <div class="two"><label class="f">Lato minimo<input type="number" id="dg-min" min="2" max="20" value="${g.minS}"></label>
          <label class="f">Lato massimo<input type="number" id="dg-max" min="2" max="30" value="${g.maxS}"></label></div>
          <div class="two"><label class="f">Larghezza corridoi<select id="dg-cw"><option value="1">1 casella</option><option value="2">2 caselle</option><option value="3">3 caselle</option></select></label>
          <label class="f">Colore corridoi<input type="color" id="dg-cc" value="${g.corrColor}"></label></div>
          <label class="f">Colore stanze<input type="color" id="dg-rc" value="${g.roomColor}"></label>
          <label class="chk"><input type="checkbox" id="dg-rand"> Un colore casuale per ogni stanza</label>
          <label class="chk"><input type="checkbox" id="dg-wind"> Corridoi tortuosi</label>
          <button class="btn primary" data-a="gen">Genera base casuale</button>
          <p class="hint">Sostituisce la mappa aperta. Puoi sempre tornare indietro con «Annulla».</p>
        </section>
        <section class="panel"><h3>Esporta</h3>
          <label class="f">Casella in stampa<select id="dg-cell"><option value="fit">Adatta al foglio (minimo 0,5 cm)</option><option value="25">2,5 cm (miniature)</option><option value="20">2 cm</option><option value="15">1,5 cm</option><option value="10">1 cm</option><option value="7.5">0,75 cm</option><option value="5">0,5 cm</option></select></label>
          <p class="hint" id="dg-pages" aria-live="polite"></p>
          <label class="chk"><input type="checkbox" id="dg-eg" checked> Griglia sul pavimento</label>
          <label class="chk"><input type="checkbox" id="dg-en" checked> Numeri delle stanze</label>
          <div class="btnrow"><button class="btn primary" data-a="pdf">PDF da stampare</button><button class="btn" data-a="png">Immagine PNG</button></div>
          <div class="btnrow"><button class="btn small" data-a="json">Salva file .json</button><label class="btn small" for="dg-file">Apri file .json</label><input type="file" id="dg-file" accept=".json,application/json" hidden></div>
          <p class="hint" id="dg-dlnote">Il file .json conserva la mappa per riaprirla e modificarla.</p>
        </section>
      </div>
      <div class="dg-main panel">
        <div class="dg-tools" role="toolbar" aria-label="Strumenti">${TOOLS.map(([k, l, t]) => `<button class="tool-b" data-t="${k}" aria-pressed="${k === tool}" title="${t}">${l}</button>`).join('')}</div>
        <div class="dg-bar">
          <label class="f dg-col">Colore<input type="color" id="dg-color" value="${color}"></label>
          <div class="dg-recent" id="dg-recent" aria-label="Colori usati di recente"></div>
          <label class="f">Tipo di area<select id="dg-kind"><option value="s">Stanza numerata</option><option value="e">Area senza numero</option></select></label>
          <label class="f">Spessore<select id="dg-size"><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></label>
          <div class="zoomb" role="group" aria-label="Zoom"><button class="mini" data-z="-" aria-label="Rimpicciolisci">−</button><input type="range" id="dg-zoom" min="4" max="60" value="${zoom}" aria-label="Zoom"><button class="mini" data-z="+" aria-label="Ingrandisci">+</button><span id="dg-zpct" class="hint"></span><button class="btn small" data-z="fit">Adatta</button></div>
          <label class="chk"><input type="checkbox" id="dg-grid" checked> Griglia</label>
          <label class="chk"><input type="checkbox" id="dg-num" checked> Numeri</label>
          <span class="btnrow"><button class="btn small" data-a="undo">Annulla</button><button class="btn small" data-a="redo">Ripeti</button><button class="btn small" data-a="clear">Svuota</button><button class="btn small" data-a="nonum">Togli tutti i numeri</button></span>
        </div>
        <p class="hint" id="dg-tip"></p>
        <div class="dg-wrap" id="dg-wrap"><canvas id="dg-cv" aria-label="Mappa del dungeon"></canvas></div>
      </div>
    </div>`;
    cv = el.querySelector('#dg-cv'); ctx = cv.getContext('2d'); wrap = el.querySelector('#dg-wrap');
    const tip = () => { el.querySelector('#dg-tip').textContent = TOOLS.find(t => t[0] === tool)[2] + '.'; wrap.classList.toggle('pan', tool === 'sposta'); };
    tip(); mapList(); renderRecent(); updUndo(); draw(); pagesHint(); dimHint(); zoomAt(zoom, 0, 0);

    // due dita: zoom; un dito: disegno
    const pts = new Map(); let pinch = null, ignore = false;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    const mid = () => { const [a, b] = [...pts.values()]; return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
    cv.addEventListener('pointerdown', e => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && tool !== 'sposta') {
        e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) {}
        if (drag && drag.snap) { cur.cells = undo.pop(); updUndo(); }
        drag = null; draw(); pinch = { d0: dist(), z0: zoom }; ignore = true; return;
      }
      if (pts.size > 2 || ignore) return;
      onDown(e);
    });
    cv.addEventListener('pointermove', e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size >= 2) { const [mx, my] = mid(); zoomAt(pinch.z0 * dist() / pinch.d0, mx, my); return; }
      if (!ignore) onMove(e);
    });
    const end = e => { pts.delete(e.pointerId); if (pinch && pts.size < 2) pinch = null; if (!pts.size) { if (!ignore) onUp(); ignore = false; } };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', e => { pts.delete(e.pointerId); pinch = null; if (!pts.size) ignore = false; drag = null; draw(); });
    wrap.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); zoomAt(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY); }, { passive: false });

    el.addEventListener('input', e => {
      const t = e.target;
      if (t.id === 'dg-color') { color = t.value; renderRecent(); }
      else if (t.id === 'dg-zoom') { const r = wrap.getBoundingClientRect(); zoomAt(+t.value, r.left + wrap.clientWidth / 2, r.top + wrap.clientHeight / 2); }
      else if (t.id === 'dg-w' || t.id === 'dg-h') { root.querySelector('#dg-fmt').value = ''; dimHint(); }
      else if (t.id === 'dg-notes') { cur.notes = t.value.slice(0, 20000); saveAll(); }
      else if (t.id === 'dg-name') { cur.name = t.value.trim() || 'Senza nome'; const o = el.querySelector(`#dg-maps option[value="${cur.id}"]`); if (o) o.textContent = `${cur.name} (${cur.w}×${cur.h})`; saveAll(); }
    });
    el.addEventListener('change', e => {
      const t = e.target;
      if (t.id === 'dg-color') useColor();
      else if (t.id === 'dg-size') size = +t.value;
      else if (t.id === 'dg-kind') kind = t.value === 'e' ? 'e' : 's';
      else if (t.id === 'dg-sc') { cur.sc = +t.value; saveAll(); dimHint(); pagesHint(); }
      else if (t.id === 'dg-iw') { cur.iw = t.checked; commit(); }
      else if (t.id === 'dg-grid') { gridOn = t.checked; draw(); }
      else if (t.id === 'dg-num') { numbers = t.checked; draw(); }
      else if (t.id === 'dg-maps') switchTo(maps.find(m => m.id === t.value));
      else if (t.id === 'dg-cell') { pagesHint(); if (root.querySelector('#dg-fmt').value) applyFormat(); else dimHint(); }
      else if (t.id === 'dg-fmt' || t.id === 'dg-ori') applyFormat();
      else if (t.id === 'dg-file') importJson(t.files[0]).finally(() => { t.value = ''; });
    });
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t) { tool = b.dataset.t; el.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-pressed', x.dataset.t === tool)); tip(); return; }
      if (b.dataset.sw) { setColor(b.dataset.sw); return; }
      if (b.dataset.z) {
        const r = wrap.getBoundingClientRect(), cx = r.left + wrap.clientWidth / 2, cy = r.top + wrap.clientHeight / 2;
        if (b.dataset.z === 'fit') { zoomAt(Math.floor(Math.min((wrap.clientWidth - 4) / cur.w, (wrap.clientHeight - 4) / cur.h)), cx, cy); wrap.scrollLeft = 0; wrap.scrollTop = 0; }
        else zoomAt(zoom * (b.dataset.z === '+' ? 1.25 : 0.8), cx, cy);
        return;
      }
      const a = b.dataset.a; if (!a) return;
      const dims = () => [clamp(+el.querySelector('#dg-w').value || 40, 10, 200), clamp(+el.querySelector('#dg-h').value || 28, 10, 200)];
      if (a === 'undo' && undo.length) { redo.push(cur.cells); cur.cells = undo.pop(); updUndo(); commit(); }
      else if (a === 'redo' && redo.length) { undo.push(cur.cells); cur.cells = redo.pop(); updUndo(); commit(); }
      else if (a === 'nonum') {
        if (!cur.cells.some(v => v && v[0] === 's')) { H.toast('Questa mappa non ha stanze numerate.'); return; }
        snapshot(); cur.cells = cur.cells.map(v => v && v[0] === 's' ? 'e' + v.slice(1) : v);
        cur.notes = (cur.notes || '').replace(/\n*LUOGHI NUMERATI\n(?:\d+\..*(?:\n|$))*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
        const ta = root.querySelector('#dg-notes'); if (ta) ta.value = cur.notes;
        commit(); H.toast('Numeri tolti: le aree restano con i loro colori. Annulla per tornare indietro.');
      }
      else if (a === 'txt') {
        const ta = root.querySelector('#dg-txt'), r = parseText(ta.value);
        if (r.error) { H.toast(r.error); return; }
        maps.unshift(r.map); switchTo(r.map); ta.value = ''; showWhole();
        H.toast(`«${r.map.name}» creata (${r.map.w}×${r.map.h})` + (r.warn ? ': ' + r.warn : '.'));
      }
      else if (a === 'rules') {
        const ta = root.querySelector('#dg-txt');
        const done = () => H.toast('Regole copiate: incollale nella chat con Claude insieme alla tua richiesta.');
        const fallback = () => { if (!ta.value.trim()) { ta.value = RULES; ta.focus(); ta.select(); H.toast('Non posso copiare da qui: ho messo le regole nel riquadro, selezionale e copiale.'); } else H.toast('Non posso copiare da qui: svuota il riquadro e riprova.'); };
        try { navigator.clipboard.writeText(RULES).then(done, fallback); } catch (e) { fallback(); }
      }
      else if (a === 'resize') {
        const [w, h] = dims(); if (w === cur.w && h === cur.h) { H.toast('La mappa ha già queste dimensioni.'); return; }
        const cells = new Array(w * h).fill(''); let lost = 0;
        for (let y = 0; y < cur.h; y++) for (let x = 0; x < cur.w; x++) { const v = cur.cells[y * cur.w + x]; if (!v) continue; if (x < w && y < h) cells[y * w + x] = v; else lost++; }
        cur.w = w; cur.h = h; cur.cells = cells; undo = []; redo = []; updUndo(); mapList(); commit();
        H.toast(lost ? `Mappa ridimensionata: ${lost} caselle disegnate sono rimaste fuori.` : 'Mappa ridimensionata.');
      }
      else if (a === 'clear') { snapshot(); cur.cells = new Array(cur.w * cur.h).fill(''); commit(); H.toast('Mappa svuotata. «Annulla» la riporta indietro.'); }
      else if (a === 'new') { const [w, h] = dims(); const m = blank(w, h, 'Dungeon ' + (maps.length + 1)); maps.unshift(m); switchTo(m); }
      else if (a === 'dup') { const m = JSON.parse(JSON.stringify(cur)); m.id = uid(); m.name = cur.name + ' (copia)'; maps.unshift(m); switchTo(m); }
      else if (a === 'del') {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Conferma eliminazione'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Elimina'; }, 3000); return; }
        maps = maps.filter(m => m.id !== cur.id); if (!maps.length) maps.push(blank(40, 28, 'Nuovo dungeon')); b.dataset.sure = ''; b.textContent = 'Elimina'; switchTo(maps[0]);
      }
      else if (a === 'gen') {
        const [w, h] = dims(); const v = id => +el.querySelector(id).value;
        const o = { n: clamp(v('#dg-n'), 1, 40), loops: clamp(v('#dg-loops'), 0, 10), minS: clamp(v('#dg-min'), 2, 20), maxS: clamp(v('#dg-max'), 2, 30), corrW: v('#dg-cw'), corrColor: el.querySelector('#dg-cc').value, roomColor: el.querySelector('#dg-rc').value, randomColors: el.querySelector('#dg-rand').checked, winding: el.querySelector('#dg-wind').checked };
        if (o.maxS < o.minS) o.maxS = o.minS;
        snapshot();
        if (w !== cur.w || h !== cur.h) { undo.pop(); undo = []; redo = []; cur.w = w; cur.h = h; mapList(); }
        const made = generateInto(cur, o); updUndo(); commit();
        H.toast(made < o.n ? `Entrano solo ${made} stanze su ${o.n}: allarga la mappa o riduci le stanze.` : `Base con ${made} stanze pronta: ora puoi modificarla.`);
      }
      else if (a === 'pdf') exportPdf(b);
      else if (a === 'png') exportPng();
      else if (a === 'json') save(fileBase() + '.json', JSON.stringify({ tipo: 'dungeon-compendio', versione: 2, name: cur.name, w: cur.w, h: cur.h, sc: cur.sc || 1.5, iw: !!cur.iw, notes: cur.notes || '', cells: cur.cells }));
    });
    // le scorciatoie da tastiera valgono solo in questa vista
    document.addEventListener('keydown', e => {
      if (el.hidden || /input|select|textarea/i.test((e.target.tagName || ''))) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); el.querySelector(e.shiftKey ? '[data-a=redo]' : '[data-a=undo]').click(); }
    });
    // il salvataggio dei file può non essere disponibile
    H.downloads().then(d => { if (!d) el.querySelector('#dg-dlnote').textContent = 'Qui il salvataggio dei file non è disponibile: PDF e PNG si aprono come immagine da tenere premuta e salvare.'; });
  }

  /* ---------- esportazione ---------- */
  const fileBase = () => (cur.name || 'dungeon').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 80) || 'dungeon';
  const exportOpts = () => ({ grid: root.querySelector('#dg-eg').checked, numbers: root.querySelector('#dg-en').checked, print: true });
  function renderCanvas(px) {
    const c = document.createElement('canvas'); c.width = cur.w * px; c.height = cur.h * px;
    paint(c.getContext('2d'), cur, px, exportOpts()); return c;
  }
  async function save(name, data) {
    const d = await H.downloads();
    if (!d) return false;
    try { await d.save({ filename: name, data }); H.toast('File pronto'); return true; }
    catch (err) {
      const code = err && err.code;
      if (code === 'declined') H.toast('Salvataggio annullato.');
      else if (code === 'rate_limited') H.toast('Un salvataggio è già in attesa: riprova tra poco.');
      else if (code === 'host_unavailable') H.toast('Questa app non può salvare file: apri il compendio da un browser.');
      else H.toast('Non riesco a salvare il file qui.');
      return true;
    }
  }
  function showImage(c, what) {
    c.toBlob(b => {
      const url = URL.createObjectURL(b);
      H.openDlg(what, `<p class="hint">Tieni premuto sull'immagine (o tasto destro) per salvarla, poi stampala.</p><img class="dg-img" src="${url}" alt="Mappa ${H.esc(cur.name)}">`);
    }, 'image/png');
  }
  function exportPng() {
    const px = Math.max(8, Math.min(48, Math.floor(8000 / Math.max(cur.w, cur.h))));
    const c = renderCanvas(px);
    c.toBlob(async b => { if (!(await save(fileBase() + '.png', b))) showImage(c, 'Immagine della mappa'); }, 'image/png');
  }
  function loadScript(src) {
    return new Promise((res, rej) => { if (window.jspdf) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  // impaginazione su fogli A4: casella mai sotto i 5 mm
  const MIN_MM = 5, MARG = 10, TOP = 18, BOT = 10;
  const cellChoice = () => { const sel = root && root.querySelector('#dg-cell'); return sel ? sel.value : 'fit'; };
  const PAGE = land => { const PW = land ? 297 : 210, PH = land ? 210 : 297; return { PW, PH, aw: PW - MARG * 2, ah: PH - TOP - BOT }; };
  const cmTxt = mm => String(Number((mm / 10).toFixed(2))).replace('.', ',');
  function layout(W, Hh) {
    W = W || cur.w; Hh = Hh || cur.h; const choice = cellChoice();
    const opts = [true, false].map(land => {
      const PW = land ? 297 : 210, PH = land ? 210 : 297, aw = PW - MARG * 2, ah = PH - TOP - BOT;
      let cell = choice === 'fit' ? Math.min(aw / W, ah / Hh, 25) : +choice;
      cell = Math.max(MIN_MM, cell);
      const cpp = Math.max(1, Math.floor(aw / cell + 1e-6)), rpp = Math.max(1, Math.floor(ah / cell + 1e-6));
      const nx = Math.ceil(W / cpp), ny = Math.ceil(Hh / rpp);
      return { land, PW, PH, aw, ah, cell, cpp, rpp, nx, ny, pages: nx * ny };
    });
    opts.sort((a, b) => a.pages - b.pages || (b.cell - a.cell) || ((W >= Hh) === a.land ? -1 : 1));
    return opts[0];
  }
  function pagesHint() {
    const p = root && root.querySelector('#dg-pages'); if (!p) return;
    const L = layout(); const cm = String(Number((L.cell / 10).toFixed(2))).replace('.', ',');
    p.textContent = L.pages === 1 ? `Un foglio A4 ${L.land ? 'orizzontale' : 'verticale'}, casella di ${cm} cm.`
      : `${L.pages} fogli A4 ${L.land ? 'orizzontali' : 'verticali'} da affiancare (${L.nx} × ${L.ny}), casella di ${cm} cm, più una pagina d'insieme.`;
  }
  function dimHint() {
    const p = root && root.querySelector('#dg-dimhint'); if (!p) return;
    const W = clamp(+root.querySelector('#dg-w').value || 0, 10, 200), Hh = clamp(+root.querySelector('#dg-h').value || 0, 10, 200);
    const L = layout(W, Hh);
    const sc = cur.sc || 1.5; p.textContent = `${W} × ${Hh} caselle (${String(W * sc).replace('.', ',')} × ${String(Hh * sc).replace('.', ',')} m): con casella da ${cmTxt(L.cell)} cm ${L.pages === 1 ? 'sta in 1 foglio A4' : `servono ${L.pages} fogli A4 ${L.land ? 'orizzontali' : 'verticali'} (${L.nx} × ${L.ny})`}.`;
  }
  function applyFormat() {
    const n = +root.querySelector('#dg-fmt').value; if (!n) return;
    let choice = cellChoice();
    if (choice === 'fit') { choice = '5'; root.querySelector('#dg-cell').value = '5'; pagesHint(); H.toast('Per i formati in fogli serve una casella fissa: ho scelto 0,5 cm in «Casella in stampa».'); }
    const land = root.querySelector('#dg-ori').value === 'land'; const P = PAGE(land); const cell = +choice;
    const cpp = Math.floor(P.aw / cell + 1e-6), rpp = Math.floor(P.ah / cell + 1e-6);
    let W = n * cpp, Hh = n * rpp;
    if (W > 200 || Hh > 200) { W = Math.min(W, 200); Hh = Math.min(Hh, 200); H.toast('Il formato supera 200 caselle: ho usato il massimo possibile.'); }
    root.querySelector('#dg-w').value = W; root.querySelector('#dg-h').value = Hh; dimHint();
  }
  function tileCanvas(x0, y0, cols, rows, px) {
    const c = document.createElement('canvas'); c.width = cols * px; c.height = rows * px;
    const g = c.getContext('2d'); g.translate(-x0 * px, -y0 * px); paint(g, cur, px, exportOpts()); return c;
  }
  async function exportPdf(btn) {
    btn.disabled = true; const old = btn.textContent; btn.textContent = 'Preparo il PDF…';
    try {
      await loadScript(JSPDF);
      const L = layout(); const cm = String(Number((L.cell / 10).toFixed(2))).replace('.', ',');
      const ovLand = L.pages === 1 ? L.land : cur.w >= cur.h;
      const pdf = new window.jspdf.jsPDF({ orientation: ovLand ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });
      let PWc = ovLand ? 297 : 210;
      const head = (t, sub) => { pdf.setFont('times', 'bold'); pdf.setFontSize(15); pdf.setTextColor(20); pdf.text(t, MARG, 12); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8.5); pdf.setTextColor(90); pdf.text(sub, PWc - MARG, 12, { align: 'right' }); };
      const scale = `${cur.w} × ${cur.h} caselle · 1 casella = ${String(cur.sc || 1.5).replace('.', ',')} m · casella ${cm} cm`;
      const name = cur.name || 'Dungeon';
      if (L.pages === 1) {
        const px = Math.max(16, Math.min(120, Math.round(L.cell * 8), Math.floor(4000 / Math.max(cur.w, cur.h))));
        const c = renderCanvas(px); const w = cur.w * L.cell, h = cur.h * L.cell;
        head(name, scale); pdf.addImage(c.toDataURL('image/png'), 'PNG', (L.PW - w) / 2, TOP + (L.ah - h) / 2, w, h);
      } else {
        // pagina d'insieme con la divisione in fogli
        const OW = ovLand ? 297 : 210, OH = ovLand ? 210 : 297, oaw = OW - MARG * 2, oah = OH - TOP - BOT;
        const fit = Math.min(oaw / cur.w, oah / cur.h); const opx = Math.max(6, Math.min(40, Math.floor(4000 / Math.max(cur.w, cur.h))));
        const ov = renderCanvas(opx); const ow = cur.w * fit, oh = cur.h * fit, ox = (OW - ow) / 2, oy = TOP + (oah - oh) / 2;
        head(name + ' · insieme', `${scale} · ${L.pages} fogli`); pdf.addImage(ov.toDataURL('image/png'), 'PNG', ox, oy, ow, oh);
        pdf.setDrawColor(168, 35, 27); pdf.setLineWidth(0.4); pdf.setTextColor(168, 35, 27); pdf.setFontSize(10);
        for (let ty = 0; ty < L.ny; ty++) for (let tx = 0; tx < L.nx; tx++) {
          const cx = tx * L.cpp, cy = ty * L.rpp, cw = Math.min(L.cpp, cur.w - cx), ch = Math.min(L.rpp, cur.h - cy);
          pdf.rect(ox + cx * fit, oy + cy * fit, cw * fit, ch * fit); pdf.text(String(ty * L.nx + tx + 1), ox + cx * fit + 2, oy + cy * fit + 5);
        }
        // un foglio per ogni riquadro, in scala reale
        for (let ty = 0; ty < L.ny; ty++) for (let tx = 0; tx < L.nx; tx++) {
          const n = ty * L.nx + tx + 1; btn.textContent = `Preparo il PDF… foglio ${n}/${L.pages}`; await new Promise(r => setTimeout(r, 0));
          const cx = tx * L.cpp, cy = ty * L.rpp, cw = Math.min(L.cpp, cur.w - cx), ch = Math.min(L.rpp, cur.h - cy);
          const px = Math.max(16, Math.min(120, Math.round(L.cell * 8), Math.floor(4000 / Math.max(cw, ch))));
          const c = tileCanvas(cx, cy, cw, ch, px);
          pdf.addPage('a4', L.land ? 'landscape' : 'portrait'); PWc = L.PW;
          head(`${name} · foglio ${n} di ${L.pages}`, `riga ${ty + 1}, colonna ${tx + 1} · caselle ${cx + 1}–${cx + cw} × ${cy + 1}–${cy + ch} · ${cm} cm`);
          pdf.addImage(c.toDataURL('image/png'), 'PNG', MARG, TOP, cw * L.cell, ch * L.cell);
          pdf.setFontSize(8); pdf.setTextColor(120);
          if (tx < L.nx - 1) pdf.text(`segue a destra: foglio ${n + 1}`, MARG + cw * L.cell, TOP + ch * L.cell + 5, { align: 'right' });
          if (ty < L.ny - 1) pdf.text(`segue sotto: foglio ${n + L.nx}`, MARG, TOP + ch * L.cell + 5);
        }
      }
      if ((cur.notes || '').trim()) {
        pdf.addPage('a4', 'portrait'); PWc = 210;
        head(`${name} · legenda`, scale);
        pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.setTextColor(25);
        const lines = pdf.splitTextToSize(cur.notes.trim(), 190); let y = 24;
        for (const ln of lines) { if (y > 287) { pdf.addPage('a4', 'portrait'); head(`${name} · legenda (segue)`, scale); pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.setTextColor(25); y = 24; } pdf.text(ln, MARG, y); y += 4.8; }
      }
      const blob = pdf.output('blob');
      if (!(await save(fileBase() + '.pdf', blob))) showImage(renderCanvas(Math.max(8, Math.min(40, Math.floor(6000 / Math.max(cur.w, cur.h))))), 'Mappa da stampare');
    } catch (e) {
      H.toast('Non riesco a creare il PDF qui: ti mostro l\'immagine da salvare.'); showImage(renderCanvas(Math.max(8, Math.min(40, Math.floor(6000 / Math.max(cur.w, cur.h))))), 'Mappa da stampare');
    } finally { btn.disabled = false; btn.textContent = old; }
  }
  // ---- mappe scritte a testo (formato del compendio) ----
  const RULES = `FORMATO MAPPA DEL COMPENDIO (generatore di dungeon)
Scrivi la mappa come testo semplice, in questo ordine:

MAPPA: nome della mappa
SCALA: 1,5 | 3 | 5 | 10   (metri per casella; se manca: 1,5)
MURI: sì | no   (sì = muro tra aree vicine di colore diverso)
LEGENDA:
<simbolo> = <tipo> <colore>
GRIGLIA:
<una riga di testo per ogni riga di caselle>
NOTE:
<testo libero fino alla fine: si stampa nell'ultima pagina del PDF>

Tipi: "stanza" (numerata in automatico), "area" (senza numero), "corridoio" (anche "strada"), "vuoto".
Colore: esadecimale #RRGGBB; se manca uso un colore standard per il tipo.
Simbolo: un solo carattere, non una cifra e non uno spazio. Il punto, lo spazio e i caratteri non in legenda sono caselle vuote, salvo che la legenda assegni il punto a un tipo.
Ripetizioni: un numero davanti a un simbolo lo ripete (12# = dodici #). Una riga "x5" dopo una riga della griglia la ripete altre 4 volte (5 in tutto).
Larghezza = la riga più lunga (le più corte si completano con vuoto). Dimensioni da 5 a 200 caselle per lato.
Numerazione: le stanze sono le aree "stanza" collegate dello stesso colore (con MURI: sì) di almeno 4 caselle, numerate dall'alto verso il basso e da sinistra a destra; nelle NOTE usa la stessa numerazione.
Fogli A4 orizzontali con casella da 0,5 cm: 1 foglio = 55×36, 2×2 = 110×72, 3×3 = 165×108.`;
  const KIND = { stanza: 's', area: 'e', corridoio: 'c', strada: 'c', vuoto: '' };
  const DEF = { s: '#C9B48A', e: '#D9CBB0', c: '#E8E0D0' };
  function parseText(txt) {
    txt = String(txt || '').replace(/\r/g, '').trim();
    if (!txt) return { error: 'Incolla prima il testo della mappa.' };
    if (txt[0] === '{') { try { const o = JSON.parse(txt); return fromObj(o); } catch (e) { return { error: 'Il testo sembra JSON ma non è valido.' }; } }
    const lines = txt.split('\n'); let sec = '', name = 'Mappa da testo', sc = 1.5, iw = false; const leg = {}, rows = [], notes = []; let bad = 0;
    for (const raw of lines) {
      const line = raw.replace(/\s+$/, ''), m = /^\s*(MAPPA|SCALA|MURI|LEGENDA|GRIGLIA|NOTE)\s*:\s*(.*)$/i.exec(sec === 'NOTE' ? '' : line);
      if (m) {
        const k = m[1].toUpperCase(), v = m[2].trim();
        if (k === 'MAPPA') name = v.slice(0, 80) || name;
        else if (k === 'SCALA') { const n = parseFloat(v.replace(',', '.')); if ([1.5, 3, 5, 10].includes(n)) sc = n; }
        else if (k === 'MURI') iw = /^(s[iì]|yes|1|vero)/i.test(v);
        else { sec = k; if (k === 'NOTE' && v) notes.push(v); }
        continue;
      }
      if (sec === 'LEGENDA') {
        const l = /^\s*(\S)\s*=\s*(stanza|area|corridoio|strada|vuoto)\b\s*(#[0-9a-f]{6})?/i.exec(line);
        if (l && !/\d/.test(l[1])) { const k = KIND[l[2].toLowerCase()]; leg[l[1]] = k ? k + (l[3] || DEF[k]).toUpperCase() : ''; }
        else if (line.trim()) bad++;
      } else if (sec === 'GRIGLIA') {
        const rep = /^\s*[x×]\s*(\d+)\s*$/i.exec(line);
        if (rep && rows.length) { const n = Math.min(+rep[1], 200); for (let i = 1; i < n; i++) rows.push(rows[rows.length - 1]); continue; }
        if (!line.trim() && !rows.length) continue;
        const row = []; const re = /(\d+)?(\D)/g; let t;
        while ((t = re.exec(line)) && row.length <= 200) { const n = Math.min(t[1] ? +t[1] : 1, 200); for (let i = 0; i < n; i++) row.push(t[2]); }
        rows.push(row);
      } else if (sec === 'NOTE') notes.push(raw);
    }
    while (rows.length && !rows[rows.length - 1].length) rows.pop();
    if (!rows.some(r => r.some(c => leg[c]))) rows.length = 0;
    if (!rows.length) return { error: 'Manca la sezione GRIGLIA, oppure nessun simbolo della griglia è nella LEGENDA.' };
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    if (w < 5 || h < 5 || w > 200 || h > 200) return { error: `La griglia è ${w}×${h}: servono da 5 a 200 caselle per lato.` };
    const cells = []; for (const r of rows) for (let x = 0; x < w; x++) cells.push(leg[r[x]] || '');
    const map = { id: uid(), name, w, h, cells, sc, iw, notes: notes.join('\n').trim().slice(0, 20000) };
    const warn = [bad ? `${bad} righe della legenda non capite` : '', rows.some(r => r.length !== w) ? 'righe più corte completate con caselle vuote' : ''].filter(Boolean).join('; ');
    return { map, warn };
  }
  function fromObj(o) {
    const w = +o.w, h = +o.h;
    if (!Array.isArray(o.cells) || !(w >= 5 && w <= 200 && h >= 5 && h <= 200) || o.cells.length !== w * h) return { error: 'Questo testo non è una mappa del compendio.' };
    const cells = o.cells.map(v => (typeof v === 'string' && /^[sce]#[0-9a-f]{6}$/i.test(v)) ? v : '');
    return { map: { id: uid(), name: String(o.name || 'Mappa').slice(0, 80), w, h, cells, sc: [1.5, 3, 5, 10].includes(+o.sc) ? +o.sc : 1.5, iw: !!o.iw, notes: String(o.notes || '').slice(0, 20000) } };
  }

  async function importJson(file) {
    if (!file) return;
    try {
      const o = JSON.parse(await file.text());
      const w = +o.w, h = +o.h;
      if (!Array.isArray(o.cells) || !(w >= 5 && w <= 200 && h >= 5 && h <= 200) || o.cells.length !== w * h) throw new Error('formato');
      const cells = o.cells.map(v => (typeof v === 'string' && /^[sce]#[0-9a-f]{6}$/i.test(v)) ? v : '');
      const m = { id: uid(), name: String(o.name || (file.name || 'mappa').replace(/\.json$/i, '')).slice(0, 80), w, h, cells, sc: [1.5, 3, 5, 10].includes(+o.sc) ? +o.sc : 1.5, iw: !!o.iw, notes: String(o.notes || '').slice(0, 20000) };
      maps.unshift(m); switchTo(m); showWhole(); H.toast(`«${m.name}» aperto`);
    } catch (e) { H.toast('Questo file non è una mappa del compendio.'); }
  }

  // ricarica le mappe salvate (dopo un pacchetto importato)
  function reload() { if (!root) return; clearTimeout(saveT); const id = cur && cur.id; loadAll(); const m = maps.find(x => x.id === id); if (m) cur = m; undo = []; redo = []; updUndo(); mapList(); draw(); pagesHint(); }
  return { mount, reload, refresh: () => { if (cur) draw(); } };
})();
