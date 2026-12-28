// Everything on show: Miumyu's photos in date order, one row, clockwise through the seven galleries.
import { ROOMS, DOORS, T, ROT, UP } from './rooms.js';
import { box, panel, surf, lathe, cyl, ball, rod, at, tilt, setRoom, spot, point, cylBlock, solids } from './build.js';
import { art } from './materials.js';
import { PHOTOS, Y2025, Y2026, BAYS } from './photos.js';
import { QUIZ } from './quizdata.js';
const GOLD = '#b98a3e', DARK = '#1b191b', ALL = [...Y2025, ...Y2026];
const SMALL = { castoria: 0.8, jincheon2: 0.8 }; // only small files exist, so they hang smaller
// side: n/s/e/w wall of a room; s along the wall
export function onWall(k, sd, s, y, fn) {
  const r = ROOMS[k];
  if (sd === 'n') at(s, y, r.z[0] + T, 0, 1, fn); if (sd === 's') at(s, y, r.z[1] - T, Math.PI, 1, fn);
  if (sd === 'w') at(r.x[0] + T, y, s, Math.PI / 2, 1, fn); if (sd === 'e') at(r.x[1] - T, y, s, -Math.PI / 2, 1, fn);
}
const LABEL = 0.3, LGAP = 0.13, month = (p) => +PHOTOS[p][1].slice(5, 7);
const photoLabel = (p) => { const [name, date, , work, by] = PHOTOS[p]; return art.label(name, (work ? work + ' · ' : '') + date, by && '사진 ' + by); };
const sizeOf = (list, h) => { const w = list.reduce((a, p) => a + h * PHOTOS[p][2], 0), m = list.length > 1 ? 0.012 : 0.07; return { w, m, W: w + 2 * m, H: h + 2 * m }; };
// One photo, or several edge to edge, in a slim walnut frame with a paper mount, centred on the local origin
function frame(list, h) {
  const { w, W, H } = sizeOf(list, h), col = '#4b3020', b = 0.045;
  box('black', W + 0.06, H + 0.06, 0.02, 0, -H / 2 - 0.03, 0.01, { col: '#15110f', cell: 1 });
  for (const q of [-1, 1]) { box('wood', W + 2 * b, b, 0.05, 0, q * (H / 2 + b / 2) - b / 2, 0.03, { col, bottom: true }); box('wood', b, H, 0.05, q * (W / 2 + b / 2), -H / 2, 0.03, { col }); }
  panel('white', [-W / 2, -H / 2, 0.034], [W, 0, 0], [0, H, 0], [0, 0, 1], { col: '#f3efe7' });
  let x = -w / 2; for (const p of list) { const pw = h * PHOTOS[p][2]; panel(art.real(p), [x, -h / 2, 0.037], [pw, 0, 0], [0, h, 0], [0, 0, 1], { fit: true, cell: 0.2 }); x += pw; }
  return { W, H };
}
// The clear stretches of a room's walls, clockwise from the wall on your left as you come in
function stretches(k) {
  const r = ROOMS[k], order = 'swne', i0 = order.indexOf(r.start), out = [];
  for (let i = 0; i < 4; i++) {
    const sd = order[(i0 + i) % 4], z = sd === 'n' || sd === 's', wall = z ? r.z[sd === 's' ? 1 : 0] : r.x[sd === 'e' ? 1 : 0], [lo, hi] = z ? r.x : r.z, up = sd === 'n' || sd === 'e';
    const holes = DOORS.filter((d) => d.axis === (z ? 'z' : 'x') && d.at === wall && d.c > lo && d.c < hi).sort((a, b) => a.c - b.c);
    let s = lo + T + 0.35; const parts = []; for (const d of holes) { parts.push([s, d.c - d.w / 2 - 0.6]); s = d.c + d.w / 2 + 0.6; } parts.push([s, hi - T - 0.35]);
    for (const [a, b] of up ? parts : parts.reverse()) out.push({ sd, from: up ? a : b, dir: up ? 1 : -1, len: b - a });
  }
  return out;
}
function gallery(k) {
  const r = ROOMS[k], [m0, m1] = r.months, items = [{ title: true, span: 2.4 }]; setRoom(k);
  for (const p of ALL) { const ym = PHOTOS[p][1].slice(0, 7); if (ym < m0 || ym > m1 || p === 'rukia_b' || p === 'rukia_c') continue; items.push({ list: p === 'rukia_a' ? ['rukia_a', 'rukia_b', 'rukia_c'] : [p] }); }
  const walls = stretches(k);
  const fit = (h, gap) => { // walk the walls in order; null when they run out
    const runs = walls.map(() => ({ it: [], used: 0 })); let w = 0;
    for (const it of items) { const span = it.title ? it.span : sizeOf(it.list, h * (SMALL[it.list[0]] || 1)).W + 0.09 + LGAP + LABEL; while (w < walls.length && runs[w].used + (runs[w].it.length ? gap : 0) + span > walls[w].len) w++; if (w === walls.length) return null; const q = runs[w]; q.used += (q.it.length ? gap : 0) + span; q.it.push({ ...it, span }); }
    return runs;
  };
  let h = 1.8, runs; while (!(runs = fit(h, 0.55)) && h > 0.9) h -= 0.05; if (!runs) { console.error('no wall left in', k); return; }
  let gap = 0.55; while (gap < 2.6) { const next = fit(h, gap + 0.05); if (!next) break; runs = next; gap += 0.05; }
  let last = 0;
  runs.forEach(({ it, used }, i) => {
    const w = walls[i], g = it.length > 1 ? Math.min(gap + 0.7, gap + (w.len - used) / it.length) : 0, total = used + (it.length - 1) * (g - gap); let s = (w.len - (it.length ? total : 0)) / 2;
    for (const q of it) {
      if (q.title) onWall(k, w.sd, w.from + w.dir * (s + q.span / 2), 1.75, () => { panel(art.title(r.name, r.en, r.ink), [-1.2, -0.415, 0.012], [2.4, 0, 0], [0, 0.83, 0], [0, 0, 1], { fit: true }); spot('b', [0, r.h - 2.5, 1.8], [0, 0, 0], '#ffe2b8', 13, 27, true); });
      else {
        const ph = h * (SMALL[q.list[0]] || 1), { W, H } = sizeOf(q.list, ph), y = Math.max(1.62, H / 2 + 0.62);
        onWall(k, w.sd, w.from + w.dir * (s + W / 2 + 0.045), y, () => {
          frame(q.list, ph); const lx = W / 2 + 0.045 + LGAP; box('white', LABEL, 0.16, 0.008, lx + LABEL / 2, -H / 2, 0.004, { col: '#f5f0e6', cell: 1, bottom: true }); panel(photoLabel(q.list[0]), [lx, -H / 2, 0.0095], [LABEL, 0, 0], [0, 0.16, 0], [0, 0, 1], { fit: true });
          const m = month(q.list[0]); if (m !== last) { last = m; panel(art.month(m + '월', r.ink), [-W / 2 - 0.045, H / 2 + 0.14, 0.012], [0.95, 0, 0], [0, 0.36, 0], [0, 0, 1], { fit: true }); }
          const up = r.h - 0.75 - y, big = Math.max(W, H); if (W > 2.2) for (const e of [-0.28, 0.28]) spot('b', [e * W, up, 2.1], [e * W, 0, 0], '#ffeeda', 26, 25, true); else spot('b', [0, up, 2.1], [0, 0, 0], '#ffeeda', 24 + 5 * big, 15 + 6 * big, true);
        });
      }
      s += q.span + g;
    }
  });
}
function bench(x, z, ry, w = 2.2) { at(x, 0, z, ry, 1, () => { box('leather', w, 0.12, 0.62, 0, 0.36, 0, { col: '#5a2d1c', solid: true }); box('wood', w - 0.06, 0.05, 0.56, 0, 0.31, 0, { col: '#6b4a30' }); for (const s of [-1, 1]) box('brass', 0.05, 0.31, 0.5, s * (w / 2 - 0.25), 0, 0, { col: '#3a3027' }); }); }
function stanchions(pts) { for (let i = 0; i < pts.length; i++) { const [x, z] = pts[i]; cyl('brass', 0.15, 0.03, x, 0, z, { col: GOLD }); cyl('brass', 0.022, 0.92, x, 0.03, z, { col: GOLD, segs: 12 }); ball('brass', 0.04, 0.04, 0.04, x, 0.97, z, { col: GOLD }); solids.push({ c: [x, z, 0.12] }); if (i) { const [a, b] = pts[i - 1]; solids.push({ b: [Math.min(a, x) - 0.03, Math.min(b, z), Math.max(a, x) + 0.03, Math.max(b, z)] }); surf('velvet', 8, 14, (u, v) => { const t = u * 2 * Math.PI, dx = x - a, dz = z - b, l = Math.hypot(dx, dz); return [a + dx * v - dz / l * Math.cos(t) * 0.02, 0.88 - 0.22 * (1 - (2 * v - 1) ** 2) + Math.sin(t) * 0.02, b + dz * v + dx / l * Math.cos(t) * 0.02]; }, { col: '#8a2a1c' }); } } }
// The small things every real gallery has
function fittings() {
  for (const k in ROOMS) {
    const r = ROOMS[k]; if (k === 'rot') continue; setRoom(k);
    for (const [fx, fz] of [[0.09, 0.14], [0.91, 0.86]]) { const x = r.x[0] + (r.x[1] - r.x[0]) * fx, z = r.z[0] + (r.z[1] - r.z[0]) * fz; tilt(x, r.h - 0.06, z, 0, 0, 0, () => lathe('white', [[0.001, 0], [0.05, 0.008], [0.07, 0.03], [0.07, 0.06]], 20, { smooth: true, col: '#efece4' })); }
    onWall(k, k === 'lobby' ? 's' : 'n', k === 'lobby' ? 10.6 : r.x[0] + 1.0, r.h - 1.2, () => { box('white', 0.07, 0.07, 0.16, 0, 0, 0.08, { col: '#dad6cc', bottom: true }); ball('black', 0.06, 0.06, 0.06, 0, -0.02, 0.17, { col: '#0d0e11' }); });
  }
  for (const d of DOORS) if (d.a !== 'rot' && d.b !== 'rot') for (const [room, dir] of [[d.b, 1], [d.a, -1]]) { setRoom(room); const ry = d.axis === 'z' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2), off = d.at + dir * T; at(d.axis === 'z' ? d.c : off, d.h + 0.52, d.axis === 'z' ? off : d.c, ry, 1, () => { box('white', 0.44, 0.17, 0.05, 0, 0, 0.025, { col: '#dedbd2', bottom: true }); panel('exit', [-0.205, 0.015, 0.0515], [0.41, 0, 0], [0, 0.14, 0], [0, 0, 1], { fit: true, one: true }); point('b', [0, 0.05, 0.35], '#4fe08a', 0.07, 3); }); }
}
// ---- upstairs: one bay of the drum per month of 2027, up to three rows, as large as the month allows
const BAYW = 3.3, FEET = 0.5, HEAD = 3.72, TAG = 0.24; // clear width, and the band of wall that photos may use above the floor
function rows(list, h) { // photos in reading order, broken into rows; null when they don't fit
  const out = [[]]; let w = 0;
  for (const p of list) { const s = sizeOf([p], h * (SMALL[p] || 1)).W + 0.09; if (w && w + 0.16 + s > BAYW) { out.push([]); w = 0; } if (s > BAYW) return null; w += (w ? 0.16 : 0) + s; out[out.length - 1].push(p); }
  return out.length * (h + 0.14 + 0.09 + TAG) + (out.length - 1) * 0.08 <= HEAD - FEET ? out : null;
}
// w: width of the thing hung, which must clear the curve of the wall at its ends
function bay(i, y, off, w, fn) { const a = i * Math.PI / 8 + off / ROT.r, r = ROT.r - 0.005 - w * w / 8 / ROT.r; at(Math.cos(a) * r, UP + y, Math.sin(a) * r, -a - Math.PI / 2, 1, fn); }
function hangBay(i, list, ink = '#fff2dc') {
  let h = 1.75, out; while (!(out = rows(list, h)) && h > 0.4) h -= 0.025; if (!out) { console.error('no wall left upstairs in bay', i); return; }
  const pitch = h + 0.14 + 0.09 + TAG + 0.08, used = out.length * pitch - 0.08; let top = Math.min(HEAD, 1.62 + used / 2 + TAG / 2); top = Math.max(top, FEET + used);
  for (const row of out) {
    const ws = row.map((p) => sizeOf([p], h * (SMALL[p] || 1)).W + 0.09), total = ws.reduce((a, b) => a + b, 0) + 0.16 * (row.length - 1); let s = -total / 2;
    row.forEach((p, j) => { const ph = h * (SMALL[p] || 1), H = ph + 0.14; bay(i, top - 0.045 - (h + 0.14) / 2, s + ws[j] / 2, ws[j], () => {
      frame([p], ph); box('white', LABEL, 0.16, 0.008, 0, -H / 2 - 0.045 - 0.2, 0.004, { col: '#f5f0e6', cell: 1, bottom: true }); panel(photoLabel(p), [-LABEL / 2, -H / 2 - 0.245, 0.0095], [LABEL, 0, 0], [0, 0.16, 0], [0, 0, 1], { fit: true });
    }); s += ws[j] + 0.16; });
    top -= pitch;
  }
}
function upstairs() {
  setRoom('rot');
  BAYS.forEach((b, i) => {
    if (b.stair) return;
    const word = (key, y, w, h) => surf(key, 14, 5, (u, v) => { const a = i * Math.PI / 8 + (u - 0.5) * w / ROT.r, r = ROT.r - (some || !b.month ? 0.02 : 0.1); return [Math.cos(a) * r, UP + y + (v - 0.5) * h, Math.sin(a) * r]; }), some = b.list.length > 0;
    if (b.month) { if (some) { hangBay(i, b.list); word(art.bay(b.month + '월', '2027'), 4.08, 0.95, 0.546); } else word(art.bay(b.month + '월', '2027'), 1.75, 1.1, 0.6325); }
    else { // the year, and the costume of the year
      const [t, sub, later] = b.lead ? ['2027', '새 사진이 걸릴 자리', '밍뮤'] : ['올해의 최고 코스', '연말 투표로 정해요', '2027년 투표 1위'];
      if (some) { hangBay(i, b.list); word(art.title(t, later), 4.02, 1.75, 0.605); }
      else word(art.title(t, sub), 1.95, 3.1, 1.07);
    }
    // a picture light on the cornice for every bay
    const a = i * Math.PI / 8, r = ROT.r; at(Math.cos(a) * r, UP, Math.sin(a) * r, -a - Math.PI / 2, 1, () => spot('b', [0, 4.35, 2.5], [0, 1.75, 0], '#ffe6c4', 30, 31, true));
  });
}
export function buildExhibits() {
  fittings();
  // ---- rotunda: a four-sided pillar of photos on the plinth and eight photo slabs around the ambulatory
  setRoom('rot');
  at(0, 0, 0, 0, 1, () => { lathe('marble', [[2.2, 0], [2.2, 0.16], [1.75, 0.16], [1.75, 0.32], [1.15, 0.32], [1.05, 0.42], [1.05, 0.72], [1.18, 0.78], [1.18, 0.88], [0.001, 0.88]], 72, { col: '#e6dccb', nv: 3 }); cylBlock(0, 0, 1.75, 0, 0.3, false); cylBlock(0, 0, 1.1, 0.3, 0.88, false); });
  solids.push({ c: [0, 0, 2.2], h: 0.16 }, { c: [0, 0, 1.75], h: 0.32 }, { c: [0, 0, 1.18] }); // two steps, then the pedestal
  // four-sided pillar: one main photo to a face, the first towards the entrance, then anticlockwise seen from above
  const S = 1.62, Y0 = 0.88; box('marble', S, 2.3, S, 0, Y0, 0, { col: '#ddd2c0' }); box('marble', S + 0.12, 0.1, S + 0.12, 0, Y0 + 2.3, 0, { col: '#e6dccb', bottom: true });
  [['p239', 1.75], ['p212', 1.75], ['sandrone', 1.65], ['p234', 1.75]].forEach(([p, h], i) => at(0, 0, 0, i * Math.PI / 2, 1, () => {
    tilt(0, 2.1, S / 2, 0, 0, 0, () => frame([p], h)); panel(photoLabel(p), [-0.13, Y0 + 0.03, S / 2 + 0.012], [0.26, 0, 0], [0, 0.138, 0], [0, 0, 1], { fit: true }); spot('b', [0, 5.7, 7.1], [0, 2, 0.8], '#ffeedd', 85, 15, true);
  }));
  panel(art.plaque('밍뮤 전시관', 'MINGMYU MUSEUM'), [-0.42, 0.45, 1.062], [0.84, 0, 0], [0, 0.25, 0], [0, 0, 1], { fit: true });
  const AROUND = ['orihime', 'p213', 'p230', 'p203', 'p200', 'p237', 'p214', 'p122'];
  AROUND.forEach((p, i) => { const a = (Math.floor(i / 2) + (i % 2 ? 0.75 : 0.25)) * Math.PI / 2; at(Math.cos(a) * 9.75, 0, Math.sin(a) * 9.75, -a - Math.PI / 2, 1, () => {
    box('marble', 1.7, 0.16, 0.6, 0, 0, 0, { col: '#d9cdb9' }); box('marble', 1.54, 2.35, 0.24, 0, 0.16, 0, { col: '#e0d6c5' }); for (const s of [-0.6, 0, 0.6]) for (const back of [0, -0.45]) cylBlock(s, back, 0.3, 0, 0.2, true, false); // nobody squeezes in behind
    tilt(0, 1.52, 0.12, 0, 0, 0, () => frame([p], 1.6)); panel(photoLabel(p), [-0.15, 0.36, 0.126], [0.3, 0, 0], [0, 0.16, 0], [0, 0, 1], { fit: true }); spot('b', [0, 4.9, 2.2], [0, 1.5, 0.1], '#ffeeda', 30, 24, true); }); });
  upstairs();
  // ---- lobby
  setRoom('lobby');
  at(6.8, 0, 15.6, -Math.PI / 2, 1, () => { box('marble', 4.2, 1.02, 0.7, 0, 0, 0.3, { col: '#d9c7ab', solid: true }); box('wood', 4.4, 0.06, 0.95, 0, 1.02, 0.24, { col: '#6b4326' }); box('brass', 4.2, 0.05, 0.02, 0, 0.12, 0.66, { col: GOLD }); panel(art.plaque('안내 데스크', 'INFORMATION'), [-0.7, 0.42, 0.656], [1.4, 0, 0], [0, 0.42, 0], [0, 0, 1], { fit: true }); box('black', 0.5, 0.32, 0.03, 1.2, 1.2, 0, { col: DARK }); cyl('black', 0.1, 0.12, 1.2, 1.08, 0, { col: DARK }); for (let i = 0; i < 3; i++) box('white', 0.12, 0.2, 0.05, -1.6 + i * 0.18, 1.08, 0.45, { col: ['#c2410c', '#e9d9bd', '#46606e'][i] }); for (const x of [-1.3, 0, 1.3]) spot('b', [x, 4.6, 1.3], [x, 0.9, 0.4], '#ffdfb4', 15, 26, true); });
  stanchions([[-1.9, 20.4], [-1.9, 18.6], [-1.9, 16.8]]); stanchions([[1.9, 20.4], [1.9, 18.6], [1.9, 16.8]]);
  bench(-8.2, 14.6, 0, 2.6); bench(-8.2, 19.4, 0, 2.6);
  for (const s of [-1, 1]) onWall('lobby', 'n', s * 5.2, 0, () => { panel(art.banner(s < 0 ? '2025' : '2026', s < 0 ? '전시실 2 · 3 · 4' : '전시실 4 – 8', s < 0 ? '#8f2f12' : '#2f4a46'), [-0.8, 1.5, 0.07], [1.6, 0, 0], [0, 3.6, 0], [0, 0, 1], { fit: true }); rod('brass', [-0.95, 5.13, 0.07], [0.95, 5.13, 0.07], 0.025, 0.025, { col: GOLD }); spot('b', [0, 5.7, 2], [0, 3.1, 0], '#ffe2b8', 26, 34, true); });
  // the way into the quiz, left of the door to the dome hall
  onWall('lobby', 'n', -3.05, 1.62, () => {
    const S = 0.74, m = 0.06, W = S + 2 * m, b = 0.045, col = '#4b3020'; for (const q of [-1, 1]) { box('wood', W + 2 * b, b, 0.05, 0, q * (W / 2 + b / 2) - b / 2, 0.03, { col, bottom: true }); box('wood', b, W, 0.05, q * (W / 2 + b / 2), -W / 2, 0.03, { col }); }
    panel('white', [-W / 2, -W / 2, 0.034], [W, 0, 0], [0, W, 0], [0, 0, 1], { col: '#f3efe7' }); panel(art.quiz('homura', QUIZ.find((q) => q.k === 'homura').spot), [-S / 2, -S / 2, 0.037], [S, 0, 0], [0, S, 0], [0, 0, 1], { fit: true, cell: 0.2 });
    box('brass', 0.72, 0.216, 0.012, 0, -W / 2 - 0.36, 0.006, { col: GOLD, bottom: true }); panel(art.plaque('누구 코스게?', '코스 맞히기'), [-0.35, -W / 2 - 0.357, 0.0135], [0.7, 0, 0], [0, 0.21, 0], [0, 0, 1], { fit: true });
    spot('b', [0, 3.2, 2.0], [0, -0.1, 0], '#ffe9cc', 26, 17, true);
  });
  onWall('lobby', 'w', 13.95, 1.9, () => { box('wood', 1.9, 1.5, 0.05, 0, -0.75, 0.025, { col: '#5a3a24', bottom: true }); panel(art.map(), [-0.88, -0.68, 0.055], [1.76, 0, 0], [0, 1.36, 0], [0, 0, 1], { fit: true }); spot('b', [0, 3.6, 1.7], [0, 0, 0], '#ffe2b8', 17, 24, true); });
  // ---- seven galleries
  for (const k in ROOMS) if (ROOMS[k].months) gallery(k);
  for (const [k, x, z] of [['g2', -20, 17], ['g4', -20, -17], ['g6', 20, -17], ['g8', 20, 17]]) { setRoom(k); bench(x - 2.3, z, 0, 2.4); bench(x + 2.3, z, 0, 2.4); }
  setRoom('g5'); bench(-5, -17, 0, 2.6); bench(5, -17, 0, 2.6);
  for (const [k, x] of [['g3', -20], ['g7', 20]]) { setRoom(k); for (const z of [-6, 0, 6]) bench(x, z, Math.PI / 2, 2.6); }
}
