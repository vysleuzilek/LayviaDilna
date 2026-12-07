// Generátor zápichu na bylinky s nápisem (stejné rozměry jako zapich_generator.py).
// Běží přímo v prohlížeči: font → obrysy písmen → vytažení do 3D → binární STL.
import { parse } from './opentype.module.js';
import earcut from './earcut.js';

const T = 2.4, RAISE = 0.8, CAP = 6.5, H = 17, TAB_R = 4, RIM = 1.0, STAKE = 68;
export const ZAPICH_MAX = 10;

let fontPromise = null;
function loadFont(url) {
  if (!fontPromise) fontPromise = fetch(url).then(r => { if (!r.ok) throw new Error('Font se nenačetl'); return r.arrayBuffer(); }).then(b => parse(b));
  return fontPromise;
}

const area = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] - p[i][0]) * (p[j][1] + p[i][1]); return a / 2; };
function inside(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const ccw = p => (area(p) > 0 ? p : p.slice().reverse()); // kladná plocha = proti směru hodinových ručiček
const cw = p => (area(p) < 0 ? p : p.slice().reverse());

// cesta z fontu → uzavřené polygony (křivky rozdělené na úsečky)
function pathToPolys(path) {
  const polys = []; let cur = [], x = 0, y = 0;
  const N = 8;
  for (const c of path.commands) {
    if (c.type === 'M') { if (cur.length > 2) polys.push(cur); cur = [[c.x, -c.y]]; x = c.x; y = c.y; }
    else if (c.type === 'L') { cur.push([c.x, -c.y]); x = c.x; y = c.y; }
    else if (c.type === 'Q') {
      for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t;
        cur.push([u * u * x + 2 * u * t * c.x1 + t * t * c.x, -(u * u * y + 2 * u * t * c.y1 + t * t * c.y)]); }
      x = c.x; y = c.y;
    } else if (c.type === 'C') {
      for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t;
        cur.push([u ** 3 * x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t ** 3 * c.x, -(u ** 3 * y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t ** 3 * c.y)]); }
      x = c.x; y = c.y;
    } else if (c.type === 'Z') { if (cur.length > 2) polys.push(cur); cur = []; }
  }
  if (cur.length > 2) polys.push(cur);
  return polys.map(p => { const q = []; for (const v of p) { const l = q[q.length - 1]; if (!l || Math.hypot(l[0] - v[0], l[1] - v[1]) > 1e-4) q.push(v); }
    if (q.length > 2 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 1e-4) q.pop(); return q; }).filter(p => p.length > 2);
}
// polygony → skupiny {outer, holes} podle pravidla sudý/lichý
function groupShapes(polys) {
  const depth = polys.map((p, i) => polys.reduce((d, q, j) => d + (i !== j && inside(p[0], q) ? 1 : 0), 0));
  const shapes = [];
  polys.forEach((p, i) => { if (depth[i] % 2 === 0) shapes.push({ outer: ccw(p), holes: [], idx: i }); });
  polys.forEach((p, i) => {
    if (depth[i] % 2 === 1) {
      const host = shapes.filter(s => inside(p[0], polys[s.idx]) && depth[s.idx] === depth[i] - 1)
        .sort((a, b) => Math.abs(area(polys[a.idx])) - Math.abs(area(polys[b.idx])))[0];
      if (host) host.holes.push(cw(p));
    }
  });
  return shapes;
}
// vytažení tvaru (obrys + díry) do výšky z0..z1 → trojúhelníky
function extrude(shape, z0, z1, tris) {
  const rings = [shape.outer, ...shape.holes];
  const flat = [], holeIdx = []; let n = 0;
  rings.forEach((r, k) => { if (k) holeIdx.push(n); r.forEach(v => { flat.push(v[0], v[1]); n++; }); });
  const pts = rings.flat();
  const idx = earcut(flat, holeIdx);
  for (let i = 0; i < idx.length; i += 3) {
    const a = pts[idx[i]], b = pts[idx[i + 1]], c = pts[idx[i + 2]];
    const ccwTri = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 0;
    const [p, q, r] = ccwTri ? [a, b, c] : [a, c, b];
    tris.push([[p[0], p[1], z1], [q[0], q[1], z1], [r[0], r[1], z1]]);
    tris.push([[p[0], p[1], z0], [r[0], r[1], z0], [q[0], q[1], z0]]);
  }
  for (const r of rings) for (let i = 0; i < r.length; i++) {
    const a = r[i], b = r[(i + 1) % r.length];
    tris.push([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]]);
    tris.push([[a[0], a[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]]);
  }
}
function rrect(w, h, r, seg = 12) {
  const pts = [], cx = w / 2 - r, cy = h / 2 - r;
  [[cx, cy, 0], [-cx, cy, 90], [-cx, -cy, 180], [cx, -cy, 270]].forEach(([x, y, a0]) => {
    for (let k = 0; k <= seg; k++) { const a = (a0 + 90 * k / seg) * Math.PI / 180; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
  });
  return pts;
}
function toSTL(tris, name) {
  const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf);
  const head = `Layvia zapich ${name}`.slice(0, 79);
  for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
  dv.setUint32(80, tris.length, true);
  let o = 84;
  for (const [a, b, c] of tris) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    [nx / l, ny / l, nz / l, ...a, ...b, ...c].forEach(f => { dv.setFloat32(o, f, true); o += 4; });
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Blob([buf], { type: 'model/stl' });
}

// hlavní funkce: text → { blob, w, h }
export async function zapichSTL(text, fontUrl) {
  const txt = String(text || '').trim().slice(0, ZAPICH_MAX);
  if (!txt) throw new Error('Prázdný nápis');
  const font = await loadFont(fontUrl);
  const refH = (() => { const b = font.getPath('H', 0, 0, 100).getBoundingBox(); return b.y2 - b.y1; })();
  const s = CAP / refH;
  const path = font.getPath(txt, 0, 0, 100);
  let polys = pathToPolys(path).map(p => p.map(([x, y]) => [x * s, y * s]));
  const xs = polys.flat().map(v => v[0]), ys = polys.flat().map(v => v[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
  polys = polys.map(p => p.map(([x, y]) => [x - mx, y - my]));
  const tw = Math.max(...xs) - Math.min(...xs);
  const W = Math.max(46, tw + 10);
  const tris = [];
  extrude({ outer: ccw(rrect(W, H, TAB_R)), holes: [] }, 0, T, tris);                                  // štítek
  extrude({ outer: ccw([[-3.5, -H / 2 + 1], [-1.2, -H / 2 - STAKE], [1.2, -H / 2 - STAKE], [3.5, -H / 2 + 1]]), holes: [] }, 0, T, tris); // hrot
  // lem a písmena začínají kousek pod horní plochou štítku (překryv), aby se při slicování spojily do jednoho tělesa
  extrude({ outer: ccw(rrect(W - 0.04, H - 0.04, TAB_R - 0.02)), holes: [cw(rrect(W - 2 * RIM, H - 2 * RIM, TAB_R - RIM))] }, T - 0.2, T + RAISE, tris); // lem
  for (const sh of groupShapes(polys)) extrude(sh, T - 0.2, T + RAISE, tris);                          // písmena
  return { blob: toSTL(tris, txt), w: Math.round(W * 10) / 10, h: Math.round((H + STAKE - 1) * 10) / 10 };
}
