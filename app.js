// Layvia Dílna – provozní appka (PWA) pro počítač i mobil.
// Data se ukládají v prohlížeči (IndexedDB), přenos mezi zařízeními = záloha JSON.

/* ============================== POMOCNÉ ============================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nf = (n, d = 0) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n || 0);
const kc = n => nf(n) + ' Kč';
const clone = o => JSON.parse(JSON.stringify(o));
const fmtDate = ts => new Date(ts).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const fmtTime = ts => new Date(ts).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' });
const fmtDur = min => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${m} min` : `${m} min`; };
const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'teď'; if (m < 60) return `před ${m} min`; const h = Math.round(m / 60); if (h < 24) return `před ${h} h`; return `před ${Math.round(h / 24)} d`; };

const ICON = {
  home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  list: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  printer: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 17h8M12 7v6M9 10l3 3 3-3"/></svg>',
  box: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7l9-4 9 4-9 4zM3 7v10l9 4 9-4V7M12 11v10"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  photo: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#555" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 16l5-5 5 5 3-3 5 5"/><circle cx="16" cy="9" r="1.5"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a8a8a" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
};

/* ============================== KONSTANTY ============================== */
const STATUSES = [
  ['kontrola', 'Ke kontrole'],
  ['tisk', 'K tisku'],
  ['tiskne', 'Tiskne se'],
  ['baleni', 'K zabalení'],
  ['odeslano', 'Odesláno'],
];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const STEP_OF = { kontrola: 0, tisk: 1, tiskne: 1, baleni: 2, odeslano: 3 };
const STEPS = ['Kontrola', 'Tisk', 'Balení', 'Odesláno'];

// Spotřeba na 1 kus – gramy/minuty jsou ODHAD, uprav v Nastavení po prvních tiscích.
const DEFAULT_PRODUCTS = {
  Classic:  { label: 'Classic (rámeček)', grams: 35, minutes: 150, layers: 300, uses: { led: 1, box: 1 } },
  Luna:     { label: 'Luna (lampa)',      grams: 30, minutes: 120, layers: 260, uses: { led: 1, box: 1 } },
  Deska:    { label: 'Deska (stojánek)',  grams: 20, minutes: 90,  layers: 200, uses: { candle: 1, box: 1 } },
  'Klíčenka': { label: 'Klíčenka s fotkou', grams: 5, minutes: 25,  layers: 60,  uses: { ring: 1, bag: 1 } },
};
const DEFAULT_INVENTORY = [
  { id: 'filament', name: 'Filament PLA bílý', unit: 'g', qty: 1000, min: 300 },
  { id: 'led', name: 'LED podstavec', unit: 'ks', qty: 6, min: 3 },
  { id: 'candle', name: 'LED čajová svíčka', unit: 'ks', qty: 10, min: 4 },
  { id: 'box', name: 'Krabička', unit: 'ks', qty: 8, min: 4 },
  { id: 'ring', name: 'Kroužek na klíče', unit: 'ks', qty: 20, min: 5 },
  { id: 'bag', name: 'Sáček na klíčenku', unit: 'ks', qty: 20, min: 5 },
  { id: 'giftbox', name: 'Dárkové balení (krabice + stuha)', unit: 'ks', qty: 5, min: 2 },
  { id: 'card', name: 'Kartička s přáním', unit: 'ks', qty: 30, min: 10 },
];
const DEFAULT_SETTINGS = {
  kwhPrice: 6,       // Kč za kWh
  watts: 95,         // průměrný příkon Bambu A1 při tisku PLA
  simSpeed: 60,      // 1 s reálného času = 60 s tisku
  nextNumber: 1001,
  products: DEFAULT_PRODUCTS,
};
const DEFAULT_PRINTER = { status: 'idle', simulated: true };

const TEXT_MAX = 20;
const TEXT_OK = /^[\p{L}\p{N} .,!?&'’\-♥❤+:]*$/u;

/* ============================== DATOVÁ VRSTVA ============================== */
// Data se ukládají do IndexedDB v tomto prohlížeči (vejdou se stovky objednávek i s fotkami).
// Víc otevřených záložek se mezi sebou synchronizuje přes BroadcastChannel.
const IDB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('layvia-dilna', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  get(k) {
    return new Promise((res, rej) => {
      const q = this.db.transaction('kv').objectStore('kv').get(k);
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
  },
  set(k, v) {
    return new Promise((res, rej) => {
      const tx = this.db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(v, k);
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
  },
};

const Store = {
  state: { orders: [], inventory: [], printer: clone(DEFAULT_PRINTER), settings: clone(DEFAULT_SETTINGS) },
  listeners: new Set(),
  ready: false,
  bc: null,
  emit() { this.listeners.forEach(fn => fn()); },
  on(fn) { this.listeners.add(fn); },

  async init() {
    await IDB.open();
    let s = await IDB.get('state');
    if (!s) { // přenos ze starší verze (localStorage)
      try { const raw = localStorage.getItem('layvia-dilna-v1'); if (raw) { s = JSON.parse(raw); localStorage.removeItem('layvia-dilna-v1'); } } catch { }
    }
    if (s) this.state = { ...this.state, ...s };
    else { this.state.inventory = clone(DEFAULT_INVENTORY); await seedDemo(); }
    this.state.settings = { ...clone(DEFAULT_SETTINGS), ...this.state.settings };
    await this.persist(false);
    try { await navigator.storage?.persist?.(); } catch { }
    if ('BroadcastChannel' in window) {
      this.bc = new BroadcastChannel('layvia-dilna');
      this.bc.onmessage = async () => { const n = await IDB.get('state'); if (n) { this.state = n; this.emit(); } };
    }
    this.ready = true; this.emit();
  },
  async persist(broadcast = true) {
    await IDB.set('state', this.state);
    if (broadcast) this.bc?.postMessage('changed');
  },
  order(id) { return this.state.orders.find(o => o.id === id); },
  async saveOrder(o) {
    const i = this.state.orders.findIndex(x => x.id === o.id);
    if (i >= 0) this.state.orders[i] = o; else this.state.orders.push(o);
    await this.persist(); this.emit();
  },
  async deleteOrder(id) {
    this.state.orders = this.state.orders.filter(o => o.id !== id);
    await this.persist(); this.emit();
  },
  async saveMeta(key, value) {
    this.state[key] = value;
    await this.persist(); this.emit();
  },
  async replaceAll(data) {
    this.state = { orders: data.orders || [], inventory: data.inventory || clone(DEFAULT_INVENTORY), printer: data.printer || clone(DEFAULT_PRINTER), settings: { ...clone(DEFAULT_SETTINGS), ...(data.settings || {}) } };
    await this.persist(); this.emit();
  },
  async resetAll() { await IDB.set('state', null); this.bc?.postMessage('changed'); location.reload(); },
};

/* ============================== FOTKY ============================== */
function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
// Zmenší fotku na max 1000 px a uloží jako JPEG (kvůli limitu 1 MB na dokument ve Firestore).
async function fileToPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth, h = img.naturalHeight;
    const s = Math.min(1, 1000 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const src = c.toDataURL('image/jpeg', 0.78);
    const photo = { src, w, h, name: file.name };
    photo.qc = await analyzePhoto(photo);
    return photo;
  } finally { URL.revokeObjectURL(url); }
}

// Kontrola fotky přímo v telefonu: rozlišení, kontrast, ostrost, jas.
async function analyzePhoto(photo) {
  const img = await loadImage(photo.src);
  const S = 400;
  const s = Math.min(1, S / Math.max(img.naturalWidth, img.naturalHeight));
  const W = Math.max(8, Math.round(img.naturalWidth * s)), H = Math.max(8, Math.round(img.naturalHeight * s));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const g = new Float32Array(W * H);
  let sum = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) { const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; g[p] = l; sum += l; }
  const mean = sum / g.length;
  let v = 0; for (let p = 0; p < g.length; p++) v += (g[p] - mean) ** 2;
  const std = Math.sqrt(v / g.length);
  // ostrost = rozptyl Laplaceova operátoru
  let ls = 0, ls2 = 0, n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x;
    const L = g[p - W] + g[p + W] + g[p - 1] + g[p + 1] - 4 * g[p];
    ls += L; ls2 += L * L; n++;
  }
  const lap = n ? ls2 / n - (ls / n) ** 2 : 0;
  const longSide = Math.max(photo.w, photo.h);
  const checks = [
    { key: 'res', ok: longSide >= 1200, label: 'Rozlišení', value: `${photo.w} × ${photo.h} px`, hint: 'Potřeba aspoň 1200 px na delší straně' },
    { key: 'sharp', ok: lap >= 40, label: 'Ostrost', value: lap >= 120 ? 'ostrá' : lap >= 40 ? 'v pořádku' : 'rozmazaná', hint: 'Fotka je rozmazaná – litofanie bude nečitelná' },
    { key: 'contrast', ok: std >= 40, label: 'Kontrast', value: std >= 60 ? 'dobrý' : std >= 40 ? 'průměrný' : 'nízký', hint: 'Málo kontrastu – po vytištění splyne' },
    { key: 'light', ok: mean >= 45 && mean <= 215, label: 'Jas', value: mean < 45 ? 'tmavá' : mean > 215 ? 'přepálená' : 'v pořádku', hint: 'Příliš tmavá nebo přesvícená' },
  ];
  return { checks, ok: checks.every(c => c.ok), metrics: { std: Math.round(std), lap: Math.round(lap), mean: Math.round(mean) } };
}
function checkText(t) {
  t = t || '';
  if (!t) return { ok: true, value: 'bez textu' };
  if (t.length > TEXT_MAX) return { ok: false, value: `${t.length} znaků (max ${TEXT_MAX})` };
  if (!TEXT_OK.test(t)) return { ok: false, value: 'nepodporované znaky' };
  return { ok: true, value: `${t.length}/${TEXT_MAX} znaků` };
}

/* ============================== 3D LITOFANIE → STL ============================== */
// Z fotky zákazníka vyrobí model pro 3D tisk: tenké místo = světlé, tlusté = tmavé.
// Klíčenka = celá klíčenka (rámeček + očko + litofanie), rámečky = samotná deska.
const DEFAULT_LITHO = {
  tmin: 0.8, tmax: 3.0, border: 1.5, mu: 1.25, plateRes: 0.3,
  key: { w: 40, h: 50, frame: 3, ft: 3.4, r: 4, tab: 6, hole: 2.3, res: 0.2 },
  plates: { Classic: { w: 120, h: 156 }, Luna: { w: 60, h: 60 }, Deska: { w: 120, h: 156 } },
};
function lithoCfg() {
  const s = Store.state.settings.litho || {};
  return { ...clone(DEFAULT_LITHO), ...s, key: { ...DEFAULT_LITHO.key, ...(s.key || {}) }, plates: { ...DEFAULT_LITHO.plates, ...(s.plates || {}) } };
}
const isKeychain = p => /kl[ií][čc]enk/i.test(p || '');
function lithoPlateFor(product, cfg) {
  const k = Object.keys(cfg.plates).find(k => (product || '').toLowerCase().includes(k.toLowerCase()));
  return { name: k || 'Classic', ...(cfg.plates[k || 'Classic']) };
}
function lithoSpec(product) {
  const c = lithoCfg();
  if (isKeychain(product)) { const k = c.key; return { kind: 'key', label: `Klíčenka ${k.w} × ${k.h} mm (s očkem ${k.w} × ${k.h + 2 + k.tab} mm)` }; }
  const p = lithoPlateFor(product, c); return { kind: 'plate', label: `Deska ${p.name} ${p.w} × ${p.h} mm` };
}

// Jas fotky v mřížce nx × ny (oříznuto na střed, automatický kontrast). Řádek 0 = horní okraj.
async function photoLuma(photo, nx, ny) {
  const img = await loadImage(photo.src);
  const ar = nx / ny, iw = img.naturalWidth, ih = img.naturalHeight;
  let sw = iw, sh = ih; if (iw / ih > ar) sw = ih * ar; else sh = iw / ar;
  const c = document.createElement('canvas'); c.width = nx; c.height = ny;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, nx, ny);
  const d = ctx.getImageData(0, 0, nx, ny).data; const L = new Float32Array(nx * ny);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) L[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  const s = Float32Array.from(L).sort(); const lo = s[Math.floor(s.length * 0.01)], hi = s[Math.floor(s.length * 0.99)];
  for (let p = 0; p < L.length; p++) L[p] = Math.min(1, Math.max(0, (L[p] - lo) / Math.max(1, hi - lo)));
  return L;
}

class TriBuf {
  constructor(cap) { this.a = new Float32Array(cap * 9); this.n = 0; }
  push(a, b, c) {
    if ((this.n + 1) * 9 > this.a.length) { const na = new Float32Array(this.a.length * 2); na.set(this.a); this.a = na; }
    const o = this.n * 9; this.a.set(a, o); this.a.set(b, o + 3); this.a.set(c, o + 6); this.n++;
  }
  stl(name) {
    const buf = new ArrayBuffer(84 + this.n * 50); const dv = new DataView(buf);
    const head = ('Layvia ' + name).slice(0, 79); for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
    dv.setUint32(80, this.n, true);
    for (let t = 0, o = 84; t < this.n; t++, o += 50) {
      const i = t * 9, A = this.a;
      const ux = A[i + 3] - A[i], uy = A[i + 4] - A[i + 1], uz = A[i + 5] - A[i + 2];
      const vx = A[i + 6] - A[i], vy = A[i + 7] - A[i + 1], vz = A[i + 8] - A[i + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true);
      for (let k = 0; k < 9; k++) dv.setFloat32(o + 12 + k * 4, A[i + k], true);
      dv.setUint16(o + 48, 0, true);
    }
    return new Blob([buf], { type: 'model/stl' });
  }
}

// Výšková mapa → uzavřené těleso. Uzly nx × ny, krok res, x0/yTop = poloha uzlu [0,0].
// cellIn(i,j) říká, jestli buňka patří tělesu. rectBottom = celá deska, spodek jako jedna plocha.
function heightfieldMesh(nx, ny, res, x0, yTop, Hn, cellIn, rectBottom) {
  const tb = new TriBuf((nx - 1) * (ny - 1) * (rectBottom ? 2.2 : 4.2) + 1000);
  const X = i => x0 + i * res, Y = j => yTop - j * res;
  const T = (i, j) => [X(i), Y(j), Hn[j * nx + i]], B = (i, j) => [X(i), Y(j), 0];
  const inside = (i, j) => i >= 0 && j >= 0 && i < nx - 1 && j < ny - 1 && cellIn(i, j);
  const wall = (ui, uj, vi, vj) => { const ut = T(ui, uj), ub = B(ui, uj), vb = B(vi, vj), vt = T(vi, vj); tb.push(ut, ub, vb); tb.push(ut, vb, vt); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if (!inside(i, j)) continue;
    // a=(i,j) vlevo nahoře, b=(i+1,j), c=(i+1,j+1), d=(i,j+1)
    const a = T(i, j), b = T(i + 1, j), c = T(i + 1, j + 1), d = T(i, j + 1);
    tb.push(d, c, b); tb.push(d, b, a);
    if (!rectBottom) { tb.push(B(i, j + 1), B(i + 1, j), B(i + 1, j + 1)); tb.push(B(i, j + 1), B(i, j), B(i + 1, j)); }
    if (!inside(i, j + 1)) wall(i, j + 1, i + 1, j + 1);   // spodní hrana d→c
    if (!inside(i + 1, j)) wall(i + 1, j + 1, i + 1, j);   // pravá c→b
    if (!inside(i, j - 1)) wall(i + 1, j, i, j);           // horní b→a
    if (!inside(i - 1, j)) wall(i, j, i, j + 1);           // levá a→d
  }
  if (rectBottom) {
    const per = [];
    for (let i = 0; i < nx; i++) per.push([i, ny - 1]);
    for (let j = ny - 2; j >= 0; j--) per.push([nx - 1, j]);
    for (let i = nx - 2; i >= 0; i--) per.push([i, 0]);
    for (let j = 1; j < ny - 1; j++) per.push([0, j]);
    const cen = [X((nx - 1) / 2), Y((ny - 1) / 2), 0];
    for (let k = 0; k < per.length; k++) { const p = per[k], q = per[(k + 1) % per.length]; tb.push(cen, B(q[0], q[1]), B(p[0], p[1])); }
  }
  return tb;
}

async function buildLitho(photo, product) {
  const c = lithoCfg(), span = c.tmax - c.tmin;
  if (isKeychain(product)) {
    const k = c.key, res = k.res, tabY = k.h / 2 + 2;
    const x0 = -k.w / 2, yTop = tabY + k.tab, yBot = -k.h / 2;
    const nx = Math.round(k.w / res) + 1, ny = Math.round((yTop - yBot) / res) + 1;
    const iw = k.w / 2 - k.frame, ih = k.h / 2 - k.frame;              // vnitřní okno (polovina)
    const lnx = Math.round(2 * iw / res) + 1, lny = Math.round(2 * ih / res) + 1;
    const L = await photoLuma(photo, lnx, lny);
    const Hn = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * res, y = yTop - j * res;
      if (Math.abs(x) <= iw + 1e-6 && Math.abs(y) <= ih + 1e-6) {
        const li = Math.min(lnx - 1, Math.round((x + iw) / res)), lj = Math.min(lny - 1, Math.round((ih - y) / res));
        Hn[j * nx + i] = c.tmin + (1 - L[lj * lnx + li]) * span;
      } else Hn[j * nx + i] = k.ft;
    }
    const inRR = (x, y) => { const ax = Math.abs(x) - (k.w / 2 - k.r), ay = Math.abs(y) - (k.h / 2 - k.r);
      if (Math.abs(x) > k.w / 2 || Math.abs(y) > k.h / 2) return false; if (ax <= 0 || ay <= 0) return true; return ax * ax + ay * ay <= k.r * k.r; };
    const cellIn = (i, j) => { const x = x0 + (i + .5) * res, y = yTop - (j + .5) * res;
      const dt = Math.hypot(x, y - tabY); if (dt <= k.hole) return false; return inRR(x, y) || dt <= k.tab; };
    const tb = heightfieldMesh(nx, ny, res, x0, yTop, Hn, cellIn, false);
    return { tb, preview: { L, nx: lnx, ny: lny }, size: `${k.w} × ${Math.round((yTop - yBot) * 10) / 10} × ${k.ft} mm`, grams: Math.round(k.w * k.h * ((c.tmin + c.tmax) / 2) * 0.00124 * 0.9 + 1) };
  }
  const p = lithoPlateFor(product, c), res = c.plateRes;
  const nx = Math.round(p.w / res) + 1, ny = Math.round(p.h / res) + 1, b = c.border;
  const bi = Math.round(b / res), lnx = Math.max(2, nx - 2 * bi), lny = Math.max(2, ny - 2 * bi);
  const L = await photoLuma(photo, lnx, lny);
  const Hn = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const li = i - bi, lj = j - bi;
    Hn[j * nx + i] = (li >= 0 && lj >= 0 && li < lnx && lj < lny) ? c.tmin + (1 - L[lj * lnx + li]) * span : c.tmax;
  }
  const tb = heightfieldMesh(nx, ny, res, 0, p.h, Hn, () => true, true);
  return { tb, preview: { L, nx: lnx, ny: lny }, size: `${p.w} × ${p.h} × ${c.tmax} mm`, grams: Math.round(p.w * p.h * ((c.tmin + c.tmax) / 2) * 0.00124) };
}

// Simulace „proti světlu“ pro kontrolu před tiskem.
function lithoPreviewCanvas(pv) {
  const c = lithoCfg(), span = c.tmax - c.tmin;
  const s = Math.min(1, 520 / Math.max(pv.nx, pv.ny));
  const w = Math.round(pv.nx * s), h = Math.round(pv.ny * s);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.className = 'litho-pv';
  const ctx = cv.getContext('2d'); const im = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const l = pv.L[Math.min(pv.ny - 1, Math.floor(y / s)) * pv.nx + Math.min(pv.nx - 1, Math.floor(x / s))];
    const t = c.tmin + (1 - l) * span; const I = Math.min(1, Math.exp(-c.mu * (t - c.tmin)));
    const o = (y * w + x) * 4; im.data[o] = 255 * I; im.data[o + 1] = 214 * I; im.data[o + 2] = 160 * I; im.data[o + 3] = 255;
  }
  ctx.putImageData(im, 0, 0); return cv;
}

async function makeSTL(o, i) {
  const it = o.items[i]; const ph = it.photos[0];
  if (!ph?.src) return toast('Fotku nejde načíst (HEIC?) – stáhni originál, převeď na JPG a nahraj přes „Nahrát jinou“');
  toast('Vytvářím 3D model…');
  await new Promise(r => setTimeout(r, 30));
  const t0 = performance.now();
  const r = await buildLitho(ph, it.product);
  const name = `${o.number}-${(it.product || 'model').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-')}-${i + 1}.stl`;
  const blob = r.tb.stl(name); const url = URL.createObjectURL(blob);
  const dl = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  dl();
  o.log.push({ t: Date.now(), m: `3D model vytvořen: ${name}` }); Store.saveOrder(o);
  const spec = lithoSpec(it.product); const c = lithoCfg();
  openModal(`<div class="row between"><h2>3D model hotový</h2><button class="iconbtn" data-close aria-label="Zavřít">✕</button></div>
    <div class="sub">Soubor <b style="color:#fff">${esc(name)}</b> se stáhl. Otevři ho v Bambu Studiu – rozměry už sedí.</div>
    <div class="litho-wrap"></div>
    <div class="sub small" style="text-align:center">Simulace proti světlu – skutečný výtisk bude mít vrstvy a teplejší tón.</div>
    <div class="card tight">
      <div class="listrow"><span>Model</span><b>${esc(spec.label)}</b></div>
      <div class="listrow"><span>Rozměr</span><b>${r.size}</b></div>
      <div class="listrow"><span>Tloušťka fotky</span><b>${nf(c.tmin, 1)}–${nf(c.tmax, 1)} mm</b></div>
      <div class="listrow"><span>Filament (odhad)</span><b>~${r.grams} g</b></div>
      <div class="listrow"><span>Soubor</span><b>${nf(blob.size / 1048576, 1)} MB · ${nf(r.tb.n)} trojúhelníků · ${nf((performance.now() - t0) / 1000, 1)} s</b></div>
    </div>
    <div class="banner">Tisk: bílé PLA, naplocho rovnou stranou dolů, vrstva 0,08–0,1 mm, výplň 100 %, pomalejší rychlost.</div>
    <button class="btn" data-dl>Stáhnout znovu</button>`);
  const m = $('#modal');
  m.querySelector('.litho-wrap').appendChild(lithoPreviewCanvas(r.preview));
  m.querySelector('[data-dl]').addEventListener('click', dl);
}

/* ============================== DEMO DATA ============================== */
// Vygeneruje 2 testovací fotky: jednu dobrou a jednu špatnou (malá + rozmazaná),
// ať je hned vidět, jak kontrola funguje.
function demoCanvas(w, h, blur) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#f3e4cf'); gr.addColorStop(1, '#2a3440');
  x.fillStyle = gr; x.fillRect(0, 0, w, h);
  if (blur) x.filter = `blur(${blur}px)`;
  x.fillStyle = '#111'; x.beginPath(); x.arc(w * .38, h * .45, h * .18, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.arc(w * .62, h * .5, h * .16, 0, 7); x.fill();
  x.fillStyle = '#4b2e1e'; x.fillRect(w * .1, h * .75, w * .8, h * .12);
  x.strokeStyle = '#000'; x.lineWidth = Math.max(2, w / 300);
  for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(w * i / 18, 0); x.lineTo(w * i / 18 + w * .1, h * .3); x.stroke(); }
  x.fillStyle = '#000'; x.font = `bold ${Math.round(h / 12)}px sans-serif`; x.fillText('LAYVIA TEST', w * .08, h * .14);
  return c;
}
async function demoPhoto(w, h, blur, name) {
  const c = demoCanvas(w, h, blur);
  const s = Math.min(1, 1000 / Math.max(w, h));
  const o = document.createElement('canvas'); o.width = Math.round(w * s); o.height = Math.round(h * s);
  o.getContext('2d').drawImage(c, 0, 0, o.width, o.height);
  const photo = { src: o.toDataURL('image/jpeg', 0.8), w, h, name };
  photo.qc = await analyzePhoto(photo);
  return photo;
}
async function seedDemo() {
  const good = await demoPhoto(1800, 1350, 0, 'demo-dobra.jpg');
  const bad = await demoPhoto(640, 480, 6, 'demo-spatna.jpg');
  const now = Date.now();
  const st = Store.state;
  const mk = (n, mins, customer, items, shipping, total, status, extra = {}) => ({
    id: uid(), number: `T${n}`, test: true, createdAt: now - mins * 60000, customer, items, shipping, total, status,
    gift: false, packed: {}, log: [{ t: now - mins * 60000, m: 'Objednávka vytvořena (demo)' }], ...extra,
  });
  st.orders = [
    mk(1001, 25, { name: 'Tereza Nováková', email: 'tereza@example.com', phone: '' },
      [{ product: 'Luna', qty: 1, photos: [good], text: 'Mámě ♥', approved: false, printed: 0 }],
      { method: 'Zásilkovna', point: 'Z-BOX Nový Bydžov, Masarykova', address: '' }, 0, 'kontrola', { gift: true, giftMessage: 'Mami, děkuju za všechno. Všechno nejlepší k narozeninám! Terka' }),
    mk(1002, 90, { name: 'Jan Dvořák', email: 'jan@example.com', phone: '' },
      [{ product: 'Klíčenka', qty: 1, photos: [bad], text: 'Rex', approved: false, printed: 0 }],
      { method: 'PPL', point: '', address: 'Hradecká 12, 500 02 Hradec Králové' }, 0, 'kontrola'),
    mk(1003, 300, { name: 'Petra Malá', email: 'petra@example.com', phone: '' },
      [{ product: 'Classic', qty: 1, photos: [good], text: '', approved: true, printed: 0 }],
      { method: 'Zásilkovna', point: 'Zásilkovna Chlumec n. C., náměstí', address: '' }, 0, 'tisk'),
  ];
  st.settings.nextNumber = 1004;
}

/* ============================== TISKÁRNA (simulace) ============================== */
const prod = name => Store.state.settings.products?.[name] || DEFAULT_PRODUCTS[name] || { grams: 10, minutes: 60, layers: 100, uses: {} };

function printerProgress(p = Store.state.printer) {
  if (p.status !== 'printing') return null;
  const elapsedMin = (Date.now() - p.startedAt) / 60000 * (p.speed || 1);
  const frac = Math.min(1, elapsedMin / p.durationMin);
  return { frac, elapsedMin, leftMin: p.durationMin - elapsedMin, layer: Math.max(1, Math.round(frac * p.layers)), eta: p.startedAt + p.durationMin * 60000 / (p.speed || 1) };
}
// fronta = jednotlivé kusy z objednávek ve stavu "K tisku"
function printQueue() {
  const q = [];
  for (const o of sortedOrders().filter(o => o.status === 'tisk' || o.status === 'tiskne')) {
    o.items.forEach((it, i) => { for (let k = it.printed || 0; k < it.qty; k++) q.push({ order: o, i, it }); });
  }
  const p = Store.state.printer;
  if (p.status === 'printing') {
    const idx = q.findIndex(x => x.order.id === p.orderId && x.i === p.itemIdx);
    if (idx >= 0) q.splice(idx, 1);
  }
  return q;
}
async function startPrint(orderId, itemIdx) {
  const o = Store.order(orderId); if (!o) return;
  const it = o.items[itemIdx]; const pr = prod(it.product);
  if (Store.state.printer.status === 'printing') return toast('Tiskárna už tiskne');
  await Store.saveMeta('printer', {
    status: 'printing', simulated: true, orderId, itemIdx, number: o.number, product: it.product,
    startedAt: Date.now(), durationMin: pr.minutes, layers: pr.layers, grams: pr.grams, speed: Number(Store.state.settings.simSpeed) || 60,
  });
  o.status = 'tiskne'; o.log.push({ t: Date.now(), m: `Tisk spuštěn: ${it.product}` });
  await Store.saveOrder(o);
  toast('Tisk spuštěn (simulace)');
}
async function cancelPrint() {
  const p = Store.state.printer;
  const o = p.orderId && Store.order(p.orderId);
  if (o && o.status === 'tiskne') { o.status = 'tisk'; o.log.push({ t: Date.now(), m: 'Tisk zrušen' }); await Store.saveOrder(o); }
  await Store.saveMeta('printer', clone(DEFAULT_PRINTER));
}
let finishing = false;
async function finishPrintIfDone() {
  const p = Store.state.printer; const pg = printerProgress(p);
  if (!pg || pg.frac < 1 || finishing) return;
  finishing = true;
  try {
    const o = Store.order(p.orderId);
    const kwh = p.durationMin / 60 * (Store.state.settings.watts || 95) / 1000;
    const stats = { kwh: (Store.state.printer.stats?.kwh || 0) + kwh, prints: (Store.state.printer.stats?.prints || 0) + 1, grams: (Store.state.printer.stats?.grams || 0) + p.grams, minutes: (Store.state.printer.stats?.minutes || 0) + p.durationMin };
    await Store.saveMeta('printer', { ...clone(DEFAULT_PRINTER), last: { number: p.number, product: p.product, at: Date.now(), kwh, grams: p.grams }, stats });
    await adjustStock({ filament: -p.grams });
    if (o) {
      const it = o.items[p.itemIdx]; it.printed = Math.min(it.qty, (it.printed || 0) + 1);
      o.log.push({ t: Date.now(), m: `Vytištěno: ${it.product} (${nf(p.grams)} g, ${nf(kwh, 2)} kWh)` });
      const allDone = o.items.every(x => (x.printed || 0) >= x.qty);
      o.status = allDone ? 'baleni' : 'tisk';
      await Store.saveOrder(o);
      toast(allDone ? `#${o.number} vytištěno → K zabalení` : 'Kus vytištěn');
    }
  } finally { finishing = false; }
}

/* ============================== SKLAD ============================== */
async function adjustStock(delta) {
  const inv = clone(Store.state.inventory);
  for (const [id, d] of Object.entries(delta)) { const it = inv.find(x => x.id === id); if (it) it.qty = Math.max(0, Math.round((it.qty + d) * 10) / 10); }
  await Store.saveMeta('inventory', inv);
}
function packingNeeds(o) {
  const need = {};
  for (const it of o.items) for (const [id, n] of Object.entries(prod(it.product).uses || {})) need[id] = (need[id] || 0) + n * it.qty;
  if (o.gift) need.giftbox = (need.giftbox || 0) + 1;
  if (o.gift) need.card = (need.card || 0) + 1;
  return need;
}
const lowStock = () => Store.state.inventory.filter(i => i.qty <= i.min);

/* ============================== SHOPIFY (přes Cloudflare Worker) ============================== */
const shopSync = { at: 0, err: '', running: false, last: 0 };
const shopCfg = () => ({ url: (Store.state.settings.shopifyUrl || '').trim().replace(/\/+$/, ''), key: (Store.state.settings.shopifyKey || '').trim() });
const shopReady = () => { const c = shopCfg(); return !!(c.url && c.key); };

async function shopFetch(path) {
  const c = shopCfg();
  const r = await fetch(c.url + path, { headers: { 'X-Dilna-Key': c.key } });
  if (r.status === 401) throw new Error('Špatný klíč (APP_KEY)');
  if (!r.ok) throw new Error(`Most odpověděl ${r.status}`);
  return r;
}
async function importPhoto(u) {
  const name = decodeURIComponent(u.split('/').pop().split('?')[0] || 'fotka.jpg');
  let blob;
  try { const r = await fetch(u, { mode: 'cors' }); if (!r.ok) throw new Error(); blob = await r.blob(); }
  catch { blob = await (await shopFetch(`/img?u=${encodeURIComponent(u)}`)).blob(); }
  try { const p = await fileToPhoto(blob); p.url = u; p.name = name; return p; }
  catch {
    return { src: '', url: u, name, w: 0, h: 0, qc: { ok: false, metrics: { std: 0, lap: 0, mean: 0 }, checks: [
      { key: 'load', ok: false, label: 'Fotka', value: 'prohlížeč ji neumí zobrazit (asi HEIC z iPhonu)', hint: 'Otevři originál a zkontroluj ručně' }] } };
  }
}
function matchProduct(title) {
  const P = Store.state.settings.products || DEFAULT_PRODUCTS;
  const t = title.toLowerCase();
  return Object.keys(P).find(k => t.includes(k.toLowerCase()) || (k === 'Klíčenka' && /kl[ií][čc]enk/.test(t))) || null;
}
async function mapShopifyOrder(so) {
  const items = []; let gift = false; let giftMessage = '';
  for (const li of so.line_items) {
    const props = li.properties.filter(p => !p.name.startsWith('_') && p.value);
    if (/dárkov|darkov|gift/i.test(li.title)) {
      gift = true;
      const msg = props.find(p => !/^https?:/.test(p.value) && !/^k produktu$/i.test(p.name));
      if (msg) giftMessage = msg.value;
      continue;
    }
    const photos = [];
    for (const p of props.filter(p => /^https?:\/\//.test(p.value))) photos.push(await importPhoto(p.value));
    const texts = props.filter(p => /^text/i.test(p.name)).map(p => p.value);
    const msgProp = props.find(p => /přání|vzkaz|kartič/i.test(p.name));
    if (msgProp) giftMessage = msgProp.value;
    const other = props.filter(p => !/^https?:/.test(p.value) && !/^text/i.test(p.name) && p !== msgProp).map(p => `${p.name}: ${p.value}`);
    items.push({
      product: matchProduct(li.title) || li.title, variant: li.variant_title, qty: li.quantity,
      text: texts.join(' / '), photos, approved: false, printed: 0, note: other.join(' · '),
    });
  }
  const ship = so.shipping_lines[0]?.title || '';
  const method = /ppl/i.test(ship) ? 'PPL' : /z[aá]silk|packeta|z-box/i.test(ship) ? 'Zásilkovna' : (ship || 'Neuvedeno');
  const pointAttrs = so.note_attributes.filter(a => /z[aá]silk|packeta|v[yý]dej|pickup|point/i.test(a.name) && a.value && !/^\d+$/.test(a.value));
  const a = so.shipping_address;
  const addr = [a.name, a.company, a.address1, a.address2, `${a.zip} ${a.city}`.trim()].filter(Boolean).join(', ');
  const name = `${so.customer.first_name} ${so.customer.last_name}`.trim() || a.name || so.email;
  return {
    id: uid(), shopifyId: so.id, number: so.name.replace(/^#/, ''), test: so.test, createdAt: Date.parse(so.created_at) || Date.now(),
    customer: { name, email: so.email, phone: so.phone },
    items, gift, giftMessage,
    shipping: { method, point: pointAttrs.map(x => x.value).join(' · '), address: method === 'Zásilkovna' && pointAttrs.length ? '' : addr },
    total: Number(so.total_price) || 0, note: so.note, status: 'kontrola', packed: {},
    log: [{ t: Date.now(), m: `Přišlo ze Shopify (${so.name})${so.test ? ' – testovací' : ''}` }],
  };
}
async function syncShopify(manual = false) {
  if (!shopReady() || shopSync.running) { if (manual && !shopReady()) toast('Nejdřív vyplň adresu mostu a klíč'); return; }
  shopSync.running = true;
  try {
    const since = Store.state.settings.shopifyCursor || 0;
    const data = await (await shopFetch(`/orders?since=${since}`)).json();
    let n = 0; let cursor = since;
    for (const so of data.orders) {
      cursor = Math.max(cursor, so.receivedAt);
      if (Store.state.orders.some(o => o.shopifyId === so.id)) continue;
      const ord = await mapShopifyOrder(so);
      await Store.saveOrder(ord); n++;
    }
    if (cursor !== since) await Store.saveMeta('settings', { ...clone(Store.state.settings), shopifyCursor: cursor });
    shopSync.at = Date.now(); shopSync.err = ''; shopSync.last = n;
    if (n) { toast(n === 1 ? 'Nová objednávka ze Shopify' : `${n} nových objednávek ze Shopify`); document.title = `(${n}) Layvia Dílna`; }
    else if (manual) toast('Žádné nové objednávky');
  } catch (e) {
    shopSync.err = e.message || 'Most není dostupný'; if (manual) toast('Shopify: ' + shopSync.err);
  } finally { shopSync.running = false; if (parseRoute().name === 'nastaveni') render(true); }
}
setInterval(() => syncShopify(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { document.title = 'Layvia Dílna'; syncShopify(); } });

/* ============================== UI ZÁKLAD ============================== */
const app = $('#app');
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
const sortedOrders = () => [...Store.state.orders].sort((a, b) => b.createdAt - a.createdAt);
const chip = (txt, cls = '') => `<span class="chip ${cls}">${esc(txt)}</span>`;
const statusChip = s => chip(STATUS_LABEL[s] || s, s === 'kontrola' ? 'on' : '');
function stepsBar(status) {
  const k = STEP_OF[status] ?? 0;
  return `<div class="steps">${STEPS.map((s, i) => `<div class="${i <= k ? 'done' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>`;
}
const thumb = (photo, size = 56) => `<div class="ph" style="width:${size}px;height:${size}px">${photo?.src ? `<img src="${photo.src}" alt="">` : ICON.photo}</div>`;
const itemsLabel = o => o.items.map(it => `${it.product}${it.qty > 1 ? ' ×' + it.qty : ''}`).join(' + ') + (o.gift ? ' + dárk. balení' : '');
const back = (href, txt = 'Zpět') => `<a class="back" href="${href}">${ICON.back}${esc(txt)}</a>`;
const backupBanner = () => {
  const s = Store.state.settings; const has = Store.state.orders.some(o => !o.test);
  if (!has || (s.lastBackup && Date.now() - s.lastBackup < 7 * 864e5)) return '';
  return `<div class="banner row between"><span>Data jsou jen v tomto prohlížeči. ${s.lastBackup ? `Poslední záloha ${fmtDate(s.lastBackup)}.` : 'Ještě nemáš zálohu.'}</span><button class="btn ghost sm" data-act="export">Zálohovat</button></div>`;
};
const testBanner = () => Store.state.orders.some(o => o.test)
  ? `<div class="banner row between"><span>Máš tu testovací objednávky (štítek „test“). Tiskárna je zatím simulovaná.</span><button class="btn ghost sm" data-act="cleartest">Smazat testovací</button></div>` : '';

function orderCard(o) {
  const ph = o.items[0]?.photos?.[0];
  return `<a class="card tight hover" href="#/o/${o.id}">
    <div class="row">${thumb(ph)}
      <div class="grow col" style="gap:4px">
        <div class="row between"><b>#${esc(o.number)}</b><span class="sub">${ago(o.createdAt)}</span></div>
        <div class="sub">${esc(o.customer.name)} · ${esc(itemsLabel(o))}</div>
        <div class="row" style="gap:6px">${statusChip(o.status)}${o.test ? chip('test') : ''}</div>
      </div>
    </div></a>`;
}
const pageHead = (title, right = '', sub = '') => `<div class="row between head"><div>${sub ? `<div class="sub">${sub}</div>` : ''}<h1>${title}</h1></div><div class="row">${right}</div></div>`;
const plusBtn = `<a class="iconbtn solid" href="#/nova" aria-label="Nová objednávka" title="Nová objednávka (N)">${ICON.plus}</a>`;

/* ============================== STRÁNKY ============================== */
const pages = {};

pages.prehled = () => {
  const os = Store.state.orders;
  const count = s => os.filter(o => o.status === s).length;
  const p = Store.state.printer; const pg = printerProgress(p);
  const low = lowStock();
  const fil = Store.state.inventory.find(i => i.id === 'filament');
  const stats = p.stats || {};
  const today = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
  const todo = sortedOrders().filter(o => o.status !== 'odeslano');
  return `
  ${pageHead('Dílna', `<a class="iconbtn mob-only" href="#/nastaveni" aria-label="Nastavení">${ICON.gear}</a>${plusBtn}`, esc(today))}
  ${backupBanner()}${testBanner()}
  <div class="grid4">
    ${[['kontrola', 'Ke kontrole'], ['tisk', 'K tisku'], ['baleni', 'K zabalení'], ['odeslano', 'Odesláno']].map(([s, l]) =>
      `<a class="card tight hover" href="#/objednavky?f=${s}"><span class="label">${l}</span><span class="big">${count(s) + (s === 'tisk' ? count('tiskne') : 0)}</span></a>`).join('')}
  </div>
  <div class="layout">
    <div class="col">
      <div class="row between"><h2>Rozpracované</h2><a class="sub" href="#/objednavky">Všechny objednávky</a></div>
      <div class="cards one">${todo.slice(0, 6).map(orderCard).join('') || `<div class="empty">Nic rozpracovaného.<br><a class="btn" style="margin-top:12px" href="#/nova">Nová objednávka</a></div>`}</div>
    </div>
    <div class="col">
      <a class="card hover" href="#/tiskarna">
        <div class="row between"><span class="label">Tiskárna · Bambu A1</span>${chip(pg ? 'Tiskne' : 'Volná', pg ? 'on' : '')}</div>
        ${pg ? `<div class="row between"><b>#${esc(p.number)} · ${esc(p.product)}</b><b data-live="pct">${Math.floor(pg.frac * 100)} %</b></div>
          <div class="bar"><div data-live="bar" style="width:${pg.frac * 100}%"></div></div>
          <div class="sub" data-live="eta">hotovo v ${fmtTime(pg.eta)} · zbývá ${fmtDur(pg.leftMin)}</div>`
        : `<div class="sub">${printQueue().length ? `Ve frontě ${printQueue().length} ks` : 'Nic ve frontě'}${p.last ? ` · naposledy #${esc(p.last.number)} ${fmtTime(p.last.at)}` : ''}</div>`}
      </a>
      <div class="grid2">
        <div class="card tight"><span class="label">Filament</span><span class="big">${nf(fil?.qty)} g</span><span class="sub">≈ ${Math.floor((fil?.qty || 0) / (prod('Classic').grams || 35))} rámečků</span></div>
        <div class="card tight"><span class="label">Elektřina</span><span class="big">${nf(stats.kwh || 0, 2)} kWh</span><span class="sub">≈ ${nf((stats.kwh || 0) * Store.state.settings.kwhPrice, 2)} Kč · ${stats.prints || 0} tisků</span></div>
      </div>
      ${low.length ? `<a class="card warn hover" href="#/sklad"><span class="label" style="color:var(--warn)">Dochází</span>${low.map(i => `<div class="row between"><span>${esc(i.name)}</span><b style="color:var(--warn)">${nf(i.qty)} ${esc(i.unit)}</b></div>`).join('')}</a>`
      : `<a class="card tight hover" href="#/sklad"><span class="label">Sklad</span><span class="sub">Všeho je dost.</span></a>`}
    </div>
  </div>`;
};

let listFilter = 'vse', listQuery = '';
const filteredOrders = () => {
  const q = listQuery.trim().toLowerCase();
  return sortedOrders().filter(o => listFilter === 'vse' || o.status === listFilter || (listFilter === 'tisk' && o.status === 'tiskne'))
    .filter(o => !q || `${o.number} ${o.customer.name} ${o.customer.email} ${itemsLabel(o)}`.toLowerCase().includes(q));
};
pages.objednavky = (params) => {
  if (params.f) listFilter = params.f;
  const filters = [['vse', 'Vše'], ['kontrola', 'Kontrola'], ['tisk', 'Tisk'], ['baleni', 'Balení'], ['odeslano', 'Odesláno']];
  return `
  ${pageHead('Objednávky', `${shopReady() ? `<button class="btn ghost sm" data-act="shopsync" title="Stáhnout nové objednávky ze Shopify">↻ Shopify</button>` : ''}${plusBtn}`)}
  <div class="toolbar">
    <label class="search">${ICON.search}<input id="q" type="search" placeholder="Hledat číslo, jméno, e-mail…  ( / )" value="${esc(listQuery)}"></label>
    <div class="filters">${filters.map(([k, l]) => `<button data-act="filter" data-f="${k}" class="${listFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  </div>
  <div class="cards" id="olist">${filteredOrders().map(orderCard).join('') || '<div class="empty">Nic tu není.</div>'}</div>`;
};

pages.o = ([id]) => {
  const o = Store.order(id); if (!o) return `${back('#/objednavky')}<div class="empty">Objednávka nenalezena.</div>`;
  const act = {
    kontrola: `<a class="btn full" href="#/kontrola/${o.id}/${Math.max(0, o.items.findIndex(i => !i.approved))}">Zkontrolovat fotky</a>`,
    tisk: `<a class="btn full" href="#/tiskarna">Otevřít tiskárnu</a>`,
    tiskne: `<a class="btn full" href="#/tiskarna">Sledovat tisk</a>`,
    baleni: `<a class="btn full" href="#/baleni/${o.id}">Zabalit</a>`,
    odeslano: o.tracking ? `<div class="sub">Sledovací číslo: <b style="color:#fff">${esc(o.tracking)}</b></div>` : '',
  }[o.status];
  return `
  ${back('#/objednavky', 'Objednávky')}
  ${pageHead(`#${esc(o.number)}`, statusChip(o.status), `${fmtDate(o.createdAt)}${o.test ? ' · testovací' : ''}`)}
  <div class="layout">
    <div class="col">
      ${stepsBar(o.status)}
      ${act}
      <span class="label">Položky</span>
      ${o.items.map((it, i) => {
        const tc = checkText(it.text); const qcOk = it.photos.every(p => p.qc?.ok);
        return `<a class="card tight hover" href="#/kontrola/${o.id}/${i}">
          <div class="row">${thumb(it.photos[0], 88)}
            <div class="grow col" style="gap:4px"><b>${esc(it.product)}${it.qty > 1 ? ' ×' + it.qty : ''}</b>
              <div class="sub">${it.variant ? esc(it.variant) + ' · ' : ''}${it.text ? `Text: „${esc(it.text)}“` : 'Bez textu'}${it.note ? ' · ' + esc(it.note) : ''}</div>
              <div class="row" style="gap:6px;flex-wrap:wrap">
                ${it.approved ? chip('schváleno', 'on') : (qcOk && tc.ok ? chip('fotka OK') : chip('problém', 'warn'))}
                ${it.printed ? chip(`vytištěno ${it.printed}/${it.qty}`) : ''}
              </div></div></div></a>`;
      }).join('')}
      ${o.gift ? `<div class="card tight"><b>Dárkové balení</b><div class="sub">krabice, stuha, kartička</div></div>` : ''}
      ${o.note ? `<div class="card tight"><span class="label">Poznámka</span><div>${esc(o.note)}</div></div>` : ''}
    </div>
    <div class="col">
      <div class="card">
        <span class="label">Zákazník</span>
        <div><b>${esc(o.customer.name)}</b><div class="sub">${esc(o.customer.email)}${o.customer.phone ? ' · ' + esc(o.customer.phone) : ''}</div></div>
        <div><b>${esc(o.shipping.method)}</b><div class="sub">${esc(o.shipping.point || o.shipping.address || '—')}</div></div>
        ${o.total ? `<div class="row between"><span class="sub">Celkem</span><b>${kc(o.total)}</b></div>` : ''}
      </div>
      <div class="card tight"><span class="label">3D modely k tisku</span>
        ${o.items.map((it, i) => `<div class="listrow"><span class="small">${esc(it.product)}${it.qty > 1 ? ' ×' + it.qty : ''}<br><span class="sub small">${esc(lithoSpec(it.product).label)}</span></span><button class="btn sm" data-act="stl" data-id="${o.id}" data-i="${i}" ${it.photos[0]?.src ? '' : 'disabled'}>STL</button></div>`).join('')}
      </div>
      <div class="card tight"><span class="label">Historie</span>${o.log.slice().reverse().map(l => `<div class="listrow"><span class="small">${esc(l.m)}</span><span class="sub small">${fmtDate(l.t)}</span></div>`).join('')}</div>
      <div class="grid2">
        <button class="btn ghost" data-act="sheet" data-id="${o.id}">Výrobní list</button>
        <button class="btn danger" data-act="delorder" data-id="${o.id}">Smazat</button>
      </div>
      ${o.status !== 'kontrola' && o.status !== 'odeslano' ? `<button class="btn ghost sm" data-act="stepback" data-id="${o.id}">↩ Vrátit o krok zpět</button>` : ''}
    </div>
  </div>`;
};

pages.kontrola = ([id, idx]) => {
  const o = Store.order(id); if (!o) return back('#/objednavky');
  const i = Number(idx) || 0; const it = o.items[i]; if (!it) return back(`#/o/${id}`);
  const ph = it.photos[0]; const qc = ph?.qc; const tc = checkText(it.text);
  const allOk = (qc?.ok ?? false) && tc.ok;
  return `
  ${back(`#/o/${o.id}`, `#${o.number}`)}
  ${pageHead('Kontrola fotky', `<span class="sub">položka ${i + 1}/${o.items.length}</span>`)}
  <div class="layout">
    <div class="col">
      <div class="ph photo-big">${ph?.src ? `<a href="${ph.url || ph.src}" target="_blank" rel="noopener"><img src="${ph.src}" alt=""></a>` : ICON.photo}</div>
      ${ph?.url ? `<a class="btn ghost sm" href="${esc(ph.url)}" target="_blank" rel="noopener">Otevřít originál fotky (${ph.w ? `${ph.w}×${ph.h}px` : 'ze Shopify'})</a>` : ''}
      ${it.note ? `<div class="card tight"><span class="label">Další údaje</span><div class="sub">${esc(it.note)}</div></div>` : ''}
      <div class="card tight"><span class="label">3D tisk</span><div class="sub">${esc(lithoSpec(it.product).label)}</div>
        <button class="btn" data-act="stl" data-id="${o.id}" data-i="${i}" ${ph?.src ? '' : 'disabled'}>Vytvořit 3D model (STL)</button></div>
      ${o.items.length > 1 ? `<div class="row between">${i > 0 ? `<a class="back" href="#/kontrola/${o.id}/${i - 1}">← Předchozí</a>` : '<span></span>'}${i < o.items.length - 1 ? `<a class="back" href="#/kontrola/${o.id}/${i + 1}">Další →</a>` : ''}</div>` : ''}
    </div>
    <div class="col">
      <div class="card">
        <div class="row between"><span class="label">${esc(it.product)}</span>${allOk ? chip('vše OK', 'on') : chip('problém', 'warn')}</div>
        ${(qc?.checks || []).map(c => `<div class="qc"><span class="dot ${c.ok ? '' : 'bad'}">${c.ok ? '✓' : '!'}</span><div class="grow"><b>${c.label}</b><div class="sub ${c.ok ? '' : 'bad-t'}">${esc(c.value)}${c.ok ? '' : ' – ' + esc(c.hint)}</div></div></div>`).join('') || '<div class="sub">Chybí fotka</div>'}
        <div class="qc"><span class="dot ${tc.ok ? '' : 'bad'}">${tc.ok ? '✓' : '!'}</span><div class="grow"><b>Text${it.text ? ` „${esc(it.text)}“` : ''}</b><div class="sub ${tc.ok ? '' : 'bad-t'}">${esc(tc.value)}</div></div></div>
        ${qc ? `<div class="sub small">kontrast ${qc.metrics.std} · ostrost ${qc.metrics.lap} · jas ${qc.metrics.mean}</div>` : ''}
      </div>
      <label class="field">Upravit text (max ${TEXT_MAX} znaků)<input id="ktext" maxlength="40" value="${esc(it.text)}"></label>
      ${it.approved ? `<div class="banner">Tahle položka je schválená.</div>` : ''}
      <button class="btn full" data-act="approve" data-id="${o.id}" data-i="${i}" ${it.approved ? 'disabled' : ''}>${allOk ? 'Schválit k tisku' : 'Přesto schválit'}</button>
      <div class="grid2">
        <button class="btn ghost" data-act="mailphoto" data-id="${o.id}" data-i="${i}">Napsat o novou fotku</button>
        <label class="btn ghost">Nahrát jinou<input type="file" accept="image/*" hidden data-act="replacephoto" data-id="${o.id}" data-i="${i}"></label>
      </div>
    </div>
  </div>`;
};

pages.tiskarna = () => {
  const p = Store.state.printer; const pg = printerProgress(p); const q = printQueue();
  const s = Store.state.settings; const stats = p.stats || {};
  const kwhNow = pg ? pg.elapsedMin / 60 * s.watts / 1000 : 0;
  return `
  ${pageHead('Tiskárna', chip(pg ? 'Tiskne' : 'Volná', pg ? 'on' : ''))}
  <div class="banner">Simulace – skutečná A1 zatím není připojená.</div>
  <div class="layout">
    <div class="col">
      <div class="card">
        <span class="label">Bambu Lab A1</span>
        ${pg ? `
          <div class="row between"><b>#${esc(p.number)} · ${esc(p.product)}</b><span class="big" data-live="pct">${Math.floor(pg.frac * 100)} %</span></div>
          <div class="bar"><div data-live="bar" style="width:${pg.frac * 100}%"></div></div>
          <div class="grid3">
            <div><div class="label">Vrstva</div><b data-live="layer">${pg.layer}/${p.layers}</b></div>
            <div><div class="label">Zbývá</div><b data-live="left">${fmtDur(pg.leftMin)}</b></div>
            <div><div class="label">Hotovo</div><b data-live="etat">${fmtTime(pg.eta)}</b></div>
          </div>
          <div class="sub" data-live="kwh">Spotřeba zatím ${nf(kwhNow, 3)} kWh ≈ ${nf(kwhNow * s.kwhPrice, 2)} Kč · rychlost simulace ×${p.speed}</div>
          <button class="btn danger" data-act="cancelprint">Zrušit tisk</button>`
        : `<div class="sub">Tiskárna je volná.${p.last ? ` Poslední tisk #${esc(p.last.number)} (${esc(p.last.product)}) v ${fmtTime(p.last.at)} – ${nf(p.last.grams)} g, ${nf(p.last.kwh, 2)} kWh.` : ''}</div>`}
      </div>
      <div class="card tight">
        <span class="label">Celkem vytištěno</span>
        <div class="grid3"><div><b>${stats.prints || 0}</b><div class="sub">tisků</div></div><div><b>${nf(stats.grams || 0)} g</b><div class="sub">filamentu</div></div><div><b>${nf((stats.kwh || 0) * s.kwhPrice, 2)} Kč</b><div class="sub">${nf(stats.kwh || 0, 2)} kWh</div></div></div>
      </div>
    </div>
    <div class="col">
      <div class="row between"><h2>Fronta (${q.length})</h2>
        <select id="simspeed" class="chip" style="background:transparent;height:32px" title="Rychlost simulace">
          ${[1, 60, 600].map(v => `<option value="${v}" ${Number(s.simSpeed) === v ? 'selected' : ''}>×${v}${v === 1 ? ' reálně' : ''}</option>`).join('')}
        </select></div>
      ${q.map(x => `<div class="card tight"><div class="row">${thumb(x.it.photos[0], 48)}
          <div class="grow"><b>#${esc(x.order.number)} · ${esc(x.it.product)}</b><div class="sub">${fmtDur(prod(x.it.product).minutes)} · ${prod(x.it.product).grams} g · ≈ ${nf(prod(x.it.product).minutes / 60 * s.watts / 1000 * s.kwhPrice, 2)} Kč</div></div>
          <button class="btn sm" data-act="startprint" data-id="${x.order.id}" data-i="${x.i}" ${pg ? 'disabled' : ''}>Tisk</button></div></div>`).join('')
        || '<div class="empty">Fronta je prázdná. Schval fotku u objednávky a objeví se tu.</div>'}
    </div>
  </div>`;
};

pages.baleni = ([id]) => {
  const o = Store.order(id); if (!o) return back('#/objednavky');
  const need = packingNeeds(o); const inv = Store.state.inventory;
  const items = [
    ...o.items.map((it, i) => ({ key: 'item' + i, label: `${it.product}${it.qty > 1 ? ' ×' + it.qty : ''} – zkontrolovat proti světlu` })),
    ...Object.entries(need).map(([k, n]) => ({ key: k, label: `${inv.find(x => x.id === k)?.name || k} ×${n}` })),
    { key: 'label', label: `Štítek ${o.shipping.method} nalepený` },
  ];
  const packed = o.packed || {};
  const done = items.every(x => packed[x.key]);
  const short = Object.entries(need).filter(([k, n]) => (inv.find(x => x.id === k)?.qty ?? 0) < n);
  return `
  ${back(`#/o/${o.id}`, `#${o.number}`)}
  ${pageHead(`Balení #${esc(o.number)}`)}
  ${stepsBar(o.status)}
  <div class="layout">
    <div class="col">
      ${short.length ? `<div class="card warn tight"><b style="color:var(--warn)">Chybí na skladě</b>${short.map(([k, n]) => `<div class="sub">${esc(inv.find(x => x.id === k)?.name || k)}: potřeba ${n}</div>`).join('')}</div>` : ''}
      <div class="card">
        <span class="label">Do krabice</span>
        ${items.map(x => `<label class="check ${packed[x.key] ? 'done' : ''}"><input type="checkbox" data-act="pack" data-id="${o.id}" data-k="${x.key}" ${packed[x.key] ? 'checked' : ''} ${o.packedAt ? 'disabled' : ''}><span>${esc(x.label)}</span></label>`).join('')}
      </div>
      ${o.status === 'odeslano' ? `<div class="banner">Odesláno ${o.shippedAt ? fmtDate(o.shippedAt) : ''}${o.tracking ? ' · ' + esc(o.tracking) : ''}</div>` : o.packedAt ? `
        <label class="field">Sledovací číslo (nepovinné)<input id="tracking" placeholder="Z 123 4567 890" value="${esc(o.tracking || '')}"></label>
        <button class="btn full" data-act="ship" data-id="${o.id}">Odeslat zákazníkovi</button>`
        : `<button class="btn full" data-act="packed" data-id="${o.id}" ${done ? '' : 'disabled'}>Zabaleno – odečíst ze skladu</button>`}
    </div>
    <div class="col">
      ${o.gift ? `<div class="card"><span class="label">Kartička k dárkovému balení</span>
        ${cardPreview(o)}
        <label class="field">Text přání (od zákazníka)<textarea data-act="giftmsg" data-id="${o.id}" maxlength="${GIFT_MAX}" placeholder="Zákazník nenapsal přání – karta bude jen s podpisem Layvia">${esc(o.giftMessage || '')}</textarea></label>
        <button class="btn ghost" data-act="printcard" data-id="${o.id}">Vytisknout kartičku</button></div>` : ''}
      <div class="card">
        <span class="label">Doprava</span>
        <div><b>${esc(o.shipping.method)}</b><div class="sub">${esc(o.shipping.point || o.shipping.address)}</div></div>
        <div class="sub">Štítek zatím tiskni v administraci ${o.shipping.method === 'PPL' ? 'PPL' : 'Zásilkovny (client.packeta.com)'}.</div>
      </div>
      <button class="btn ghost full" data-act="sheet" data-id="${o.id}">Výrobní list (jen pro tebe, nedává se do krabice)</button>
    </div>
  </div>`;
};

pages.sklad = () => {
  const inv = Store.state.inventory;
  return `
  ${pageHead('Sklad', `<button class="iconbtn solid" data-act="additem" aria-label="Přidat" title="Přidat položku">${ICON.plus}</button>`)}
  <div class="cards">
  ${inv.map(i => {
    const pct = Math.min(100, i.qty / Math.max(1, i.min * 3) * 100); const low = i.qty <= i.min;
    const step = i.unit === 'g' ? 100 : 1;
    return `<div class="card tight ${low ? 'warn' : ''}">
      <div class="row between"><b>${esc(i.name)}</b>${low ? chip('dochází', 'warn') : ''}</div>
      <div class="bar ${low ? 'warn' : ''}"><div style="width:${pct}%"></div></div>
      <div class="row between">
        <span class="sub">min. ${nf(i.min)} ${esc(i.unit)}</span>
        <div class="qty"><button data-act="qty" data-id="${i.id}" data-d="${-step}">−</button><b>${nf(i.qty)} ${esc(i.unit)}</b><button data-act="qty" data-id="${i.id}" data-d="${step}">+</button></div>
      </div>
      <div class="row" style="gap:8px"><button class="btn ghost sm" data-act="edititem" data-id="${i.id}">Upravit</button></div>
    </div>`;
  }).join('')}
  </div>
  <div class="sub small">Při „Zabaleno“ se odečtou díly, po dokončení tisku filament.</div>`;
};

pages.nastaveni = () => {
  const s = Store.state.settings; const P = s.products || DEFAULT_PRODUCTS;
  return `
  <span class="mob-only">${back('#/prehled', 'Přehled')}</span>
  ${pageHead('Nastavení')}
  <div class="layout even">
    <div class="col">
      <div class="card">
        <span class="label">Elektřina</span>
        <div class="grid2">
          <label class="field">Cena za kWh (Kč)<input type="number" step="0.1" data-set="kwhPrice" value="${s.kwhPrice}"></label>
          <label class="field">Příkon tiskárny (W)<input type="number" data-set="watts" value="${s.watts}"></label>
        </div>
        <div class="sub small">A1 bere při tisku PLA průměrně ~95 W. Přesně to změříš chytrou zásuvkou (např. Tapo P110).</div>
      </div>
      <div class="card">
        <span class="label">Data</span>
        <div class="sub">Všechno je uložené v tomhle prohlížeči na tomhle zařízení. Počítač a mobil mají každý svoje data – přenášíš je zálohou (stáhnout → nahrát).${s.lastBackup ? ` Poslední záloha: ${fmtDate(s.lastBackup)}.` : ''}</div>
        <button class="btn ghost" data-act="export">Stáhnout zálohu (JSON)</button>
        <label class="btn ghost">Nahrát zálohu<input type="file" accept="application/json,.json" hidden data-act="import"></label>
        <button class="btn ghost" data-act="cleartest">Smazat testovací objednávky</button>
        <button class="btn danger" data-act="reset">Smazat vše a začít znovu</button>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <span class="label">3D litofanie</span>
        <div class="grid3">
          <label class="field">nejtenčí (mm)<input type="number" step="0.1" data-litho="tmin" value="${lithoCfg().tmin}"></label>
          <label class="field">nejtlustší (mm)<input type="number" step="0.1" data-litho="tmax" value="${lithoCfg().tmax}"></label>
          <label class="field">okraj desky (mm)<input type="number" step="0.5" data-litho="border" value="${lithoCfg().border}"></label>
        </div>
        ${Object.entries(lithoCfg().plates).map(([k, v]) => `<div class="grid3"><div class="field">Deska ${esc(k)}<span class="sub small" style="padding-top:14px">šířka × výška</span></div>
          <label class="field">šířka (mm)<input type="number" step="0.5" data-litho="plates.${esc(k)}.w" value="${v.w}"></label>
          <label class="field">výška (mm)<input type="number" step="0.5" data-litho="plates.${esc(k)}.h" value="${v.h}"></label></div>`).join('')}
        <div class="grid3"><div class="field">Klíčenka<span class="sub small" style="padding-top:14px">bez očka</span></div>
          <label class="field">šířka (mm)<input type="number" step="0.5" data-litho="key.w" value="${lithoCfg().key.w}"></label>
          <label class="field">výška (mm)<input type="number" step="0.5" data-litho="key.h" value="${lithoCfg().key.h}"></label></div>
        <div class="sub small">Po prvních tiscích dolaď tloušťky: když je fotka proti světlu moc tmavá, zmenši „nejtlustší“; když je vybledlá, zvětši ji.</div>
      </div>
      <div class="card">
        <span class="label">Produkty – spotřeba na 1 kus</span>
        ${Object.entries(P).map(([k, v]) => `<div class="col" style="gap:6px"><b>${esc(k)}</b><div class="grid3">
          <label class="field">gramy<input type="number" data-prod="${esc(k)}" data-f="grams" value="${v.grams}"></label>
          <label class="field">minuty<input type="number" data-prod="${esc(k)}" data-f="minutes" value="${v.minutes}"></label>
          <label class="field">vrstvy<input type="number" data-prod="${esc(k)}" data-f="layers" value="${v.layers}"></label></div></div>`).join('')}
        <div class="sub small">Hodnoty jsou odhad – po prvních tiscích je přepiš podle Bambu Studia.</div>
      </div>
      <div class="card">
        <div class="row between"><span class="label">Shopify</span>${!shopReady() ? chip('nepřipojeno') : shopSync.err ? chip('chyba', 'warn') : shopSync.at ? chip('připojeno', 'on') : chip('čeká')}</div>
        <label class="field">Adresa mostu (Cloudflare Worker)<input data-sets="shopifyUrl" value="${esc(s.shopifyUrl || '')}" placeholder="https://layvia-most.tvojejmeno.workers.dev"></label>
        <label class="field">Klíč appky (APP_KEY)<input type="password" data-sets="shopifyKey" value="${esc(s.shopifyKey || '')}" autocomplete="off"></label>
        ${shopSync.err ? `<div class="sub bad-t">${esc(shopSync.err)}</div>` : shopSync.at ? `<div class="sub">Naposledy zkontrolováno ${fmtTime(shopSync.at)} · appka se ptá každou minutu, když je otevřená.</div>` : ''}
        <button class="btn ghost" data-act="shopsync">Zkontrolovat nové objednávky</button>
      </div>
      <div class="card">
        <span class="label">Tiskárna</span>
        <div class="listrow"><span>Bambu A1</span>${chip('simulace')}</div>
      </div>
    </div>
  </div>
  <div class="sub small" style="text-align:center">Layvia Dílna · v1.4</div>`;
};

const newDraft = () => ({ number: '', test: true, giftMessage: '', name: '', email: '', phone: '', method: 'Zásilkovna', point: '', address: '', gift: false, note: '', total: '', items: [{ product: 'Classic', qty: 1, text: '', photos: [] }] });
let draft = newDraft();
pages.nova = () => `
  ${back('#/objednavky', 'Objednávky')}
  ${pageHead('Nová objednávka', `<button class="btn desk-only" data-act="create">Vytvořit objednávku</button>`)}
  <div class="banner">Povinné je jen <b style="color:#fff">jméno</b> a <b style="color:#fff">fotka</b> u každé položky. Zbytek můžeš u testu nechat prázdný. Pak klikni na <b style="color:#fff">Vytvořit objednávku</b> – objednávka se objeví ve stavu Ke kontrole.</div>
  <div class="layout">
    <div class="col">
      ${draft.items.map((it, i) => `<div class="card">
        <div class="row between"><span class="label">Položka ${i + 1}</span>${draft.items.length > 1 ? `<button class="btn ghost sm" data-act="dremove" data-i="${i}">Odebrat</button>` : ''}</div>
        <div class="grid2">
          <label class="field">Produkt<select data-di="${i}" data-f="product">${Object.keys(Store.state.settings.products || DEFAULT_PRODUCTS).map(p => `<option ${it.product === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
          <label class="field">Kusů<input type="number" min="1" data-di="${i}" data-f="qty" value="${it.qty}"></label>
        </div>
        <label class="field">Text na výrobku (nepovinné, max ${TEXT_MAX})<input data-di="${i}" data-f="text" value="${esc(it.text)}" placeholder="Mámě ♥"></label>
        <div class="row">${thumb(it.photos[0], 88)}<label class="btn ${it.photos[0] ? 'ghost' : ''} grow">${it.photos[0] ? 'Změnit fotku' : 'Nahrát fotku *'}<input type="file" accept="image/*" hidden data-act="dphoto" data-i="${i}"></label></div>
        ${it.photos[0] ? `<div class="sub small">${it.photos[0].w}×${it.photos[0].h}px · kontrola: ${it.photos[0].qc.ok ? 'OK' : 'najde problém'}</div>` : ''}
      </div>`).join('')}
      <button class="btn ghost" data-act="dadd">+ Další položka</button>
    </div>
    <div class="col">
      <div class="card">
        <span class="label">Objednávka</span>
        <label class="field">Číslo ze Shopify (prázdné = testovací)<input data-d="number" value="${esc(draft.number)}" placeholder="např. 1001"></label>
        <label class="field">Jméno *<input data-d="name" value="${esc(draft.name)}" placeholder="Jana Nováková"></label>
        <label class="field">E-mail<input type="email" data-d="email" value="${esc(draft.email)}" placeholder="jana@seznam.cz"></label>
        <label class="field">Telefon<input type="tel" data-d="phone" value="${esc(draft.phone)}"></label>
      </div>
      <div class="card">
        <span class="label">Doprava</span>
        <div class="filters">${['Zásilkovna', 'PPL'].map(m => `<button data-act="dmethod" data-m="${m}" class="${draft.method === m ? 'on' : ''}">${m}</button>`).join('')}</div>
        ${draft.method === 'Zásilkovna'
          ? `<label class="field">Výdejní místo<input data-d="point" value="${esc(draft.point)}" placeholder="Z-BOX Nový Bydžov"></label>`
          : `<label class="field">Adresa<input data-d="address" value="${esc(draft.address)}" placeholder="Ulice 1, 500 02 Město"></label>`}
        <label class="check"><input type="checkbox" data-d="gift" ${draft.gift ? 'checked' : ''}><span>Dárkové balení (krabice + kartička s přáním)</span></label>
        ${draft.gift ? `<label class="field">Text přání na kartičku<textarea data-d="giftMessage" maxlength="${GIFT_MAX}" placeholder="Mami, děkuju za všechno ♥">${esc(draft.giftMessage)}</textarea></label>` : ''}
        <label class="field">Celkem (Kč, nepovinné)<input type="number" data-d="total" value="${esc(draft.total)}"></label>
        <label class="field">Poznámka<textarea data-d="note">${esc(draft.note)}</textarea></label>
      </div>
      <button class="btn full" data-act="create">Vytvořit objednávku</button>
    </div>
  </div>`;

/* ============================== ROUTER ============================== */
const TABS = [['prehled', 'Přehled', ICON.home], ['objednavky', 'Objednávky', ICON.list], ['tiskarna', 'Tiskárna', ICON.printer], ['sklad', 'Sklad', ICON.box], ['nastaveni', 'Nastavení', ICON.gear, 'desk-only']];
const TAB_OF = { prehled: 'prehled', nastaveni: 'nastaveni', objednavky: 'objednavky', o: 'objednavky', kontrola: 'objednavky', nova: 'objednavky', baleni: 'objednavky', tiskarna: 'tiskarna', sklad: 'sklad' };
const FORM_PAGES = new Set(['nova', 'nastaveni']);

function parseRoute() {
  const h = location.hash.replace(/^#\/?/, '') || 'prehled';
  const [path, qs] = h.split('?');
  const [name, ...args] = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  return { name: pages[name] ? name : 'prehled', args, params };
}
let lastRouteKey = '';
function render(force = false) {
  const r = parseRoute();
  const key = location.hash;
  // na stránkách s formulářem nepřekreslovat při změně dat (aby se nesmazalo psaní)
  if (!force && key === lastRouteKey && FORM_PAGES.has(r.name)) return;
  const scroll = key === lastRouteKey ? window.scrollY : 0;
  lastRouteKey = key;
  if (!Store.ready) { app.innerHTML = '<div class="empty">Načítám…</div>'; return; }
  app.innerHTML = r.name === 'objednavky' ? pages.objednavky(r.params) : pages[r.name](r.args.length ? r.args : r.params);
  const tab = TAB_OF[r.name];
  $('#tabbar').innerHTML = `<div class="brand desk-only">Layvia <span>Dílna</span></div>`
    + TABS.map(([k, l, ic, cls = '']) => `<a href="#/${k}" class="${tab === k ? 'on' : ''} ${cls}">${ic}<span>${l}</span></a>`).join('')
    + `<a href="#/nova" class="btn desk-only side-new">${ICON.plus}<span>Nová objednávka</span></a>`;
  window.scrollTo(0, scroll);
  const q = $('#q'); if (q && document.activeElement !== q && listQuery) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
window.addEventListener('hashchange', () => render(true));

// klávesové zkratky na počítači: N = nová objednávka, / = hledat, 1–4 = záložky
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if ($('#modal')) return;
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.key === 'n' || e.key === 'N') { location.hash = '#/nova'; e.preventDefault(); }
  else if (e.key === '/') { if (parseRoute().name !== 'objednavky') location.hash = '#/objednavky'; setTimeout(() => $('#q')?.focus(), 50); e.preventDefault(); }
  else if (/^[1-4]$/.test(e.key)) location.hash = '#/' + TABS[Number(e.key) - 1][0];
});

// živé překreslení průběhu tisku bez překreslení celé stránky
setInterval(() => {
  const pg = printerProgress();
  if (!pg) return;
  if (pg.frac >= 1) { finishPrintIfDone(); return; }
  const p = Store.state.printer; const s = Store.state.settings;
  const set = (k, v) => $$(`[data-live="${k}"]`).forEach(el => { if (k === 'bar') el.style.width = v; else el.textContent = v; });
  set('pct', `${Math.floor(pg.frac * 100)} %`); set('bar', `${pg.frac * 100}%`);
  set('layer', `${pg.layer}/${p.layers}`); set('left', fmtDur(pg.leftMin)); set('etat', fmtTime(pg.eta));
  set('eta', `hotovo v ${fmtTime(pg.eta)} · zbývá ${fmtDur(pg.leftMin)}`);
  const kwh = pg.elapsedMin / 60 * s.watts / 1000;
  set('kwh', `Spotřeba zatím ${nf(kwh, 3)} kWh ≈ ${nf(kwh * s.kwhPrice, 2)} Kč · rychlost simulace ×${p.speed}`);
}, 1000);

/* ============================== TISK PAPÍRŮ ============================== */
function printHTML(html) { $('#print').innerHTML = html; setTimeout(() => window.print(), 150); }
function productionSheet(o) {
  const box = t => `<span class="p-box"></span>${t}`;
  return `<div class="p-page p-sheet">
    <div class="p-head"><div><div class="p-brand">LAYVIA · VÝROBNÍ LIST</div><h2>#${esc(o.number)}</h2><div class="p-muted">${fmtDate(o.createdAt)}</div></div>
      <div style="text-align:right"><b>${esc(o.customer.name)}</b><br>${esc(o.shipping.method)}<br><span class="p-muted">${esc(o.shipping.point || o.shipping.address)}</span></div></div>
    ${o.items.map(it => `<div class="p-item">${it.photos[0] ? `<img src="${it.photos[0].src}">` : ''}<div>
      <h3>${esc(it.product)} × ${it.qty}</h3>
      <div>Text na výrobku: <b>${esc(it.text || '—')}</b></div>
      <div class="p-muted">Filament ${prod(it.product).grams * it.qty} g · tisk ${fmtDur(prod(it.product).minutes * it.qty)} · fotka ${it.photos[0] ? `${it.photos[0].w}×${it.photos[0].h}px` : '—'}</div></div></div>`).join('')}
    ${o.gift ? `<div class="p-item" style="display:block"><b>Dárkové balení</b> – krabice, stuha, kartička${o.giftMessage ? `<div class="p-muted" style="margin-top:4px">Přání: „${esc(o.giftMessage)}“</div>` : ''}</div>` : ''}
    ${o.note ? `<div class="p-item" style="display:block"><b>Poznámka:</b> ${esc(o.note)}</div>` : ''}
    <div class="p-checks">${box('vytištěno')}${box('zkontrolováno proti světlu')}${box('zabaleno')}${box('odesláno')}</div>
    <div class="p-foot">Interní papír pro dílnu – do zásilky se nevkládá.</div></div>`;
}
const GIFT_MAX = 160;
function cardInner(o) {
  const msg = (o.giftMessage || '').trim();
  return `<div class="gc-top">LAYVIA</div>
    <div class="gc-msg ${msg.length > 90 ? 'long' : ''}">${msg ? esc(msg).replace(/\n/g, '<br>') : 'Malý dárek<br>s velkou vzpomínkou.'}</div>
    <div class="gc-line"></div>
    <div class="gc-foot">vyrobeno ručně v Česku</div>`;
}
const cardPreview = o => `<div class="gc gc-preview">${cardInner(o)}</div>`;
function giftCard(o) {
  // A6 karta (148 × 105 mm) uprostřed A4 s ořezovými značkami
  return `<div class="p-page p-cardpage"><div class="gc-wrap"><i class="cm tl"></i><i class="cm tr"></i><i class="cm bl"></i><i class="cm br"></i>
    <div class="gc">${cardInner(o)}</div></div>
    <div class="p-foot">Vytiskni na tvrdší papír (200–300 g/m²), měřítko 100 %, a ořízni podle značek.</div></div>`;
}
function mailPhotoText(o, i) {
  const it = o.items[i]; const qc = it.photos[0]?.qc; const tc = checkText(it.text);
  const reasons = [...(qc?.checks || []).filter(c => !c.ok).map(c => '• ' + c.hint), ...(!tc.ok ? [`• Text „${it.text}“: ${tc.value}`] : [])];
  return {
    to: o.customer.email,
    subject: `Layvia – objednávka #${o.number}: prosíme o jinou fotku`,
    body: `Dobrý den,\n\nděkujeme za objednávku #${o.number}. Než začneme vyrábět, potřebujeme od Vás prosím jinou fotku k produktu ${it.product}:\n\n${reasons.join('\n') || '• Fotka není pro tisk vhodná'}\n\nStačí odpovědět na tento e-mail a fotku přiložit – ideálně originál z telefonu, ne snímek z Messengeru nebo Instagramu (ty bývají zmenšené).\n\nDěkujeme,\nOndřej z Layvia`,
  };
}
function openModal(html) {
  closeModal();
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'modal';
  m.innerHTML = `<div class="modal-box card">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(m);
}
function closeModal() { $('#modal')?.remove(); }
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); }
  catch { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  toast('Zkopírováno');
}

/* ============================== UDÁLOSTI ============================== */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || el.matches('input[type=file],input[type=checkbox]')) return;
  const a = el.dataset.act; const id = el.dataset.id; const o = id && Store.order(id);
  try {
    switch (a) {
      case 'filter': listFilter = el.dataset.f; render(true); break;
      case 'cleartest': {
        const t = Store.state.orders.filter(x => x.test);
        if (!t.length) { toast('Žádné testovací objednávky'); break; }
        if (!confirm(`Smazat ${t.length} testovacích objednávek?`)) break;
        if (Store.state.printer.status === 'printing' && t.some(x => x.id === Store.state.printer.orderId)) await Store.saveMeta('printer', { ...clone(DEFAULT_PRINTER), stats: Store.state.printer.stats });
        Store.state.orders = Store.state.orders.filter(x => !x.test); await Store.persist(); Store.emit(); toast('Smazáno'); break;
      }
      case 'delorder': if (confirm(`Smazat objednávku #${o.number}?`)) { await Store.deleteOrder(id); location.hash = '#/objednavky'; } break;
      case 'stepback': {
        const prev = { tisk: 'kontrola', tiskne: 'tisk', baleni: 'tisk' }[o.status];
        if (!prev) break;
        if (o.status === 'tiskne') await cancelPrint();
        o.status = prev; if (prev === 'kontrola') o.items.forEach(i => i.approved = false);
        if (prev === 'tisk') o.items.forEach(i => i.printed = 0);
        o.log.push({ t: Date.now(), m: `Vráceno do stavu ${STATUS_LABEL[prev]}` }); await Store.saveOrder(o); break;
      }
      case 'approve': {
        const i = Number(el.dataset.i); const it = o.items[i];
        const t = $('#ktext')?.value.trim() ?? it.text;
        if (!checkText(t).ok && !confirm('Text nesplňuje pravidla. Přesto schválit?')) break;
        it.text = t; it.approved = true;
        o.log.push({ t: Date.now(), m: `Fotka schválena: ${it.product}` });
        const next = o.items.findIndex(x => !x.approved);
        if (next < 0) { o.status = 'tisk'; o.log.push({ t: Date.now(), m: 'Vše schváleno → K tisku' }); }
        await Store.saveOrder(o);
        toast(next < 0 ? 'Schváleno → jde do tisku' : 'Schváleno');
        location.hash = next < 0 ? `#/o/${o.id}` : `#/kontrola/${o.id}/${next}`;
        break;
      }
      case 'startprint': await startPrint(id, Number(el.dataset.i)); break;
      case 'cancelprint': if (confirm('Zrušit tisk?')) await cancelPrint(); break;
      case 'packed': {
        const need = packingNeeds(o); const delta = {};
        for (const [k, n] of Object.entries(need)) delta[k] = -n;
        await adjustStock(delta);
        o.packedAt = Date.now(); o.log.push({ t: Date.now(), m: 'Zabaleno, odečteno ze skladu' });
        await Store.saveOrder(o); toast('Zabaleno'); break;
      }
      case 'ship': {
        o.tracking = $('#tracking')?.value.trim() || ''; o.status = 'odeslano'; o.shippedAt = Date.now();
        o.log.push({ t: Date.now(), m: `Odesláno${o.tracking ? ' · ' + o.tracking : ''}` });
        await Store.saveOrder(o); toast('Odesláno 🎉'); location.hash = `#/o/${o.id}`; break;
      }
      case 'sheet': printHTML(productionSheet(o)); break;
      case 'printcard': printHTML(giftCard(o)); break;
      case 'mailphoto': {
        const m = mailPhotoText(o, Number(el.dataset.i)); window._mail = m;
        const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.to)}&su=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}`;
        openModal(`<div class="row between"><h2>E-mail zákazníkovi</h2><button class="iconbtn" data-close aria-label="Zavřít">✕</button></div>
          <div class="sub">Zkopíruj a pošli ze svého e-mailu (Seznam, Gmail…). Na mobilu můžeš rovnou otevřít aplikaci Mail.</div>
          <div class="field">Komu<div class="row"><input readonly value="${esc(m.to)}" class="grow"><button class="btn ghost sm" data-act="copy" data-k="to">Kopírovat</button></div></div>
          <div class="field">Předmět<div class="row"><input readonly value="${esc(m.subject)}" class="grow"><button class="btn ghost sm" data-act="copy" data-k="subject">Kopírovat</button></div></div>
          <div class="field">Text<textarea readonly rows="11">${esc(m.body)}</textarea></div>
          <button class="btn" data-act="copy" data-k="body">Kopírovat text e-mailu</button>
          <div class="grid2"><a class="btn ghost" href="mailto:${encodeURIComponent(m.to)}?subject=${encodeURIComponent(m.subject)}&body=${encodeURIComponent(m.body)}">Otevřít v aplikaci Mail</a>
          <a class="btn ghost" href="${gmail}" target="_blank" rel="noopener">Otevřít v Gmailu</a></div>`);
        break;
      }
      case 'stl': await makeSTL(o, Number(el.dataset.i)); break;
      case 'shopsync': await syncShopify(true); render(true); break;
      case 'copy': await copyText(window._mail?.[el.dataset.k] || ''); break;
      case 'qty': await adjustStock({ [id]: Number(el.dataset.d) }); break;
      case 'additem': case 'edititem': {
        const inv = clone(Store.state.inventory);
        const cur = inv.find(x => x.id === id) || { id: uid(), name: '', unit: 'ks', qty: 0, min: 1 };
        const name = prompt('Název položky', cur.name); if (name === null) break;
        if (!name.trim()) { if (a === 'edititem' && confirm('Prázdný název = smazat položku?')) { await Store.saveMeta('inventory', inv.filter(x => x.id !== id)); } break; }
        const unit = prompt('Jednotka (ks / g / m)', cur.unit) ?? cur.unit;
        const qty = Number(prompt('Množství skladem', cur.qty) ?? cur.qty);
        const min = Number(prompt('Upozornit, když klesne pod', cur.min) ?? cur.min);
        Object.assign(cur, { name: name.trim(), unit, qty: isNaN(qty) ? 0 : qty, min: isNaN(min) ? 0 : min });
        if (!inv.includes(cur) && !inv.find(x => x.id === cur.id)) inv.push(cur);
        await Store.saveMeta('inventory', inv); break;
      }
      case 'export': {
        const blob = new Blob([JSON.stringify(Store.state, null, 2)], { type: 'application/json' });
        const u = URL.createObjectURL(blob); const l = document.createElement('a');
        l.href = u; l.download = `layvia-dilna-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
        await Store.saveMeta('settings', { ...clone(Store.state.settings), lastBackup: Date.now() }); render(true); break;
      }
      case 'reset': if (confirm('Opravdu smazat VŠECHNA data? Doporučuju nejdřív stáhnout zálohu.')) await Store.resetAll(); break;
      case 'dadd': draft.items.push({ product: 'Classic', qty: 1, text: '', photos: [] }); render(true); break;
      case 'dremove': draft.items.splice(Number(el.dataset.i), 1); render(true); break;
      case 'dmethod': draft.method = el.dataset.m; render(true); break;
      case 'create': {
        if (!draft.name.trim()) return toast('Vyplň jméno');
        if (draft.items.some(i => !i.photos.length)) return toast('Nahraj fotku ke každé položce');
        const s = clone(Store.state.settings); const n = s.nextNumber || 1001;
        const real = draft.number.trim().replace(/^#/, '');
        if (real && Store.state.orders.some(x => x.number === real)) return toast(`Objednávka #${real} už existuje`);
        const ord = {
          id: uid(), number: real || `T${n}`, test: !real, createdAt: Date.now(),
          customer: { name: draft.name.trim(), email: draft.email.trim(), phone: draft.phone.trim() },
          items: draft.items.map(i => ({ product: i.product, qty: Math.max(1, Number(i.qty) || 1), text: i.text.trim(), photos: i.photos, approved: false, printed: 0 })),
          shipping: { method: draft.method, point: draft.method === 'Zásilkovna' ? draft.point.trim() : '', address: draft.method === 'PPL' ? draft.address.trim() : '' },
          total: Number(draft.total) || 0, gift: draft.gift, giftMessage: draft.gift ? draft.giftMessage.trim() : '', note: draft.note.trim(), status: 'kontrola', packed: {},
          log: [{ t: Date.now(), m: real ? 'Objednávka zadána ručně' : 'Objednávka vytvořena (test)' }],
        };
        if (!real) s.nextNumber = n + 1;
        await Store.saveOrder(ord); await Store.saveMeta('settings', s);
        draft = newDraft(); toast(`Objednávka #${ord.number} vytvořena`); location.hash = `#/o/${ord.id}`; break;
      }
    }
  } catch (err) { console.error(err); toast('Chyba: ' + (err.message || err)); }
});

document.addEventListener('change', async e => {
  const el = e.target;
  try {
    if (el.dataset.act === 'pack') {
      const o = Store.order(el.dataset.id); o.packed = { ...(o.packed || {}), [el.dataset.k]: el.checked }; await Store.saveOrder(o);
    } else if (el.dataset.act === 'dphoto' && el.files[0]) {
      toast('Kontroluju fotku…');
      draft.items[Number(el.dataset.i)].photos = [await fileToPhoto(el.files[0])]; render(true);
    } else if (el.dataset.act === 'replacephoto' && el.files[0]) {
      const o = Store.order(el.dataset.id); const it = o.items[Number(el.dataset.i)];
      toast('Kontroluju fotku…');
      it.photos = [await fileToPhoto(el.files[0])]; it.approved = false;
      o.log.push({ t: Date.now(), m: `Nová fotka nahrána: ${it.product}` });
      if (o.status !== 'kontrola' && o.status !== 'odeslano') o.status = 'kontrola';
      await Store.saveOrder(o); render(true);
    } else if (el.dataset.act === 'import' && el.files[0]) {
      const data = JSON.parse(await el.files[0].text());
      if (!Array.isArray(data.orders)) return toast('Tohle není záloha Dílny');
      if (!confirm(`Nahradit současná data zálohou (${data.orders.length} objednávek)?`)) return;
      await Store.replaceAll(data);
      toast('Záloha nahrána'); render(true);
    } else if (el.id === 'simspeed') {
      await Store.saveMeta('settings', { ...clone(Store.state.settings), simSpeed: Number(el.value) });
    } else if (el.dataset.litho) {
      const s = clone(Store.state.settings); s.litho = s.litho || {};
      const path = el.dataset.litho.split('.'); let o = s.litho;
      for (let k = 0; k < path.length - 1; k++) { o[path[k]] = o[path[k]] || {}; o = o[path[k]]; }
      o[path[path.length - 1]] = Number(el.value);
      await Store.saveMeta('settings', s); toast('Uloženo');
    } else if (el.dataset.sets) {
      await Store.saveMeta('settings', { ...clone(Store.state.settings), [el.dataset.sets]: el.value.trim() }); toast('Uloženo'); syncShopify(true);
    } else if (el.dataset.set) {
      await Store.saveMeta('settings', { ...clone(Store.state.settings), [el.dataset.set]: Number(el.value) }); toast('Uloženo');
    } else if (el.dataset.prod) {
      const s = clone(Store.state.settings); s.products = s.products || clone(DEFAULT_PRODUCTS);
      s.products[el.dataset.prod][el.dataset.f] = Number(el.value); await Store.saveMeta('settings', s); toast('Uloženo');
    } else if (el.dataset.d === 'gift') { draft.gift = el.checked; render(true); }
    else if (el.dataset.act === 'giftmsg') {
      const o = Store.order(el.dataset.id); o.giftMessage = el.value.trim(); await Store.saveOrder(o); toast('Přání uloženo');
    }
  } catch (err) { console.error(err); toast('Chyba: ' + (err.message || err)); }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'q') {
    listQuery = el.value;
    const q = listQuery.trim().toLowerCase();
    const list = sortedOrders().filter(o => listFilter === 'vse' || o.status === listFilter || (listFilter === 'tisk' && o.status === 'tiskne'))
      .filter(o => !q || `${o.number} ${o.customer.name} ${o.customer.email} ${itemsLabel(o)}`.toLowerCase().includes(q));
    $('#olist').innerHTML = list.map(orderCard).join('') || '<div class="empty">Nic tu není.</div>';
  } else if (el.dataset.act === 'giftmsg') {
    const pv = $('.gc-preview'); if (pv) pv.innerHTML = cardInner({ giftMessage: el.value });
  } else if (el.dataset.d && el.dataset.d !== 'gift') draft[el.dataset.d] = el.value;
  else if (el.dataset.di !== undefined) { const it = draft.items[Number(el.dataset.di)]; it[el.dataset.f] = el.dataset.f === 'qty' ? Number(el.value) : el.value; }
});
document.addEventListener('change', e => {
  const el = e.target; if (el.dataset.di !== undefined && el.tagName === 'SELECT') draft.items[Number(el.dataset.di)].product = el.value;
});

/* ============================== START ============================== */
Store.on(() => { render(); finishPrintIfDone(); });
render(true);
Store.init().then(() => { render(true); syncShopify(); }).catch(err => { console.error(err); app.innerHTML = `<div class="card warn">Nepodařilo se spustit: ${esc(err.message)}</div>`; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
