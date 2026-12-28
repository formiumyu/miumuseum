// The building: walls, floors, ceilings, the domed rotunda, trims and glazing.
import { ROOMS, DOORS, WINDOWS, T, ROT, UP, STAIR, TOWERS, stairAt, stairH } from './rooms.js';
import { BAYS } from './photos.js';
import { panel, box, surf, lathe, rod, at, tilt, setRoom, occl, solids, portals, area, spot, point, cylBlock, ball } from './build.js';
import { art } from './materials.js';
const WHITE = '#e9e2d5', STONE = '#e6dccb';
const strip = (axis, face, dir, s0, s1, y, h, out, col = WHITE, mat = 'white') => { // long trim along a wall
  const L = s1 - s0, c = (s0 + s1) / 2; if (L <= 0) return;
  if (axis === 'z') box(mat, L, h, out, c, y, face + dir * out / 2, { col }); else box(mat, out, h, L, face + dir * out / 2, y, c, { col });
};
function side(k, axis, at0, dir) {
  const r = ROOMS[k], H = r.h, face = at0 + dir * T, rng = axis === 'z' ? r.x : r.z, s0 = rng[0] + T, s1 = rng[1] - T;
  const holes = [...DOORS, ...WINDOWS].filter((d) => d.axis === axis && d.at === at0 && d.c > s0 && d.c < s1).sort((a, b) => a.c - b.c);
  const P = (a, b, y0, y1) => b - a > 0.001 && (axis === 'z' ? panel('plaster', [a, y0, face], [b - a, 0, 0], [0, y1 - y0, 0], [0, 0, dir], { col: r.wall }) : panel('plaster', [face, y0, a], [0, 0, b - a], [0, y1 - y0, 0], [dir, 0, 0], { col: r.wall }));
  let s = s0;
  for (const d of holes) {
    const a = d.c - d.w / 2, b = d.c + d.w / 2; P(s, a, 0, H); P(a, b, d.h, H);
    strip(axis, face, dir, s, a - 0.3, 0, 0.26, 0.05); strip(axis, face, dir, s, a - 0.3, 0.26, 0.05, 0.03);
    // stone casing
    for (const q of [a - 0.15, b + 0.15]) strip(axis, face, dir, q - 0.15, q + 0.15, 0, d.h, 0.09, STONE);
    strip(axis, face, dir, a - 0.3, b + 0.3, d.h, 0.34, 0.11, STONE); strip(axis, face, dir, a - 0.42, b + 0.42, d.h + 0.34, 0.1, 0.2, STONE); strip(axis, face, dir, a - 0.36, b + 0.36, d.h + 0.28, 0.06, 0.15, STONE);
    s = b;
  }
  P(s, s1, 0, H); strip(axis, face, dir, s + (holes.length ? 0.3 : 0), s1, 0, 0.26, 0.05); strip(axis, face, dir, s + (holes.length ? 0.3 : 0), s1, 0.26, 0.05, 0.03);
  strip(axis, face, dir, s0, s1, H - 0.16, 0.16, 0.34); strip(axis, face, dir, s0, s1, H - 0.28, 0.12, 0.22); strip(axis, face, dir, s0, s1, H - 0.42, 0.14, 0.1); strip(axis, face, dir, s0, s1, H - 0.95, 0.05, 0.05);
}
function wallBoxes(axis, at0, from, to, holes, H) {
  const put = (a, b, y0, y1, solid) => { if (b - a < 0.01) return; const q = axis === 'z' ? [a, y0, at0 - T, b, y1, at0 + T] : [at0 - T, y0, a, at0 + T, y1, b]; occl.push({ b: q, own: 0 }); if (solid) solids.push({ b: [q[0], q[2], q[3], q[5]] }); };
  let s = from; for (const d of holes.sort((a, b) => a.c - b.c)) { put(s, d.c - d.w / 2, 0, H, true); put(d.c - d.w / 2, d.c + d.w / 2, d.h, H, false); s = d.c + d.w / 2; } put(s, to, 0, H, true);
}
// Glazed ceiling lantern: the hole, its well, bars and the glass
function skylight(k, x, z, w, d, nu, nv, moon, L) {
  const H = ROOMS[k].h, top = H + 1.1, a = x - w / 2, b = z - d / 2;
  panel('white', [a, H, b], [w, 0, 0], [0, 1.1, 0], [0, 0, 1], { col: WHITE }); panel('white', [a, H, b + d], [w, 0, 0], [0, 1.1, 0], [0, 0, -1], { col: WHITE });
  panel('white', [a, H, b], [0, 0, d], [0, 1.1, 0], [1, 0, 0], { col: WHITE }); panel('white', [a + w, H, b], [0, 0, d], [0, 1.1, 0], [-1, 0, 0], { col: WHITE });
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = 0.9 + 0.2 * Math.abs(Math.sin(i * 12.9 + j * 78.2)); panel('glow', [a + w * i / nu, top, b + d * j / nv], [w / nu, 0, 0], [0, 0, d / nv], [0, -1, 0], { one: true, gn: [0.018 * q, 0.04 * q, 0.085 * q], gl: [1.45 * q, 1.46 * q, 1.42 * q] }); }
  for (let i = 0; i <= nu; i++) box('white', 0.09, 0.14, d, a + w * i / nu, top - 0.15, z, { col: '#cfc8bc', cell: 1 }); for (let i = 0; i <= nv; i++) box('white', w, 0.1, 0.07, x, top - 0.12, b + d * i / nv, { col: '#cfc8bc', cell: 1 });
  for (const s of [-1, 1]) { box('white', w + 0.5, 0.12, 0.25, x, H - 0.1, z + s * (d / 2 + 0.125), { col: WHITE }); box('white', 0.25, 0.12, d, x + s * (w / 2 + 0.125), H - 0.1, z, { col: WHITE }); }
  area('l', x, H + 0.3, z, w, d, Math.max(2, Math.round(w / 3)), Math.max(2, Math.round(d / 3)), '#fff4e2', L);
  if (moon) portals.push({ room: k, y: top, u0: a, v0: b, w, h: d, nu, nv, bar: 0.06 });
  // ceiling around the hole
  const r = ROOMS[k], x0 = r.x[0], x1 = r.x[1], z0 = r.z[0], z1 = r.z[1], C = (p, q, m, n) => panel('white', [p, H, m], [q - p, 0, 0], [0, 0, n - m], [0, -1, 0], { col: '#ddd6c9' });
  C(x0, x1, z0, b); C(x0, x1, b + d, z1); C(x0, a, b, b + d); C(a + w, x1, b, b + d);
}
export function buildShell() {
  for (const at0 of [-22, 22]) wallBoxes('z', at0, -28.3, 28.3, at0 > 0 ? WINDOWS.map((w) => w) : [], 9);
  for (const w of WINDOWS) solids.push({ b: [w.c - w.w / 2, 22, w.c + w.w / 2, 22.3] });
  for (const at0 of [-28, 28]) wallBoxes('x', at0, -22.3, 22.3, [], 9);
  for (const at0 of [-12, 12]) { wallBoxes('z', at0, -28, 28, DOORS.filter((d) => d.axis === 'z' && d.at === at0), 9); wallBoxes('x', at0, -22, 22, DOORS.filter((d) => d.axis === 'x' && d.at === at0), 9); }
  for (const k in ROOMS) {
    const r = ROOMS[k]; setRoom(k); if (k === 'rot') continue;
    panel(r.floor, [r.x[0], 0, r.z[0]], [r.x[1] - r.x[0], 0, 0], [0, 0, r.z[1] - r.z[0]], [0, 1, 0], { cell: ['lobby', 'g3', 'g7'].includes(k) ? 0.16 : 0.26, col: '#ffffff' });
    side(k, 'z', r.z[0], 1); side(k, 'z', r.z[1], -1); side(k, 'x', r.x[0], 1); side(k, 'x', r.x[1], -1);
  }
  setRoom('g3'); skylight('g3', -20, 0, 8, 16, 4, 8, true, 0.95);
  setRoom('g7'); skylight('g7', 20, 3, 8, 12, 4, 6, true, 0.95);
  setRoom('lobby'); skylight('lobby', 0, 16.6, 14, 4, 7, 2, false, 1.3);
  setRoom('g2'); skylight('g2', -20, 17, 9, 4, 5, 2, false, 1.1);
  setRoom('g4'); skylight('g4', -20, -17, 9, 4, 5, 2, false, 1.1);
  setRoom('g5'); skylight('g5', 0, -17, 14, 4, 7, 2, false, 0.9);
  setRoom('g8'); skylight('g8', 20, 17, 9, 4, 5, 2, false, 1.2);
  setRoom('g6'); skylight('g6', 20, -17, 9, 4, 5, 2, false, 1.1);
  // doorway linings
  for (const d of DOORS) {
    const rot = d.a === 'rot' || d.b === 'rot'; setRoom(rot ? 'rot' : d.a);
    let m0 = d.at - T, m1 = d.at + T; if (rot) { if (d.at > 0) m0 = 10.44; else m1 = -10.44; }
    const L = m1 - m0, a = d.c - d.w / 2, b = d.c + d.w / 2, o = { col: STONE };
    if (d.axis === 'z') { panel('marble', [a, 0, m0], [0, 0, L], [0, d.h, 0], [1, 0, 0], o); panel('marble', [b, 0, m0], [0, 0, L], [0, d.h, 0], [-1, 0, 0], o); panel('white', [a, d.h, m0], [d.w, 0, 0], [0, 0, L], [0, -1, 0], o); panel('stone', [a, 0.004, m0], [d.w, 0, 0], [0, 0, L], [0, 1, 0], { col: '#b9a48c' }); }
    else { panel('marble', [m0, 0, a], [L, 0, 0], [0, d.h, 0], [0, 0, 1], o); panel('marble', [m0, 0, b], [L, 0, 0], [0, d.h, 0], [0, 0, -1], o); panel('white', [m0, d.h, a], [L, 0, 0], [0, 0, d.w], [0, -1, 0], o); panel('stone', [m0, 0.004, a], [L, 0, 0], [0, 0, d.w], [0, 1, 0], { col: '#b9a48c' }); }
  }
  // entrance glazing
  setRoom('lobby');
  for (const w of WINDOWS) {
    const a = w.c - w.w / 2, z = 22.12;
    panel('marble', [a, 0, 21.7], [0, 0, 0.5], [0, w.h, 0], [1, 0, 0], { col: STONE }); panel('marble', [a + w.w, 0, 21.7], [0, 0, 0.5], [0, w.h, 0], [-1, 0, 0], { col: STONE }); panel('white', [a, w.h, 21.7], [w.w, 0, 0], [0, 0, 0.5], [0, -1, 0], { col: STONE });
    for (let j = 0; j < 4; j++) { const g = [0.02 + 0.012 * (3 - j), 0.04 + 0.018 * (3 - j), 0.085 + 0.025 * (3 - j)]; panel('glow', [a, w.h * j / 4, z], [w.w, 0, 0], [0, w.h / 4, 0], [0, 0, -1], { one: true, gn: g, gl: g }); }
    for (let i = 0; i <= 4; i++) box('brass', 0.08, w.h, 0.1, a + w.w * i / 4, 0, z - 0.06, { col: '#4a3a26' }); for (const y of [0, 2.5, 3.8, w.h - 0.08]) box('brass', w.w, y ? 0.09 : 0.22, 0.1, w.c, y, z - 0.06, { col: '#4a3a26' });
    if (w.c === 0) for (const s of [-1, 1]) rod('brass', [s * 0.14, 0.95, z - 0.17], [s * 0.14, 1.6, z - 0.17], 0.018, 0.018, { col: '#c79a4d' });
    portals.push({ room: 'lobby', z: 22, u0: a, v0: 0.22, w: w.w, h: w.h - 0.3, nu: 4, nv: 4, bar: 0.05 });
  }
  buildRotunda();
}
const ring = (mat, pts, segs = 120, opt = {}) => { for (let i = 1; i < pts.length; i++) { const p = pts[i - 1], q = pts[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.4)); surf(mat, segs, n, (u, v) => { const r = p[0] + (q[0] - p[0]) * v, a = u * 2 * Math.PI; return [Math.cos(a) * r, p[1] + (q[1] - p[1]) * v, Math.sin(a) * r]; }, { su: 24, sv: 1, ...opt }); } };
function column() {
  lathe('marble', [[0.62, 0], [0.62, 0.14]], 28, { col: STONE }); lathe('marble', [[0.62, 0.14], [0.01, 0.14]], 28, { col: STONE });
  lathe('marble', [[0.55, 0.14], [0.6, 0.2], [0.57, 0.28], [0.48, 0.32], [0.46, 0.36], [0.51, 0.41], [0.49, 0.47], [0.42, 0.5]], 32, { smooth: true, col: STONE });
  surf('marble', 100, 8, (u, v) => { const a = u * 2 * Math.PI, fl = 0.028 * Math.pow(Math.abs(Math.sin(a * 10)), 0.6), r = 0.415 - 0.055 * Math.pow(v, 1.7) - 0.028 + fl; return [Math.cos(a) * r, 0.5 + v * 4.35, Math.sin(a) * r]; }, { flip: true, su: 1.6, sv: 2.7, col: STONE });
  lathe('marble', [[0.36, 4.83], [0.41, 4.87], [0.38, 4.92], [0.46, 5.05], [0.48, 5.1]], 28, { smooth: true, col: STONE });
  for (const s of [-1, 1]) { rod('marble', [s * 0.42, 5.02, -0.42], [s * 0.42, 5.02, 0.42], 0.155, 0.155, { segs: 20, col: STONE }); for (const e of [-1, 1]) { tilt(s * 0.42, 5.02, e * 0.42, e * Math.PI / 2, 0, 0, () => { lathe('marble', [[0.155, 0], [0.12, 0.02], [0.11, 0.005], [0.07, 0.005], [0.06, 0.025], [0.001, 0.035]], 20, { col: STONE }); }); } }
  box('marble', 1.06, 0.1, 0.8, 0, 5.12, 0, { col: STONE }); box('marble', 1.12, 0.18, 1.0, 0, 5.22, 0, { col: STONE });
  cylBlock(0, 0, 0.44, 0, 5.4);
}
function buildRotunda() {
  setRoom('rot'); const R = ROT.r, half = Math.asin(1.7 / R), wall = ROOMS.rot.wall, tau = Math.PI * 2;
  panel('stone', [-12, 0, -12], [24, 0, 0], [0, 0, 24], [0, 1, 0], { cell: 0.24 });
  const flat = (r0, r1, col, y = 0.008) => surf('marble', 120, Math.ceil((r1 - r0) / 0.3), (u, v) => { const r = r0 + (r1 - r0) * v, a = u * tau; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, { su: 20, sv: (r1 - r0) / 1.6, flip: true, col });
  flat(6.55, 6.95, '#5a3427'); flat(4.1, 4.3, '#5a3427'); flat(2.3, 4.1, '#cdb493');
  for (let i = 0; i < 16; i++) { const a = i * tau / 16; surf('marble', 4, 4, (u, v) => { const r = 4.35 + v * 2.15, w = (u - 0.5) * 0.7 * (1 - Math.abs(2 * v - 1)); return [Math.cos(a) * r - Math.sin(a) * w, 0.012, Math.sin(a) * r + Math.cos(a) * w]; }, { flip: false, col: i % 2 ? '#8d4a30' : '#5a3427' }); }
  for (let q = 0; q < 4; q++) {
    const a0 = q * tau / 4 + half, a1 = (q + 1) * tau / 4 - half, arc = (a, b, y0, y1, nu, nv) => surf('plaster', nu, nv, (u, v) => { const t = a + (b - a) * u; return [Math.cos(t) * R, y0 + (y1 - y0) * v, Math.sin(t) * R]; }, { col: wall, su: (b - a) * R / 2, sv: (y1 - y0) / 2 });
    const mid = (a0 + a1) / 2, dh = Math.asin(STAIR.door / R), runs = q < 2 ? [[a0, mid - dh], [mid + dh, a1]] : [[a0, a1]]; // the two quarters towards the lobby open to the stairs
    for (const [a, b] of runs) arc(a, b, 0, 5.4, Math.ceil(44 / runs.length), 16); if (q < 2) arc(mid - dh, mid + dh, STAIR.doorH, 5.4, 5, 9); arc(a0 - 2 * half, a0, 4.2, 5.4, 10, 4);
    const trim = (y, h, o) => runs.forEach(([a0, a1], n) => { const e0 = n ? 0.015 : 0.03, e1 = n < runs.length - 1 ? 0.015 : 0.03; const f = (r0, r1, y0, y1) => surf('marble', 44, 1, (u, v) => { const t = a0 + e0 + (a1 - a0 - e0 - e1) * u, r = r0 + (r1 - r0) * v; return [Math.cos(t) * r, y0 + (y1 - y0) * v, Math.sin(t) * r]; }, { col: STONE, su: 8, sv: 0.2 }); f(R - o, R - o, y, y + h); f(R - o, R, y + h, y + h); });
    trim(0, 0.35, 0.08); trim(1.05, 0.07, 0.07);
    const p = q * tau / 4; at(0, 0, 0, -p, 1, () => { for (const s of [-1, 1]) box('marble', 0.34, 4.2, 0.36, 10.36, 0, s * 1.88, { col: STONE }); box('marble', 0.36, 0.4, 4.3, 10.34, 4.2, 0, { col: STONE }); box('marble', 0.5, 0.1, 4.6, 10.3, 4.6, 0, { col: STONE }); });
  }
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { occl.push({ b: [Math.min(sx * 1.72, sx * 4), 0, Math.min(sz * 10.5, sz * 11.8), Math.max(sx * 1.72, sx * 4), 9, Math.max(sz * 10.5, sz * 11.8)], own: 0 }); occl.push({ b: [Math.min(sx * 10.5, sx * 11.8), 0, Math.min(sz * 1.72, sz * 4), Math.max(sx * 10.5, sx * 11.8), 9, Math.max(sz * 1.72, sz * 4)], own: 0 }); }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * tau / 16; at(Math.cos(a) * ROT.colR, 0, Math.sin(a) * ROT.colR, -a + Math.PI / 2, 1, column); }
  // entablature, gallery floor and balustrade
  ring('white', [[R, 5.4], [7.42, 5.4], [7.42, 5.62], [7.36, 5.62], [7.36, 5.86], [7.2, 5.92], [7.2, 6.02], [7.05, 6.06], [7.05, 6.22]], 120, { col: STONE }); ring('white', [[7.05, UP], [7.5, UP]], 120, { col: STONE });
  surf('stone', 160, 12, (u, v) => { const r = 7.5 + (R - 7.5) * v, a = u * tau; return [Math.cos(a) * r, UP, Math.sin(a) * r]; }, { su: 18, sv: 1 });
  for (let i = 0; i < 112; i++) { const a = i * tau / 112; tilt(Math.cos(a) * 7.35, 6.22, Math.sin(a) * 7.35, 0, 0, 0, () => lathe('white', [[0.05, 0.1], [0.075, 0.28], [0.035, 0.55], [0.05, 0.78]], 7, { smooth: true, col: STONE })); }
  ring('white', [[7.45, 6.99], [7.25, 6.99], [7.25, 7.12], [7.47, 7.12], [7.47, 6.99]], 120, { col: STONE }); ring('white', [[7.25, 6.22], [7.25, 6.34], [7.45, 6.34], [7.45, 6.22]], 120, { col: STONE });
  for (const s of [-1, 1]) { occl.push({ b: [s > 0 ? 7.3 : -10.7, 5.5, -10.7, s > 0 ? 10.7 : -7.3, 6.1, 10.7], own: 0 }, { b: [-7.3, 5.5, s > 0 ? 7.3 : -10.7, 7.3, 6.1, s > 0 ? 10.7 : -7.3], own: 0 }); for (const q of [-1, 1]) occl.push({ b: [s > 0 ? 5.3 : -7.3, 5.5, q > 0 ? 5.3 : -7.3, s > 0 ? 7.3 : -5.3, 6.1, q > 0 ? 7.3 : -5.3], own: 0 }); }
  // upper drum with pilasters and blind niches
  const drum = (d0, d1, y0, y1) => { const a = d0 * tau / 360, b = d1 * tau / 360; surf('plaster', Math.ceil((d1 - d0) / 2.5), Math.ceil((y1 - y0) / 0.35), (u, v) => { const t = a + (b - a) * u; return [Math.cos(t) * R, y0 + (y1 - y0) * v, Math.sin(t) * R]; }, { col: '#b8694a', su: (b - a) * R / 2, sv: (y1 - y0) / 2 }); };
  const dd = Math.asin(STAIR.door / R) * 360 / tau; drum(135 + dd, 405 - dd, UP, 10.9); drum(45 + dd, 135 - dd, UP, 10.9); for (const d of [45, 135]) drum(d - dd, d + dd, UP + STAIR.doorH, 10.9);
  for (let i = 0; i < 16; i++) {
    const a = (i + 0.5) * tau / 16; at(0, 0, 0, -a, 1, () => { box('white', 0.2, 4.4, 0.62, R - 0.09, 6.4, 0, { col: STONE }); box('white', 0.28, 0.2, 0.78, R - 0.12, 10.5, 0, { col: STONE }); });
    if (BAYS[i].month && !BAYS[i].list.length) at(0, 0, 0, -i * tau / 16, 1, () => {
      const nx = R - 0.02; surf('plaster', 12, 14, (u, v) => { const t = (u - 0.5) * Math.PI, w = 0.72, y = 6.9 + v * 2.9, top = 9.1, k = y > top ? Math.sqrt(Math.max(0, 1 - ((y - top) / 0.7) ** 2)) : 1; return [nx - 0.06 + Math.cos(t) * 0.05 * k, y, Math.sin(t) * w * k]; }, { col: '#7c3f2b' });
      for (const s of [-1, 1]) box('white', 0.1, 2.25, 0.1, nx - 0.07, 6.85, s * 0.78, { col: STONE }); box('white', 0.16, 0.1, 1.9, nx - 0.08, 6.78, 0, { col: STONE });
      surf('white', 14, 1, (u, v) => { const t = u * Math.PI, r = 0.72 + v * 0.14; return [nx - 0.12, 9.1 + Math.sin(t) * r, Math.cos(t) * r]; }, { col: STONE, flip: true });
    });
  }
  ring('white', [[R, 10.7], [R - 0.12, 10.7], [R - 0.12, 10.95], [R - 0.3, 11.05], [R - 0.3, 11.15], [R - 0.5, 11.25], [R - 0.5, 11.4], [R, 11.4]], 120, { col: STONE });
  TOWERS.forEach(tower);
  // coffered dome
  const pm = Math.acos(ROT.oculus / R), CN = 24, RN = 5;
  const coffer = (u, v) => { const cu = (u * CN + 10) % 1, vv = Math.min(1, Math.max(0, (v - 0.04) / 0.84)), cv = (vv * RN) % 1, m = vv > 0 && vv < 1 ? Math.min(cu, 1 - cu, cv, 1 - cv) : 0, k = (a, w) => Math.min(1, Math.max(0, (m - a) / w)); return 1 - 0.34 * k(0.09, 0.1) - 0.3 * k(0.25, 0.09) + 0.16 * (cv > 0.5 ? k(0.09, 0.1) : 0); };
  surf('white', CN * 12, RN * 14, (u, v) => {
    const ph = pm * v, cu = (u * CN + 10) % 1, vv = Math.min(1, Math.max(0, (v - 0.04) / 0.84)), cv = (vv * RN) % 1, m = Math.min(cu, 1 - cu, cv, 1 - cv), inside = vv > 0 && vv < 1;
    const d = inside ? 0.3 * Math.min(1, Math.max(0, (m - 0.1) / 0.09)) * 0.6 + 0.3 * Math.min(1, Math.max(0, (m - 0.26) / 0.07)) * 0.4 : 0, r = R + d, a = u * tau; return [Math.cos(a) * Math.cos(ph) * r, 11.4 + Math.sin(ph) * (ROT.domeH + d), Math.sin(a) * Math.cos(ph) * r];
  }, { col: '#e8dfcf', shade: coffer });
  const oy = 11.4 + Math.sin(pm) * ROT.domeH; ring('white', [[2.35, oy], [1.95, oy - 0.05], [1.95, oy + 0.9]], 48, { col: STONE });
  surf('glow', 32, 1, (u, v) => { const a = u * tau, r = 2 * v; return [Math.cos(a) * r, oy + 0.85, Math.sin(a) * r]; }, { flip: false, gn: [0.09, 0.15, 0.28], gl: [2.2, 2.1, 1.95] });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; rod('brass', [Math.cos(a) * 2, oy + 0.75, Math.sin(a) * 2], [-Math.cos(a) * 2, oy + 0.75, -Math.sin(a) * 2], 0.05, 0.05, { col: '#4a3a26' }); }
  spot('n', [0, oy, 0], [0, 0, 0], '#8fb4ff', 330, 24); spot('l', [0, oy, 0], [0, 0, 0], '#f8f6f4', 760, 50); lights50();
  function lights50() { for (let i = 0; i < 8; i++) { const a = (i + 0.5) * tau / 8; point('l', [Math.cos(a) * 9, 5.1, Math.sin(a) * 9], '#ffe9d0', 3.2, 8); point('l', [Math.cos(a) * 9, 7, Math.sin(a) * 9], '#ffe9d0', 9, 14); } for (let i = 0; i < 4; i++) { const a = (i + 0.5) * tau / 4; point('n', [Math.cos(a) * 9.2, 6.7, Math.sin(a) * 9.2], '#ffb066', 3.2, 11); } }
}
// A round stair between the dome hall and the corner of its square: two turns around a core, a doorway on each floor
function tower(T) {
  const S = STAIR, R = ROT.r, PALE = '#efe6d8', P = (t, r, y) => stairAt(T, t, r, y), k = (n) => (T.s < 0) !== !!n; // k(1): the face turned away from the plain side
  const a = Math.atan2(T.z, T.x), half = Math.asin(S.door / S.r) * 180 / Math.PI, span = S.r - S.core;
  const wall = (t0, t1, y0, y1) => surf('plaster', Math.ceil((t1 - t0) / 7), Math.ceil((y1 - y0) / 0.3), (u, v) => P(t0 + (t1 - t0) * u, S.r, y0 + (y1 - y0) * v), { col: PALE, flip: k(0), su: (t1 - t0) * S.r / 115, sv: (y1 - y0) / 2 });
  wall(half, 360 - half, 0, S.top); wall(-half, half, S.doorH, UP); wall(-half, half, UP + S.doorH, S.top);
  surf('plaster', 24, 30, (u, v) => P(u * 360, S.core, v * S.top), { col: PALE, flip: k(1), su: 1.4, sv: 4.6 });
  surf('white', 36, 5, (u, v) => P(u * 360, S.core + v * span, S.top), { col: '#e6dfd2', flip: k(1) });
  // steps
  const n = 36, dt = (S.to - S.from) / n, dy = UP / n;
  for (let i = 0; i < n; i++) { const t = S.from + i * dt, y = (i + 1) * dy; if (i < n - 1) surf('marble', 3, 5, (u, v) => P(t + (dt + 1) * u, S.core + v * span, y), { col: STONE, flip: k(0), su: 0.3, sv: 1.1 }); surf('marble', 6, 1, (u, v) => P(t, S.core + u * span, y - dy + v * dy), { col: '#a8977d', flip: k(1), su: 1.1, sv: 0.1 }); }
  surf('white', 110, 4, (u, v) => { const t = S.from + (S.end - S.from) * u; return P(t, S.core + v * span, Math.max(0, stairH(t) - 0.18)); }, { col: '#e6dfd2', flip: k(1) });
  surf('marble', 12, 5, (u, v) => P(S.to - dt + (S.end - S.to + dt) * u, S.core + v * span, UP), { col: STONE, flip: k(0), su: 1.6, sv: 1.1 });
  surf('marble', 6, 1, (u, v) => P(S.end, S.core + u * span, UP - 0.18 + 0.18 * v), { col: STONE, flip: k(0) });
  surf('plaster', 6, 8, (u, v) => P(-S.from, S.core + u * span, v * (stairH(360 - S.from) - 0.18)), { col: PALE, flip: k(0) });
  // rails: along the outer wall, and across the open end of the upper landing
  const o = { col: '#8a6a3a' }; for (let i = 0; i < 52; i++) { const t = S.from + i * 12.5, q = t + 12.5; rod('brass', P(t, S.r - 0.07, stairH(t) + 0.95), P(q, S.r - 0.07, stairH(q) + 0.95), 0.024, 0.024, { ...o, segs: 8, nv: 1 }); if (i % 4 === 2) rod('brass', P(t, S.r - 0.07, stairH(t) + 0.95), P(t, S.r, stairH(t) + 0.88), 0.012, 0.012, { ...o, segs: 6, nv: 1 }); }
  rod('brass', P(S.end, S.core, UP + 0.95), P(S.end, S.r, UP + 0.95), 0.028, 0.028, o); for (let i = 1; i < 14; i++) { const r = S.core + span * i / 14; rod('brass', P(S.end, r, UP), P(S.end, r, UP + 0.95), 0.011, 0.011, { ...o, segs: 6 }); }
  // the doorways
  at(0, 0, 0, -a, 1, () => {
    const d = S.door, c = { col: STONE };
    for (const y of [0, UP]) {
      for (const s of [-1, 1]) { panel('marble', [10.5, y, s * d], [0.58, 0, 0], [0, S.doorH, 0], [0, 0, -s], c); box('marble', 0.14, S.doorH, 0.17, 10.54, y, s * (d + 0.085), c); }
      panel('white', [10.5, y + S.doorH, -d], [0.58, 0, 0], [0, 0, 2 * d], [0, -1, 0], c); box('marble', 0.16, 0.24, 2 * d + 0.36, 10.53, y + S.doorH, 0, { ...c, bottom: true }); box('marble', 0.26, 0.07, 2 * d + 0.5, 10.49, y + S.doorH + 0.24, 0, { ...c, bottom: true });
    }
    panel('stone', [10.45, UP + 0.003, -d], [0.75, 0, 0], [0, 0, 2 * d], [0, 1, 0], { col: '#b9a48c' });
    panel(art.plaque('2층 · 2027년', '올라가는 계단'), [10.47, S.doorH + 0.42, -0.6], [0, 0, 1.2], [0, 0.36, 0], [-1, 0, 0], { fit: true });
  });
  // light stops at the curved wall, which the bake only knows as posts
  for (let i = -11; i <= 11; i++) { const q = a + i * 0.031, open = Math.abs(i) < 3; for (const [y0, y1] of open ? [[S.doorH, UP], [UP + S.doorH, 11]] : [[0, 11]]) occl.push({ c: [Math.cos(q) * 10.8, Math.sin(q) * 10.8, 0.17, y0, y1], own: 0 }); }
  for (const [t, up] of [[150, 2.1], [330, 2.1], [510, 2.1], [690, 2.1]]) { const y = stairH(t) + up, q = P(t, S.r - 0.12, y), g = P(t, S.r - 0.42, y); ball('glow', 0.09, 0.13, 0.09, ...q, { gn: [0.5, 0.33, 0.17], gl: [3, 2.5, 1.9] }); point('l', g, '#ffe3bd', 1.5, 6); point('n', g, '#ffc98a', 0.22, 6); }
}
