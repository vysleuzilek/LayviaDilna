// Layvia Dílna 2.0 – provozní appka pro květináče (počítač i mobil).
// Objednávky ze Shopify → seznam dílů k tisku → otevření hotového modelu v Bambu Studiu.
// Data se ukládají v prohlížeči (IndexedDB), přenos mezi zařízeními = záloha JSON.

/* ============================== POMOCNÉ ============================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const nf = (n, d = 0) => new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: d, minimumFractionDigits: d }).format(n || 0);
const clone = o => JSON.parse(JSON.stringify(o));
const fmtDate = ts => new Date(ts).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const ago = ts => { const m = Math.round((Date.now() - ts) / 60000); if (m < 1) return 'teď'; if (m < 60) return `před ${m} min`; const h = Math.round(m / 60); if (h < 24) return `před ${h} h`; return `před ${Math.round(h / 24)} d`; };
const fmtH = h => { if (!h) return '–'; const m = Math.round(h * 60); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`; };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

const ICON = {
  home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  list: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  printer: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 17h8M12 7v6M9 10l3 3 3-3"/></svg>',
  book: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/></svg>',
  test: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/></svg>',
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>',
  gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  plus: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a8a8a" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  bambu: '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 13h8v8H3z" opacity=".9"/></svg>',
};

/* ============================== KONSTANTY ============================== */
const STATUSES = [['tisk', 'K tisku'], ['baleni', 'K zabalení'], ['odeslano', 'Odesláno']];
const STATUS_LABEL = Object.fromEntries(STATUSES);
const STEPS = ['Tisk', 'Balení', 'Odesláno'];
const STEP_OF = { tisk: 0, baleni: 1, odeslano: 2 };
const DEFAULT_COLORS = 'Krémová=#EFE6D2\nLatte=#C8A27A\nŠalvěj=#A3B18A\nMocha=#6F4E37';
const DEFAULT_SETTINGS = { material: 'PLA', colors: DEFAULT_COLORS, modelsBase: '', nextNumber: 1001 };
const FAMILIES = [['valec', 'Válec Japandi'], ['kostka', 'Kostka Japandi'], ['truhlik', 'Truhlík Japandi'], ['zavesny', 'Závěsný Japandi'],
  ['stojan-kostka', 'Stojan pro Kostku'], ['stojan', 'Stojan na nožičkách'], ['drzak-kostka', 'Držák na zeď pro Kostku'], ['drzak', 'Držák na zeď'], ['zapich', 'Zápichy na bylinky']];
const ZAPICH_PRODUCT = 'Zápichy na bylinky';

/* ============================== DATOVÁ VRSTVA ============================== */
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
  get(k) { return new Promise((res, rej) => { const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  set(k, v) { return new Promise((res, rej) => { const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); },
};

const Store = {
  state: { orders: [], tests: {}, settings: clone(DEFAULT_SETTINGS) },
  manifest: null, manifestErr: '',
  listeners: new Set(), ready: false, bc: null,
  emit() { this.listeners.forEach(fn => fn()); },
  on(fn) { this.listeners.add(fn); },
  async init() {
    await IDB.open();
    let s = await IDB.get('state2');
    if (!s) { // první spuštění verze 2: z verze 1 převezmu jen napojení na Shopify
      const old = await IDB.get('state');
      s = { orders: [], tests: {}, settings: clone(DEFAULT_SETTINGS) };
      if (old?.settings) ['shopifyUrl', 'shopifyKey', 'shopifyCursor', 'lastBackup'].forEach(k => { if (old.settings[k] !== undefined) s.settings[k] = old.settings[k]; });
    }
    this.state = { ...this.state, ...s, settings: { ...clone(DEFAULT_SETTINGS), ...(s.settings || {}) } };
    await this.persist(false);
    try { await navigator.storage?.persist?.(); } catch { }
    await loadManifest();
    if ('BroadcastChannel' in window) {
      this.bc = new BroadcastChannel('layvia-dilna');
      this.bc.onmessage = async () => { const n = await IDB.get('state2'); if (n) { this.state = n; this.emit(); } };
    }
    this.ready = true; this.emit();
  },
  async persist(broadcast = true) { await IDB.set('state2', this.state); if (broadcast) this.bc?.postMessage('changed'); },
  order(id) { return this.state.orders.find(o => o.id === id); },
  async saveOrder(o) {
    const i = this.state.orders.findIndex(x => x.id === o.id);
    if (i >= 0) this.state.orders[i] = o; else this.state.orders.push(o);
    await this.persist(); this.emit();
  },
  async deleteOrder(id) { this.state.orders = this.state.orders.filter(o => o.id !== id); await this.persist(); this.emit(); },
  async saveMeta(key, value) { this.state[key] = value; await this.persist(); this.emit(); },
  async setSetting(k, v) { await this.saveMeta('settings', { ...clone(this.state.settings), [k]: v }); },
  async resetAll() { await IDB.set('state2', null); this.bc?.postMessage('changed'); location.reload(); },
};

/* ============================== MODELY (manifest) ============================== */
const modelsBase = () => {
  const b = (Store.state.settings.modelsBase || '').trim();
  return b ? b.replace(/\/?$/, '/') : new URL('modely/', location.href).href;
};
async function loadManifest() {
  try {
    const r = await fetch(modelsBase() + 'manifest.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`manifest.json nenalezen (${r.status})`);
    Store.manifest = await r.json(); Store.manifestErr = '';
    await IDB.set('manifest', Store.manifest);
  } catch (e) {
    Store.manifest = await IDB.get('manifest') || null;
    Store.manifestErr = e.message || 'Manifest se nenačetl';
  }
}
const M = {
  models() { return Store.manifest?.modely || []; },
  products() { return Store.manifest?.produkty || []; },
  model(soubor) { return this.models().find(m => m.soubor === soubor); },
  productNames() { return [...new Set(this.products().map(p => p.produkt))]; },
  variants(produkt) { return this.products().filter(p => p.produkt === produkt); },
  find(produkt, varianta) { return this.products().find(p => norm(p.produkt) === norm(produkt) && norm(p.varianta) === norm(varianta)); },
};
const baseName = soubor => soubor.replace(/\.stl$/i, '');
const fileUrl = soubor => modelsBase() + '3mf/' + baseName(soubor) + '.3mf';
const bambuUrl = soubor => 'bambustudio://open?file=' + encodeURIComponent(fileUrl(soubor));
// velikost z názvu souboru: valec-S-plast → S, truhlik-maly-… → Malý, zavesny-hranaty-S → Hranatý S
const SIZE_NAMES = { maly: 'Malý', velky: 'Velký', hranaty: 'Hranatý', pulkulaty: 'Půlkulatý' };
function sizeOf(soubor) {
  const fam = FAMILIES.find(([k]) => soubor.startsWith(k + '-'))?.[0]; if (!fam) return '';
  const t = baseName(soubor).slice(fam.length + 1).split('-');
  if (fam === 'zavesny') return `${SIZE_NAMES[t[0]] || t[0]} ${t[1] || ''}`.trim();
  if (fam === 'zapich') return '';
  return SIZE_NAMES[t[0]] || t[0].toUpperCase();
}
const familyOf = soubor => FAMILIES.find(([k]) => soubor.startsWith(k + '-'))?.[1] || 'Ostatní';
const hoursOf = m => { const t = String(m?.odhad_cas || ''); const h = /([\d.,]+)\s*h/.exec(t); const mi = /([\d.,]+)\s*min/.exec(t); return (h ? parseFloat(h[1].replace(',', '.')) : 0) + (mi ? parseFloat(mi[1].replace(',', '.')) / 60 : 0); };
const testOf = soubor => Store.state.tests[soubor] || {};
const realHours = soubor => Number(testOf(soubor).hours) || hoursOf(M.model(soubor));
const realGrams = soubor => Number(testOf(soubor).grams) || Number(M.model(soubor)?.odhad_gramy) || 0;

/* ============================== BARVY ============================== */
const colorList = () => (Store.state.settings.colors || DEFAULT_COLORS).split('\n').map(l => l.split('=').map(x => x.trim())).filter(([n]) => n);
const colorHex = name => colorList().find(([n]) => norm(n) === norm(name))?.[1] || '#777';
const colorDot = (name, size = 14) => name ? `<i class="cdot" style="width:${size}px;height:${size}px;background:${esc(colorHex(name))}" title="${esc(name)}"></i>` : '';

/* ============================== OBJEDNÁVKY → DÍLY ============================== */
function zapichTexts(props) {
  return props.filter(p => /z[aá]pich|n[aá]pis/i.test(p.name) && p.value.trim()).map(p => p.value.trim().slice(0, 10));
}
// z produktu + varianty + počtu kusů udělá seznam dílů k tisku
function buildItem({ product, variantTitle, qty, props = [] }) {
  const item = { id: uid(), product, variant: variantTitle || '', color: '', qty: Math.max(1, Number(qty) || 1), props, parts: [], unknown: false };
  let entry = M.find(product, variantTitle);
  if (!entry && variantTitle.includes(' / ')) { // poslední část varianty je barva
    const seg = variantTitle.split(' / ');
    const color = seg.pop();
    entry = M.find(product, seg.join(' / '));
    if (entry) { item.variant = seg.join(' / '); item.color = color; }
  }
  if (!entry && M.variants(product).length === 1) entry = M.variants(product)[0];
  if (!entry) { item.unknown = true; return item; }
  if (norm(product) === norm(ZAPICH_PRODUCT)) {
    const texts = zapichTexts(props);
    const per = entry.dily[0]?.kusu || 3;
    if (texts.length) texts.forEach(t => item.parts.push({ soubor: 'zapich-bylinky.stl', nazev: `Zápich „${t}“`, zapich: t, need: item.qty, done: 0 }));
    else item.parts.push({ soubor: 'zapich-bylinky.stl', nazev: 'Zápich bez nápisu', need: per * item.qty, done: 0 });
    return item;
  }
  item.parts = entry.dily.map(d => ({ soubor: d.soubor, nazev: d.nazev, need: (d.kusu || 1) * item.qty, done: 0 }));
  return item;
}
const orderParts = o => o.items.flatMap(it => it.parts.map(p => ({ ...p, item: it })));
const orderProgress = o => { const ps = orderParts(o); const need = ps.reduce((a, p) => a + p.need, 0); const done = ps.reduce((a, p) => a + Math.min(p.done, p.need), 0); return { need, done, frac: need ? done / need : 1 }; };
const orderHoursLeft = o => orderParts(o).reduce((a, p) => a + Math.max(0, p.need - p.done) * realHours(p.soubor), 0);
const itemLabel = it => `${it.product}${it.variant ? ' · ' + it.variant : ''}${it.qty > 1 ? ' ×' + it.qty : ''}`;
const itemsLabel = o => o.items.map(it => `${it.product.replace(' Japandi', '')}${it.variant ? ' ' + it.variant.replace(' / ', ' ') : ''}${it.qty > 1 ? ' ×' + it.qty : ''}`).join(' + ');

/* ============================== SHOPIFY (přes Cloudflare Worker) ============================== */
const shopSync = { at: 0, err: '', running: false };
const shopCfg = () => ({ url: (Store.state.settings.shopifyUrl || '').trim().replace(/\/+$/, ''), key: (Store.state.settings.shopifyKey || '').trim() });
const shopReady = () => { const c = shopCfg(); return !!(c.url && c.key); };
async function shopFetch(path) {
  const c = shopCfg();
  const r = await fetch(c.url + path, { headers: { 'X-Dilna-Key': c.key } });
  if (r.status === 401) throw new Error('Špatný klíč (APP_KEY)');
  if (!r.ok) throw new Error(`Most odpověděl ${r.status}`);
  return r;
}
function mapShopifyOrder(so) {
  const items = []; let gift = false, giftMessage = '', priority = false;
  for (const li of so.line_items) {
    const props = li.properties.filter(p => !p.name.startsWith('_') && p.value);
    if (/dárkov|darkov|gift/i.test(li.title)) { gift = true; const m = props.find(p => /přání|vzkaz|kartič|zpráv/i.test(p.name)); if (m) giftMessage = m.value; continue; }
    if (/přednost|prednost|priorit/i.test(li.title)) { priority = true; continue; }
    const msg = props.find(p => /přání|vzkaz|kartič/i.test(p.name)); if (msg) giftMessage = msg.value;
    items.push(buildItem({ product: li.title, variantTitle: li.variant_title, qty: li.quantity, props }));
  }
  const ship = so.shipping_lines[0]?.title || '';
  const method = /ppl/i.test(ship) ? 'PPL' : /z[aá]silk|packeta|z-box/i.test(ship) ? 'Zásilkovna' : (ship || 'Neuvedeno');
  const pointAttrs = so.note_attributes.filter(a => /z[aá]silk|packeta|v[yý]dej|pickup|point/i.test(a.name) && a.value && !/^\d+$/.test(a.value));
  const a = so.shipping_address;
  const addr = [a.name, a.company, a.address1, a.address2, `${a.zip} ${a.city}`.trim()].filter(Boolean).join(', ');
  const name = `${so.customer.first_name} ${so.customer.last_name}`.trim() || a.name || so.email;
  return {
    id: uid(), shopifyId: so.id, number: so.name.replace(/^#/, ''), test: so.test, createdAt: Date.parse(so.created_at) || Date.now(),
    customer: { name, email: so.email, phone: so.phone }, items, gift, giftMessage, priority,
    shipping: { method, point: pointAttrs.map(x => x.value).join(' · '), address: method === 'Zásilkovna' && pointAttrs.length ? '' : addr },
    total: Number(so.total_price) || 0, note: so.note, status: 'tisk', packed: {},
    log: [{ t: Date.now(), m: `Přišlo ze Shopify (${so.name})${so.test ? ' – testovací' : ''}` }],
  };
}
async function syncShopify(manual = false) {
  if (!shopReady() || shopSync.running) { if (manual && !shopReady()) toast('Nejdřív vyplň v Nastavení adresu mostu a klíč'); return; }
  if (!Store.manifest) { if (manual) toast('Nejdřív se musí načíst manifest modelů'); return; }
  shopSync.running = true;
  try {
    const since = Store.state.settings.shopifyCursor || 0;
    const data = await (await shopFetch(`/orders?since=${since}`)).json();
    let n = 0, cursor = since;
    for (const so of data.orders) {
      cursor = Math.max(cursor, so.receivedAt);
      if (Store.state.orders.some(o => o.shopifyId === so.id)) continue;
      await Store.saveOrder(mapShopifyOrder(so)); n++;
    }
    if (cursor !== since) await Store.setSetting('shopifyCursor', cursor);
    shopSync.at = Date.now(); shopSync.err = '';
    if (n) { toast(n === 1 ? 'Nová objednávka ze Shopify' : `${n} nových objednávek ze Shopify`); document.title = `(${n}) Layvia Dílna`; }
    else if (manual) toast('Žádné nové objednávky');
  } catch (e) { shopSync.err = e.message || 'Most není dostupný'; if (manual) toast('Shopify: ' + shopSync.err); }
  finally { shopSync.running = false; if (parseRoute().name === 'nastaveni') render(true); }
}
setInterval(() => syncShopify(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { document.title = 'Layvia Dílna'; syncShopify(); } });

/* ============================== ZÁPICHY (STL v prohlížeči) ============================== */
async function downloadZapich(text) {
  toast('Generuju zápich…');
  const { zapichSTL } = await import('./lib/zapich.js');
  const r = await zapichSTL(text, modelsBase() + 'Inter-ExtraBold.otf');
  const safe = norm(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'zapich';
  downloadBlob(r.blob, `zapich-${safe}.stl`);
  toast(`Staženo – otevři zapich-${safe}.stl v Bambu Studiu`);
}
function downloadBlob(blob, name) {
  const u = URL.createObjectURL(blob); const l = document.createElement('a');
  l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
}

/* ============================== UI ZÁKLAD ============================== */
const app = $('#app');
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
const sortedOrders = () => [...Store.state.orders].sort((a, b) => (b.priority - a.priority) || (b.createdAt - a.createdAt));
const chip = (txt, cls = '') => `<span class="chip ${cls}">${esc(txt)}</span>`;
const statusChip = s => chip(STATUS_LABEL[s] || s, s === 'tisk' ? 'on' : '');
const stepsBar = status => { const k = STEP_OF[status] ?? 0; return `<div class="steps">${STEPS.map((s, i) => `<div class="${i <= k ? 'done' : ''}"><i></i><span>${s}</span></div>`).join('')}</div>`; };
const back = (href, txt = 'Zpět') => `<a class="back" href="${href}">${ICON.back}${esc(txt)}</a>`;
const pageHead = (title, right = '', sub = '') => `<div class="row between head"><div>${sub ? `<div class="sub">${sub}</div>` : ''}<h1>${title}</h1></div><div class="row">${right}</div></div>`;
const plusBtn = `<a class="iconbtn solid" href="#/nova" aria-label="Nová objednávka" title="Nová objednávka (N)">${ICON.plus}</a>`;
const bar = (frac, cls = '') => `<div class="bar ${cls}"><div style="width:${Math.round(frac * 100)}%"></div></div>`;
const manifestBanner = () => Store.manifestErr
  ? `<div class="banner warn-b">Modely se nenačetly: ${esc(Store.manifestErr)}. ${Store.manifest ? 'Používám uloženou kopii.' : 'Nahraj složku <b>modely</b> do repa, nebo uprav cestu v Nastavení.'}</div>` : '';
const backupBanner = () => {
  const s = Store.state.settings; const has = Store.state.orders.some(o => !o.test) || Object.keys(Store.state.tests).length;
  if (!has || (s.lastBackup && Date.now() - s.lastBackup < 7 * 864e5)) return '';
  return `<div class="banner row between"><span>Data jsou jen v tomto prohlížeči. ${s.lastBackup ? `Poslední záloha ${fmtDate(s.lastBackup)}.` : 'Ještě nemáš zálohu.'}</span><button class="btn ghost sm" data-act="export">Zálohovat</button></div>`;
};

// tlačítka u dílu: otevřít v Bambu Studiu + stáhnout
function partButtons(soubor, zapich) {
  if (zapich) return `<button class="btn sm" data-act="zapich" data-t="${esc(zapich)}">${ICON.bambu}Stáhnout STL s nápisem</button>`;
  return `<a class="btn sm" href="${esc(bambuUrl(soubor))}" title="Otevře 3MF v Bambu Studiu">${ICON.bambu}Otevřít v Bambu</a>
    <a class="btn ghost sm" href="${esc(fileUrl(soubor))}" download title="Stáhnout 3MF">Stáhnout</a>`;
}
// nastavení tisku z manifestu (materiál bere z Nastavení – tiskneš z PLA)
function specLine(m) {
  if (!m) return '<span class="sub">Model není v manifestu</span>';
  const mat = Store.state.settings.material || m.material;
  return `<div class="specs">
    <span><b>${esc(mat)}</b></span><span>vrstva ${esc(m.vrstva_mm)} mm</span><span>${esc(m.steny)} stěny</span><span>výplň ${esc(m.vypln_procent)} %</span>
    <span>podpěry: ${esc(m.podpery)}</span><span>${esc(m.rozmery_mm)}</span><span>≈ ${esc(testOf(m.soubor).hours ? fmtH(testOf(m.soubor).hours) : m.odhad_cas)}</span><span>≈ ${nf(realGrams(m.soubor))} g</span>
  </div>`;
}
// varianta → { badge: 'S', title: 'Autopilot', cls: 'autopilot' }
const SIZE_RE = /^(S|M|L|XL|Malý|Velký)$/i;
function variantInfo(v) {
  const t = String(v || '').split(' / ').map(x => x.trim()).filter(Boolean);
  const bi = t.findIndex(x => SIZE_RE.test(x));
  const badge = bi >= 0 ? t[bi] : (/(\d+)\s*ks/.exec(v)?.[1] ? /(\d+)\s*ks/.exec(v)[1] + '×' : '•');
  const rest = t.filter((_, i) => i !== bi);
  const title = rest.join(' · ') || (bi >= 0 ? 'Velikost ' + t[bi] : v || '—');
  const cls = /autopilot/i.test(v) ? 'autopilot' : /classic/i.test(v) ? 'classic' : '';
  const sub = cls === 'autopilot' ? 'samozavlažovací · se zásobníkem' : cls === 'classic' ? 'bez zásobníku · s podtáckem' : '';
  return { badge, title, cls, sub };
}
const vHead = (v, right = '', extraTitle = '') => { const i = variantInfo(v); return `<div class="vhead"><div class="vtitle"><span class="vsize">${esc(i.badge)}</span><span class="vtype">${esc(extraTitle || i.title)}${i.sub ? `<small>${i.sub}</small>` : ''}</span></div><div class="vmeta">${right}</div></div>`; };
// kompaktní řádek dílu: číslo · název · parametry · tlačítka vpravo
function pRow({ n, soubor, nazev, count, zapich, done, right = '', extra = '' }) {
  const m = M.model(soubor);
  return `<div class="prow ${done ? 'is-done' : ''}">
    <span class="pnum">${n}</span>
    <div class="pmain">
      <div class="ptop"><span class="pname">${esc(nazev)}${count > 1 ? ` <span class="sub">×${count}</span>` : ''}</span>${right}</div>
      ${specLine(m)}
      ${m?.orientace ? `<div class="pnote">Orientace: ${esc(m.orientace)}${m.poznamka && !zapich ? ' · ' + esc(m.poznamka) : ''}</div>` : ''}
      ${extra}
    </div>
    <div class="pbtns">${partButtons(soubor, zapich)}</div>
  </div>`;
}
function orderCard(o) {
  const pg = orderProgress(o); const colors = [...new Set(o.items.map(i => i.color).filter(Boolean))];
  return `<a class="card tight hover" href="#/o/${o.id}">
    <div class="row between"><b>#${esc(o.number)}</b><span class="sub">${ago(o.createdAt)}</span></div>
    <div class="sub">${esc(o.customer.name)} · ${esc(itemsLabel(o))}</div>
    ${o.status === 'tisk' ? `<div class="row" style="gap:10px">${bar(pg.frac)}<span class="sub nowrap">${pg.done}/${pg.need} dílů</span></div>` : ''}
    <div class="row" style="gap:6px;flex-wrap:wrap">${statusChip(o.status)}${o.priority ? chip('Přednostní', 'warn') : ''}${o.gift ? chip('Dárek') : ''}${o.test ? chip('test') : ''}${colors.map(c => `<span class="chip">${colorDot(c, 10)} ${esc(c)}</span>`).join('')}</div>
  </a>`;
}

/* ============================== STRÁNKY ============================== */
const pages = {};

pages.prehled = () => {
  const os = Store.state.orders; const count = s => os.filter(o => o.status === s).length;
  const q = printQueue(); const left = q.reduce((a, g) => a + g.hours, 0); const grams = q.reduce((a, g) => a + g.grams, 0);
  const mods = M.models(); const tested = mods.filter(m => testOf(m.soubor).ok).length;
  const today = new Date().toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'long' });
  const todo = sortedOrders().filter(o => o.status !== 'odeslano');
  return `
  ${pageHead('Dílna', `<a class="iconbtn mob-only" href="#/nastaveni" aria-label="Nastavení">${ICON.gear}</a>${plusBtn}`, esc(today))}
  ${manifestBanner()}${backupBanner()}
  <div class="grid4">
    ${STATUSES.map(([s, l]) => `<a class="card tight hover" href="#/objednavky?f=${s}"><span class="label">${l}</span><span class="big">${count(s)}</span></a>`).join('')}
    <a class="card tight hover" href="#/tisk"><span class="label">Tisk zbývá</span><span class="big">${fmtH(left)}</span><span class="sub">≈ ${nf(grams)} g filamentu</span></a>
  </div>
  <div class="layout">
    <div class="col">
      <div class="row between"><h2>Rozpracované</h2><a class="sub" href="#/objednavky">Všechny objednávky</a></div>
      <div class="cards one">${todo.slice(0, 6).map(orderCard).join('') || `<div class="empty">Nic rozpracovaného.</div>`}</div>
    </div>
    <div class="col">
      <a class="card hover" href="#/tisk">
        <span class="label">Fronta tisku</span>
        ${q.length ? q.slice(0, 4).map(g => `<div class="row between"><span class="row" style="gap:8px">${colorDot(g.color)}<span>${esc(g.color || 'Bez barvy')}</span></span><span class="sub">${g.rows.reduce((a, r) => a + r.left, 0)} dílů · ${fmtH(g.hours)}</span></div>`).join('') : '<span class="sub">Nic k tisku.</span>'}
      </a>
      <a class="card hover" href="#/test">
        <div class="row between"><span class="label">Test modelů</span><b>${tested}/${mods.length}</b></div>
        ${bar(mods.length ? tested / mods.length : 0)}
        <span class="sub">${tested === mods.length && mods.length ? 'Všechno otestované – můžeš spustit store.' : 'Než spustíš store, otestuj každý díl.'}</span>
      </a>
    </div>
  </div>`;
};

let listFilter = 'vse', listQuery = '';
const filteredOrders = () => {
  const q = norm(listQuery);
  return sortedOrders().filter(o => listFilter === 'vse' || o.status === listFilter)
    .filter(o => !q || norm(`${o.number} ${o.customer.name} ${o.customer.email} ${itemsLabel(o)}`).includes(q));
};
pages.objednavky = params => {
  if (params.f) listFilter = params.f;
  return `
  ${pageHead('Objednávky', `${shopReady() ? `<button class="btn ghost sm" data-act="shopsync">↻ Shopify</button>` : ''}${plusBtn}`)}
  <div class="toolbar">
    <label class="search">${ICON.search}<input id="q" type="search" placeholder="Hledat číslo, jméno, produkt…  ( / )" value="${esc(listQuery)}"></label>
    <div class="filters">${[['vse', 'Vše'], ...STATUSES].map(([k, l]) => `<button data-act="filter" data-f="${k}" class="${listFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  </div>
  <div class="cards" id="olist">${filteredOrders().map(orderCard).join('') || '<div class="empty">Nic tu není.</div>'}</div>`;
};

function partRow(o, it, p, pi) {
  const qty = `<div class="qty">
        <button data-act="pdone" data-id="${o.id}" data-it="${it.id}" data-p="${pi}" data-d="-1" aria-label="Ubrat">−</button>
        <b>${p.done}/${p.need}</b>
        <button data-act="pdone" data-id="${o.id}" data-it="${it.id}" data-p="${pi}" data-d="1" aria-label="Vytištěno">+</button></div>`;
  return pRow({ n: pi + 1, soubor: p.soubor, nazev: p.nazev, count: 1, zapich: p.zapich, done: p.done >= p.need, right: qty });
}
pages.o = ([id]) => {
  const o = Store.order(id); if (!o) return `${back('#/objednavky')}<div class="empty">Objednávka nenalezena.</div>`;
  const pg = orderProgress(o);
  const packList = packingList(o);
  const action = {
    tisk: pg.done >= pg.need ? `<button class="btn full" data-act="tobaleni" data-id="${o.id}">Vše vytištěno → k zabalení</button>` : `<div class="sub">Zbývá vytisknout ${pg.need - pg.done} dílů · ≈ ${fmtH(orderHoursLeft(o))}</div>`,
    baleni: `<button class="btn full" data-act="ship" data-id="${o.id}" ${packList.every(k => o.packed?.[k]) ? '' : 'disabled'}>Odesláno</button>`,
    odeslano: `<div class="sub">Odesláno ${o.shippedAt ? fmtDate(o.shippedAt) : ''}</div>`,
  }[o.status];
  return `
  ${back('#/objednavky', 'Objednávky')}
  ${pageHead(`#${esc(o.number)}`, `${o.status !== 'tisk' ? `<button class="btn ghost sm" data-act="stepback" data-id="${o.id}">← o krok zpět</button>` : ''}`, `${esc(fmtDate(o.createdAt))}${o.test ? ' · test' : ''}`)}
  ${stepsBar(o.status)}
  ${o.priority ? `<div class="banner warn-b">Přednostní tisk – tuhle objednávku tiskni jako první.</div>` : ''}
  <div class="layout">
    <div class="col">
      ${o.items.map(it => `<div class="variant ${variantInfo(it.variant).cls}">
        ${vHead(it.variant, `${it.color ? `<span class="chip big-chip">${colorDot(it.color, 16)} ${esc(it.color)}</span>` : ''}${it.qty > 1 ? chip(it.qty + ' ks', 'on') : ''}`)}
        <div class="prow" style="grid-template-columns:1fr;padding:10px 16px;background:#FBF7F0"><span class="label">${esc(it.product)}</span>
          ${it.unknown ? `<div class="banner warn-b">Tenhle produkt/variantu nemám v manifestu, nevím, co tisknout. Zkontroluj název ve Shopify a v manifest.json.</div>` : ''}
          ${it.props.filter(p => !/z[aá]pich/i.test(p.name)).map(p => `<div class="sub">${esc(p.name)}: ${esc(p.value)}</div>`).join('')}</div>
        <div class="vbody">${it.parts.map((p, pi) => partRow(o, it, p, pi)).join('')}</div>
      </div>`).join('')}
    </div>
    <div class="col">
      <div class="card">
        <span class="label">Stav</span>${statusChip(o.status)}
        ${o.status === 'tisk' ? `${bar(pg.frac)}<div class="sub">${pg.done}/${pg.need} dílů vytištěno</div>` : ''}
        ${action}
      </div>
      ${o.status !== 'tisk' ? `<div class="card"><span class="label">Balení</span>
        ${packList.map(k => `<label class="check ${o.packed?.[k] ? 'done' : ''}"><input type="checkbox" data-act="pack" data-id="${o.id}" data-k="${esc(k)}" ${o.packed?.[k] ? 'checked' : ''} ${o.status === 'odeslano' ? 'disabled' : ''}><span>${esc(k)}</span></label>`).join('')}
      </div>` : ''}
      <div class="card">
        <span class="label">Zákazník</span>
        <b>${esc(o.customer.name)}</b>
        ${o.customer.email ? `<span class="sub">${esc(o.customer.email)}</span>` : ''}${o.customer.phone ? `<span class="sub">${esc(o.customer.phone)}</span>` : ''}
        <span class="label" style="margin-top:6px">Doprava</span>
        <span>${esc(o.shipping.method)}</span>${o.shipping.point ? `<span class="sub">${esc(o.shipping.point)}</span>` : ''}${o.shipping.address ? `<span class="sub">${esc(o.shipping.address)}</span>` : ''}
        ${o.total ? `<span class="label" style="margin-top:6px">Celkem</span><span>${nf(o.total)} Kč</span>` : ''}
        ${o.gift ? `<span class="label" style="margin-top:6px">Dárkové balení</span><span>${o.giftMessage ? `„${esc(o.giftMessage)}“` : 'bez vzkazu'}</span>` : ''}
        ${o.note ? `<span class="label" style="margin-top:6px">Poznámka</span><span>${esc(o.note)}</span>` : ''}
      </div>
      <div class="card tight"><span class="label">Historie</span>${o.log.slice().reverse().map(l => `<div class="sub">${fmtDate(l.t)} · ${esc(l.m)}</div>`).join('')}</div>
      <button class="btn danger sm" data-act="delorder" data-id="${o.id}">Smazat objednávku</button>
    </div>
  </div>`;
};
function packingList(o) {
  const l = o.items.map(it => `${itemLabel(it)}${it.color ? ' – ' + it.color : ''}: složeno a zkontrolováno`);
  if (o.gift) l.push(`Dárkové balení${o.giftMessage ? ' + kartička se vzkazem' : ''}`);
  l.push('Krabice zalepená a štítek nalepený');
  return l;
}

/* ---------- fronta tisku: všechno, co je potřeba vytisknout, seskupené podle barvy ---------- */
function printQueue() {
  const groups = new Map();
  const os = Store.state.orders.filter(o => o.status === 'tisk').sort((a, b) => (b.priority - a.priority) || (a.createdAt - b.createdAt));
  for (const o of os) for (const it of o.items) it.parts.forEach((p, pi) => {
    const left = p.need - p.done; if (left <= 0) return;
    const key = it.color || '';
    if (!groups.has(key)) groups.set(key, { color: key, rows: new Map(), hours: 0, grams: 0 });
    const g = groups.get(key); const rk = p.zapich ? 'z:' + p.zapich : p.soubor;
    if (!g.rows.has(rk)) g.rows.set(rk, { soubor: p.soubor, nazev: p.nazev, zapich: p.zapich, left: 0, refs: [] });
    const r = g.rows.get(rk); r.left += left; r.refs.push({ o, it, pi, left });
    g.hours += left * realHours(p.soubor); g.grams += left * realGrams(p.soubor);
  });
  return [...groups.values()].map(g => ({ ...g, rows: [...g.rows.values()] })).sort((a, b) => b.hours - a.hours);
}
pages.tisk = () => {
  const q = printQueue();
  return `
  ${pageHead('Fronta tisku', '', 'Seskupeno podle barvy – tiskni jednu barvu za druhou, ať neměníš cívku')}
  ${manifestBanner()}
  ${q.length ? q.map(g => `<div class="card">
    <div class="row between wrap"><div class="row" style="gap:10px">${colorDot(g.color, 22)}<h2>${esc(g.color || 'Bez barvy')}</h2></div>
      <span class="sub">${g.rows.reduce((a, r) => a + r.left, 0)} dílů · ≈ ${fmtH(g.hours)} · ≈ ${nf(g.grams)} g</span></div>
    <div class="vbody" style="margin:0 -16px -16px;border-top:1px solid var(--line)">${g.rows.map((r, i) => pRow({ n: i + 1, soubor: r.soubor, nazev: r.nazev, count: r.left, zapich: r.zapich,
      right: `<button class="btn ghost sm" data-act="qdone" data-c="${esc(g.color)}" data-k="${esc(r.zapich ? 'z:' + r.zapich : r.soubor)}">+1 vytištěno</button>`,
      extra: `<div class="sub">Objednávky: ${r.refs.map(x => `<a href="#/o/${x.o.id}">#${esc(x.o.number)}${x.o.priority ? ' ⚑' : ''}</a>`).join(', ')}</div>` })).join('')}</div>
  </div>`).join('') : '<div class="empty">Nic k tisku. 🎉</div>'}`;
};

/* ---------- knihovna: produkt → varianta → díly ---------- */
let libQuery = '';
pages.knihovna = () => {
  const q = norm(libQuery);
  const prods = M.productNames().filter(p => !q || norm(p).includes(q) || M.variants(p).some(v => norm(v.varianta).includes(q) || v.dily.some(d => norm(d.nazev + d.soubor).includes(q))));
  return `
  ${pageHead('Knihovna modelů', '', `${M.models().length} modelů · ${M.products().length} variant`)}
  ${manifestBanner()}
  <label class="search">${ICON.search}<input id="lq" type="search" placeholder="Hledat produkt, variantu, díl…" value="${esc(libQuery)}"></label>
  ${prods.map((p, pi) => { const vs = M.variants(p);
    return `<details class="card product" ${q || prods.length === 1 ? 'open' : ''}><summary><h2>${esc(p)}</h2><span class="sub">${vs.length} ${vs.length === 1 ? 'varianta' : vs.length < 5 ? 'varianty' : 'variant'}</span></summary>
    <div class="pbody">
      ${vs.length > 2 ? `<div class="vnav">${vs.map((v, vi) => `<a href="javascript:void 0" data-act="jump" data-to="v-${pi}-${vi}">${esc(v.varianta)}</a>`).join('')}</div>` : ''}
      ${vs.map((v, vi) => { const h = v.dily.reduce((a, d) => a + realHours(d.soubor) * (d.kusu || 1), 0), g = v.dily.reduce((a, d) => a + realGrams(d.soubor) * (d.kusu || 1), 0);
        const ok = v.dily.filter(d => testOf(d.soubor).ok).length;
        return `<div class="variant ${variantInfo(v.varianta).cls}" id="v-${pi}-${vi}">
        ${vHead(v.varianta, `${chip(v.dily.length + (v.dily.length === 1 ? ' díl' : v.dily.length < 5 ? ' díly' : ' dílů'))}${chip('≈ ' + fmtH(h))}${chip('≈ ' + nf(g) + ' g')}${chip(ok === v.dily.length ? 'Otestováno ✓' : `Test ${ok}/${v.dily.length}`, ok === v.dily.length ? 'ok' : '')}`)}
        <div class="vbody">${v.dily.map((d, di) => pRow({ n: di + 1, soubor: d.soubor, nazev: d.nazev, count: d.kusu, right: testOf(d.soubor).ok ? chip('✓ otestováno', 'ok') : '' })).join('')}</div>
      </div>`; }).join('')}
    </div></details>`; }).join('') || '<div class="empty">Nic nenalezeno.</div>'}`;
};

/* ---------- test: každý model vytisknout, zkontrolovat a odškrtnout ---------- */
let testFilter = 'vse';
pages.test = () => {
  const mods = M.models(); const done = mods.filter(m => testOf(m.soubor).ok).length;
  const fams = FAMILIES.map(([, name]) => name).concat('Ostatní');
  const show = m => testFilter === 'vse' || (testFilter === 'ok') === !!testOf(m.soubor).ok;
  return `
  ${pageHead('Test modelů', `<button class="btn ghost sm" data-act="exporttest">Export CSV</button>`, 'Vytiskni každý díl, zkontroluj že sedí a tisk je OK, a odškrtni')}
  ${manifestBanner()}
  <div class="card">
    <div class="row between"><b>${done} z ${mods.length} otestováno</b><span class="sub">${mods.length ? Math.round(done / mods.length * 100) : 0} %</span></div>
    ${bar(mods.length ? done / mods.length : 0)}
    <div class="filters">${[['vse', 'Vše'], ['ne', 'Neotestované'], ['ok', 'Otestované']].map(([k, l]) => `<button data-act="tfilter" data-f="${k}" class="${testFilter === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  </div>
  ${fams.map(f => { const list = mods.filter(m => familyOf(m.soubor) === f); if (!list.length) return '';
    const fd = list.filter(m => testOf(m.soubor).ok).length; const vis = list.filter(show); if (!vis.length) return '';
    const sizes = [...new Set(vis.map(m => sizeOf(m.soubor)))];
    return `<details class="card product" open><summary><h2>${esc(f)}</h2><span class="sub">${fd}/${list.length} otestováno</span></summary>
    <div class="pbody">${sizes.map(sz => { const ms = vis.filter(m => sizeOf(m.soubor) === sz); const sd = ms.filter(m => testOf(m.soubor).ok).length;
      return `<div class="variant"><div class="vhead"><div class="vtitle"><span class="vsize">${esc(sz.split(' ').pop() || '•')}</span><span class="vtype">${esc(sz.includes(' ') ? sz.split(' ')[0] : (sz ? 'Velikost ' + sz : 'Díl'))}</span></div><div class="vmeta">${chip(`${sd}/${ms.length}`, sd === ms.length ? 'ok' : '')}</div></div>
      <div class="vbody">${ms.map((m, mi) => { const t = testOf(m.soubor); return pRow({ n: mi + 1, soubor: m.soubor, nazev: m.nazev, done: t.ok,
        right: `<label class="check"><input type="checkbox" data-act="testok" data-s="${esc(m.soubor)}" ${t.ok ? 'checked' : ''}><span>${t.ok ? `Otestováno ${t.at ? new Date(t.at).toLocaleDateString('cs-CZ') : ''}` : 'Otestováno'}</span></label>`,
        extra: `<div class="tgrid">
        <label class="field">Skutečný čas (h)<input type="number" step="0.1" min="0" data-act="testf" data-s="${esc(m.soubor)}" data-f="hours" value="${esc(t.hours ?? '')}" placeholder="${hoursOf(m) || ''}"></label>
        <label class="field">Skutečné gramy<input type="number" step="1" min="0" data-act="testf" data-s="${esc(m.soubor)}" data-f="grams" value="${esc(t.grams ?? '')}" placeholder="${esc(m.odhad_gramy)}"></label>
        <label class="field">Poznámka<input type="text" data-act="testf" data-s="${esc(m.soubor)}" data-f="note" value="${esc(t.note ?? '')}" placeholder="sedí / co upravit"></label>
      </div>${m.soubor.startsWith('zapich') ? `<div><button class="btn ghost sm" data-act="zapich" data-t="bazalka">Zkušební zápich „bazalka“</button></div>` : ''}` }); }).join('')}</div></div>`; }).join('')}
    </div></details>`; }).join('')}`;
};

/* ---------- ruční objednávka (na test celého procesu) ---------- */
const newDraft = () => ({ number: '', name: '', email: '', method: 'Zásilkovna', point: '', note: '', gift: false, giftMessage: '', priority: false, items: [{ product: '', variant: '', color: '', qty: 1, z1: '', z2: '', z3: '' }] });
let draft = newDraft();
pages.nova = () => {
  const prods = M.productNames();
  return `
  ${back('#/objednavky', 'Objednávky')}
  ${pageHead('Nová objednávka', '', 'Ruční zadání – hodí se na testovací objednávku')}
  ${manifestBanner()}
  <div class="layout">
    <div class="col">
      ${draft.items.map((it, i) => { const vs = it.product ? M.variants(it.product) : []; const isZ = norm(it.product) === norm(ZAPICH_PRODUCT);
        return `<div class="card">
        <div class="row between"><span class="label">Položka ${i + 1}</span>${draft.items.length > 1 ? `<button class="btn ghost sm" data-act="dremove" data-i="${i}">Odebrat</button>` : ''}</div>
        <label class="field">Produkt<select data-di="${i}" data-f="product"><option value="">— vyber —</option>${prods.map(p => `<option ${p === it.product ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>
        ${vs.length ? `<label class="field">Varianta<select data-di="${i}" data-f="variant"><option value="">— vyber —</option>${vs.map(v => `<option ${v.varianta === it.variant ? 'selected' : ''}>${esc(v.varianta)}</option>`).join('')}</select></label>` : ''}
        <div class="grid2">
          <label class="field">Barva<select data-di="${i}" data-f="color"><option value="">—</option>${colorList().map(([n]) => `<option ${n === it.color ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
          <label class="field">Počet<input type="number" min="1" data-di="${i}" data-f="qty" value="${esc(it.qty)}"></label>
        </div>
        ${isZ ? `<div class="grid3">${[1, 2, 3].map(k => `<label class="field">Zápich ${k}<input maxlength="10" data-di="${i}" data-f="z${k}" value="${esc(it['z' + k])}" placeholder="např. bazalka"></label>`).join('')}</div>` : ''}
      </div>`; }).join('')}
      <button class="btn ghost" data-act="dadd">+ Další položka</button>
    </div>
    <div class="col">
      <div class="card">
        <label class="field">Číslo objednávky (prázdné = testovací)<input data-d="number" value="${esc(draft.number)}" placeholder="#1001"></label>
        <label class="field">Jméno zákazníka<input data-d="name" value="${esc(draft.name)}"></label>
        <label class="field">E-mail<input type="email" data-d="email" value="${esc(draft.email)}"></label>
        <div class="filters">${['Zásilkovna', 'PPL'].map(m => `<button data-act="dmethod" data-m="${m}" class="${draft.method === m ? 'on' : ''}">${m}</button>`).join('')}</div>
        <label class="field">${draft.method === 'Zásilkovna' ? 'Výdejní místo' : 'Adresa'}<input data-d="point" value="${esc(draft.point)}"></label>
        <label class="check"><input type="checkbox" data-dc="priority" ${draft.priority ? 'checked' : ''}><span>Přednostní tisk</span></label>
        <label class="check"><input type="checkbox" data-dc="gift" ${draft.gift ? 'checked' : ''}><span>Dárkové balení</span></label>
        ${draft.gift ? `<label class="field">Vzkaz na kartičku<input data-d="giftMessage" value="${esc(draft.giftMessage)}"></label>` : ''}
        <label class="field">Poznámka<textarea data-d="note">${esc(draft.note)}</textarea></label>
        <button class="btn full" data-act="create">Vytvořit objednávku</button>
      </div>
    </div>
  </div>`;
};

pages.nastaveni = () => {
  const s = Store.state.settings;
  return `
  ${pageHead('Nastavení')}
  <div class="layout even">
    <div class="col">
      <div class="card">
        <span class="label">Shopify (Cloudflare most)</span>
        <label class="field">Adresa mostu<input data-sets="shopifyUrl" value="${esc(s.shopifyUrl || '')}" placeholder="https://layvia-most.….workers.dev"></label>
        <label class="field">Klíč (APP_KEY)<input type="password" data-sets="shopifyKey" value="${esc(s.shopifyKey || '')}"></label>
        <div class="sub">${!shopReady() ? 'Nenapojeno.' : shopSync.err ? `Chyba: ${esc(shopSync.err)}` : shopSync.at ? `Naposledy staženo ${fmtDate(shopSync.at)}` : 'Napojeno.'}</div>
        ${shopReady() ? `<button class="btn ghost sm" data-act="shopsync">Stáhnout objednávky teď</button>` : ''}
      </div>
      <div class="card">
        <span class="label">Modely</span>
        <label class="field">Cesta ke složce modely (prázdné = automaticky)<input data-sets="modelsBase" value="${esc(s.modelsBase || '')}" placeholder="${esc(new URL('modely/', location.href).href)}"></label>
        <div class="sub">${Store.manifest ? `Načteno ${M.models().length} modelů, ${M.products().length} variant.` : 'Manifest není načtený.'} ${Store.manifestErr ? esc(Store.manifestErr) : ''}</div>
        <button class="btn ghost sm" data-act="reloadmanifest">Načíst manifest znovu</button>
        <label class="field">Materiál, ze kterého tiskneš<input data-sets="material" value="${esc(s.material || 'PLA')}"></label>
      </div>
    </div>
    <div class="col">
      <div class="card">
        <span class="label">Barvy (název=barva, jedna na řádek)</span>
        <label class="field"><textarea data-sets="colors" rows="6">${esc(s.colors || DEFAULT_COLORS)}</textarea></label>
        <div class="row wrap" style="gap:10px">${colorList().map(([n]) => `<span class="chip">${colorDot(n, 12)} ${esc(n)}</span>`).join('')}</div>
        <div class="sub">Názvy musí sedět s barvami ve Shopify (poslední část varianty).</div>
      </div>
      <div class="card">
        <span class="label">Záloha</span>
        <button class="btn ghost" data-act="export">Stáhnout zálohu (JSON)</button>
        <label class="btn ghost">Nahrát zálohu<input type="file" accept="application/json" data-act="import" hidden></label>
        <button class="btn danger sm" data-act="reset">Smazat všechna data</button>
      </div>
      <div class="sub">Layvia Dílna 2.1</div>
    </div>
  </div>`;
};

/* ============================== ROUTER + VYKRESLENÍ ============================== */
const TABS = [['prehled', 'Přehled', ICON.home], ['objednavky', 'Objednávky', ICON.list], ['tisk', 'Tisk', ICON.printer], ['knihovna', 'Knihovna', ICON.book], ['test', 'Test', ICON.test], ['nastaveni', 'Nastavení', ICON.gear, 'desk-only']];
const TAB_OF = { prehled: 'prehled', objednavky: 'objednavky', o: 'objednavky', nova: 'objednavky', tisk: 'tisk', knihovna: 'knihovna', test: 'test', nastaveni: 'nastaveni' };
const FORM_PAGES = new Set(['nova', 'nastaveni', 'test']);
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, '') || 'prehled';
  const [path, qs] = h.split('?'); const [name, ...args] = path.split('/');
  return { name: pages[name] ? name : 'prehled', args, params: Object.fromEntries(new URLSearchParams(qs || '')) };
}
let lastRouteKey = '';
function render(force = false) {
  const r = parseRoute(); const key = location.hash;
  if (!force && key === lastRouteKey && FORM_PAGES.has(r.name)) return; // nepřekreslovat při psaní
  const scroll = key === lastRouteKey ? window.scrollY : 0;
  lastRouteKey = key;
  if (!Store.ready) { app.innerHTML = '<div class="empty">Načítám…</div>'; return; }
  app.innerHTML = r.name === 'objednavky' ? pages.objednavky(r.params) : pages[r.name](r.args.length ? r.args : r.params);
  const tab = TAB_OF[r.name];
  $('#tabbar').innerHTML = `<div class="brand desk-only">Layvia <span>Dílna</span></div>`
    + TABS.map(([k, l, ic, cls = '']) => `<a href="#/${k}" class="${tab === k ? 'on' : ''} ${cls}">${ic}<span>${l}</span></a>`).join('')
    + `<a href="#/nova" class="btn desk-only side-new">${ICON.plus}<span>Nová objednávka</span></a>`;
  window.scrollTo(0, scroll);
}
window.addEventListener('hashchange', () => render(true));
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if (e.key === 'n' || e.key === 'N') { location.hash = '#/nova'; e.preventDefault(); }
  else if (e.key === '/') { if (parseRoute().name !== 'objednavky') location.hash = '#/objednavky'; setTimeout(() => $('#q')?.focus(), 50); e.preventDefault(); }
  else if (/^[1-5]$/.test(e.key)) location.hash = '#/' + TABS[Number(e.key) - 1][0];
});

/* ============================== AKCE ============================== */
async function markPart(o, itId, pi, d) {
  const it = o.items.find(x => x.id === itId); const p = it.parts[pi];
  p.done = Math.max(0, Math.min(p.need, p.done + d));
  if (d > 0) o.log.push({ t: Date.now(), m: `Vytištěno: ${p.nazev} (${p.done}/${p.need})` });
  const pg = orderProgress(o);
  if (o.status === 'tisk' && pg.done >= pg.need) { o.status = 'baleni'; o.log.push({ t: Date.now(), m: 'Všechny díly vytištěné → k zabalení' }); toast(`#${o.number} je vytištěná – můžeš balit`); }
  if (o.status === 'baleni' && pg.done < pg.need) o.status = 'tisk';
  await Store.saveOrder(o);
}
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || el.tagName === 'INPUT') return;
  const act = el.dataset.act, id = el.dataset.id; const o = id ? Store.order(id) : null;
  try {
    switch (act) {
      case 'filter': listFilter = el.dataset.f; render(true); break;
      case 'jump': document.getElementById(el.dataset.to)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
      case 'tfilter': testFilter = el.dataset.f; render(true); break;
      case 'shopsync': await syncShopify(true); render(true); break;
      case 'reloadmanifest': await loadManifest(); toast(Store.manifestErr ? 'Chyba: ' + Store.manifestErr : 'Manifest načten'); render(true); break;
      case 'zapich': await downloadZapich(el.dataset.t); break;
      case 'pdone': await markPart(o, el.dataset.it, Number(el.dataset.p), Number(el.dataset.d)); break;
      case 'qdone': { // +1 u nejstarší (přednostní první) objednávky, která díl potřebuje
        const g = printQueue().find(x => x.color === el.dataset.c); const r = g?.rows.find(x => (x.zapich ? 'z:' + x.zapich : x.soubor) === el.dataset.k);
        const ref = r?.refs[0]; if (ref) await markPart(ref.o, ref.it.id, ref.pi, 1); render(true); break;
      }
      case 'tobaleni': o.status = 'baleni'; o.log.push({ t: Date.now(), m: 'Přesunuto k zabalení' }); await Store.saveOrder(o); break;
      case 'ship': o.status = 'odeslano'; o.shippedAt = Date.now(); o.log.push({ t: Date.now(), m: 'Odesláno' }); await Store.saveOrder(o); toast(`#${o.number} odesláno`); break;
      case 'stepback': o.status = o.status === 'odeslano' ? 'baleni' : 'tisk'; o.log.push({ t: Date.now(), m: `Vráceno: ${STATUS_LABEL[o.status]}` }); await Store.saveOrder(o); break;
      case 'delorder': if (confirm(`Smazat objednávku #${o.number}?`)) { await Store.deleteOrder(id); location.hash = '#/objednavky'; } break;
      case 'exporttest': {
        const rows = [['soubor', 'nazev', 'otestovano', 'datum', 'cas_h', 'gramy', 'poznamka']].concat(M.models().map(m => { const t = testOf(m.soubor); return [m.soubor, m.nazev, t.ok ? 'ano' : 'ne', t.at ? new Date(t.at).toLocaleDateString('cs-CZ') : '', t.hours ?? '', t.grams ?? '', t.note ?? '']; }));
        downloadBlob(new Blob(['﻿' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n')], { type: 'text/csv' }), 'layvia-test-modelu.csv'); break;
      }
      case 'export': {
        downloadBlob(new Blob([JSON.stringify(Store.state, null, 2)], { type: 'application/json' }), `layvia-dilna-${new Date().toISOString().slice(0, 10)}.json`);
        await Store.setSetting('lastBackup', Date.now()); render(true); break;
      }
      case 'reset': if (confirm('Opravdu smazat VŠECHNA data (objednávky i výsledky testů)? Doporučuju nejdřív stáhnout zálohu.')) await Store.resetAll(); break;
      case 'dadd': draft.items.push({ product: '', variant: '', color: '', qty: 1, z1: '', z2: '', z3: '' }); render(true); break;
      case 'dremove': draft.items.splice(Number(el.dataset.i), 1); render(true); break;
      case 'dmethod': draft.method = el.dataset.m; render(true); break;
      case 'create': {
        if (!draft.name.trim()) return toast('Vyplň jméno');
        const bad = draft.items.find(i => !i.product || (M.variants(i.product).length > 1 && !i.variant));
        if (bad) return toast('Vyber produkt a variantu u každé položky');
        const s = clone(Store.state.settings); const n = s.nextNumber || 1001;
        const real = draft.number.trim().replace(/^#/, '');
        if (real && Store.state.orders.some(x => x.number === real)) return toast(`Objednávka #${real} už existuje`);
        const items = draft.items.map(i => {
          const vt = (i.variant || M.variants(i.product)[0]?.varianta || '') + (i.color ? ' / ' + i.color : '');
          const props = [1, 2, 3].map(k => ({ name: `Zápich ${k}`, value: i['z' + k] || '' })).filter(p => p.value);
          return buildItem({ product: i.product, variantTitle: vt, qty: i.qty, props });
        });
        const ord = {
          id: uid(), number: real || `T${n}`, test: !real, createdAt: Date.now(),
          customer: { name: draft.name.trim(), email: draft.email.trim(), phone: '' }, items, gift: draft.gift, giftMessage: draft.gift ? draft.giftMessage.trim() : '', priority: draft.priority,
          shipping: { method: draft.method, point: draft.method === 'Zásilkovna' ? draft.point.trim() : '', address: draft.method === 'PPL' ? draft.point.trim() : '' },
          total: 0, note: draft.note.trim(), status: 'tisk', packed: {}, log: [{ t: Date.now(), m: real ? 'Objednávka zadána ručně' : 'Testovací objednávka vytvořena' }],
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
    if (el.dataset.act === 'pack') { const o = Store.order(el.dataset.id); o.packed = { ...(o.packed || {}), [el.dataset.k]: el.checked }; await Store.saveOrder(o); render(true); }
    else if (el.dataset.act === 'testok') {
      const t = { ...Store.state.tests }; t[el.dataset.s] = { ...(t[el.dataset.s] || {}), ok: el.checked, at: el.checked ? Date.now() : null };
      await Store.saveMeta('tests', t); render(true);
    } else if (el.dataset.act === 'testf') {
      const t = { ...Store.state.tests }; const v = el.dataset.f === 'note' ? el.value.trim() : (el.value === '' ? null : Number(el.value));
      t[el.dataset.s] = { ...(t[el.dataset.s] || {}), [el.dataset.f]: v }; await Store.saveMeta('tests', t); toast('Uloženo');
    } else if (el.dataset.act === 'import' && el.files[0]) {
      const data = JSON.parse(await el.files[0].text());
      if (!Array.isArray(data.orders)) return toast('Tohle není záloha Dílny');
      if (!confirm(`Nahradit současná data zálohou (${data.orders.length} objednávek)?`)) return;
      await Store.saveMeta('orders', data.orders); await Store.saveMeta('tests', data.tests || {}); await Store.saveMeta('settings', { ...clone(DEFAULT_SETTINGS), ...(data.settings || {}) });
      toast('Záloha nahrána'); render(true);
    } else if (el.dataset.sets) {
      await Store.setSetting(el.dataset.sets, el.value.trim()); toast('Uloženo');
      if (el.dataset.sets === 'modelsBase') { await loadManifest(); render(true); }
      else if (el.dataset.sets === 'colors') render(true);
      else if (el.dataset.sets.startsWith('shopify')) syncShopify(true);
    } else if (el.dataset.dc) { draft[el.dataset.dc] = el.checked; render(true); }
    else if (el.dataset.di !== undefined && el.tagName === 'SELECT') {
      const it = draft.items[Number(el.dataset.di)]; it[el.dataset.f] = el.value;
      if (el.dataset.f === 'product') { it.variant = M.variants(el.value).length === 1 ? M.variants(el.value)[0].varianta : ''; }
      render(true);
    }
  } catch (err) { console.error(err); toast('Chyba: ' + (err.message || err)); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'q') { listQuery = el.value; $('#olist').innerHTML = filteredOrders().map(orderCard).join('') || '<div class="empty">Nic tu není.</div>'; }
  else if (el.id === 'lq') { libQuery = el.value; clearTimeout(window._lqT); window._lqT = setTimeout(() => { render(true); const x = $('#lq'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 300); }
  else if (el.dataset.d) draft[el.dataset.d] = el.value;
  else if (el.dataset.di !== undefined && el.tagName === 'INPUT') { const it = draft.items[Number(el.dataset.di)]; it[el.dataset.f] = el.dataset.f === 'qty' ? Number(el.value) : el.value; }
});

/* ============================== START ============================== */
Store.on(() => render());
render(true);
Store.init().then(() => { render(true); syncShopify(); }).catch(err => { console.error(err); app.innerHTML = `<div class="card warn">Nepodařilo se spustit: ${esc(err.message)}</div>`; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
