import { BAYS } from './photos.js';
// Museum plan in metres. +x is east, +z is south (the entrance side).
// Typology: domed rotunda at the centre, galleries in an enfilade ring around it.
// months: what a gallery shows; start: the wall on your left as you come in on the clockwise route.
export const T = 0.3; // half a wall's thickness
export const ROT = { r: 10.6, colR: 7.9, wallTop: 11.4, domeH: 8.4, oculus: 2 };
export const ROOMS = {
  lobby:   { no: '1', name: '중앙 로비',     en: 'LOBBY',       x: [-12, 12],  z: [12, 22],   h: 6.5, wall: '#d9cdb9', floor: 'stone' },
  g2:      { no: '2', name: '2025년 1–6월', en: 'JAN — JUN 2025',  x: [-28, -12], z: [12, 22],   h: 5.5, wall: '#8f4a2c', floor: 'parquet', months: ['2025.01', '2025.06'], start: 's' },
  g3:      { no: '3', name: '2025년 7–11월', en: 'JUL — NOV 2025',    x: [-28, -12], z: [-12, 12],  h: 6.5, wall: '#5b2430', floor: 'parquet', months: ['2025.07', '2025.11'], start: 'w' },
  g4:      { no: '4', name: '2025년 12월–2026년 1월', en: 'DEC 2025 — JAN 2026',    x: [-28, -12], z: [-22, -12], h: 5.5, wall: '#7f8a78', floor: 'parquet', months: ['2025.12', '2026.01'], ink: '#26231c', start: 'w' },
  g5:      { no: '5', name: '2026년 2–4월', en: 'FEB — APR 2026', x: [-12, 12],  z: [-22, -12], h: 5.5, wall: '#2f4a46', floor: 'parquet', months: ['2026.02', '2026.04'], start: 'n' },
  g6:      { no: '6', name: '2026년 5–7월', en: 'MAY — JUL 2026',   x: [12, 28],   z: [-22, -12], h: 5.5, wall: '#5d4a68', floor: 'parquet', months: ['2026.05', '2026.07'], start: 'n' },
  g7:      { no: '7', name: '2026년 8–11월', en: 'AUG — NOV 2026',       x: [12, 28],   z: [-12, 12],  h: 6.5, wall: '#28344f', floor: 'parquet', months: ['2026.08', '2026.11'], start: 'e' },
  g8:      { no: '8', name: '2026년 12월', en: 'DEC 2026',        x: [12, 28],   z: [12, 22],   h: 5.5, wall: '#c9a77c', floor: 'parquet', months: ['2026.12', '2026.12'], ink: '#3a2414', start: 'e' },
  rot:     { no: '0', name: '돔 홀',         en: 'ROTUNDA',     x: [-12, 12],  z: [-12, 12],  h: 19.5, wall: '#b9b3a8', floor: 'stone' },
};
// axis: the coordinate the wall sits at; c: the opening's centre along the wall
export const DOORS = [
  { axis: 'z', at: 12, c: 0, w: 3.4, h: 4.2, a: 'rot', b: 'lobby' },
  { axis: 'z', at: -12, c: 0, w: 3.4, h: 4.2, a: 'g5', b: 'rot' },
  { axis: 'x', at: -12, c: 0, w: 3.4, h: 4.2, a: 'g3', b: 'rot' },
  { axis: 'x', at: 12, c: 0, w: 3.4, h: 4.2, a: 'rot', b: 'g7' },
  { axis: 'x', at: -12, c: 17, w: 2.8, h: 3.6, a: 'g2', b: 'lobby' },
  { axis: 'x', at: 12, c: 17, w: 2.8, h: 3.6, a: 'lobby', b: 'g8' },
  { axis: 'z', at: 12, c: -20, w: 2.8, h: 3.6, a: 'g3', b: 'g2' },
  { axis: 'z', at: 12, c: 20, w: 2.8, h: 3.6, a: 'g7', b: 'g8' },
  { axis: 'z', at: -12, c: -20, w: 2.8, h: 3.6, a: 'g4', b: 'g3' },
  { axis: 'z', at: -12, c: 20, w: 2.8, h: 3.6, a: 'g6', b: 'g7' },
  { axis: 'x', at: -12, c: -17, w: 2.8, h: 3.6, a: 'g4', b: 'g5' },
  { axis: 'x', at: 12, c: -17, w: 2.8, h: 3.6, a: 'g5', b: 'g6' },
];
export const WINDOWS = [-7.4, 0, 7.4].map((c) => ({ axis: 'z', at: 22, c, w: 3.8, h: 5.2, a: 'lobby', b: null }));
export const NEIGHBOURS = {};
for (const k in ROOMS) NEIGHBOURS[k] = new Set([k]);
for (const d of DOORS) { NEIGHBOURS[d.a].add(d.b); NEIGHBOURS[d.b].add(d.a); }
// ---- the upper floor: a ring around the dome hall, reached by a round stair in each corner on the lobby side
export const UP = 6.22;
export const STAIR = { r: 2.3, core: 0.45, door: 0.75, doorH: 2.5, from: 35, to: 685, end: 755, top: 9.3 }; // degrees climbed, 0 at the doorway: two turns
export const TOWERS = [{ x: 9.36, z: 9.36, s: 1 }, { x: -9.36, z: 9.36, s: -1 }]; // s: which way it climbs
export const stairH = (t) => Math.max(0, Math.min(1, (t - STAIR.from) / (STAIR.to - STAIR.from))) * UP;
export const stairAt = (T, t, r, y) => { const a = Math.atan2(-T.z, -T.x) + T.s * t * Math.PI / 180; return [T.x + Math.cos(a) * r, y, T.z + Math.sin(a) * r]; };
const RAD = 0.34, BODY = { in: STAIR.core + RAD, out: STAIR.r - RAD, way: STAIR.door - RAD }, FAR = Math.hypot(9.36, 9.36);
// where on the stair a visitor at p is: degrees climbed, picking the flight under the feet; null between flights
export function climb(p, feet) {
  if (p.z < 0) return null; const T = TOWERS[p.x > 0 ? 0 : 1], dx = p.x - T.x, dz = p.z - T.z, d = Math.hypot(dx, dz); if (d > STAIR.r) return null;
  let f = T.s * (Math.atan2(dz, dx) - Math.atan2(-T.z, -T.x)) * 180 / Math.PI; f = ((f + 180) % 360 + 360) % 360 - 180; let t = null;
  for (let k = 0; k < 3; k++) { const q = f + 360 * k; if (q >= -STAIR.from && q <= STAIR.end && stairH(q) <= feet + 1) t = q; } // flights are 3.4 m apart; a jump on the way up may dip below the steps
  if (t !== null && feet > UP - 0.3 && stairH(t) < 4.3) t = null; // over the rail of the upper landing, a flight further down
  return { T, d, t };
}
// Keeps a body inside the dome hall, its upper ring, the stairs and the doorways between them
export function domeWalls(p, feet) {
  if (Math.abs(p.x) >= 12 || Math.abs(p.z) >= 12) return;
  const up = feet > 3, l = Math.hypot(p.x, p.z), lim = up ? 10.02 : 10.2;
  if (up && l < 7.82) { const k = l > 1e-6 ? 7.82 / l : 0; if (k) { p.x *= k; p.z *= k; } else p.x = 7.82; return; }
  if (l <= lim) return;
  if (!up && Math.abs(p.x) < 1.7) { p.x = Math.max(-1.36, Math.min(1.36, p.x)); return; } if (!up && Math.abs(p.z) < 1.7) { p.z = Math.max(-1.36, Math.min(1.36, p.z)); return; }
  const from = feet > 1.4 && feet < 5.9 ? [] : [[p.x * lim / l, p.z * lim / l]]; // halfway up there is no doorway
  if (p.z > 0) {
    const T = TOWERS[p.x > 0 ? 0 : 1], ux = T.x / FAR, uz = T.z / FAR;
    if (from.length) { const a = Math.max(lim - 0.2, Math.min(FAR - 1.6, p.x * ux + p.z * uz)), w = Math.max(-BODY.way, Math.min(BODY.way, -p.x * uz + p.z * ux)); from.push([ux * a - uz * w, uz * a + ux * w]); }
    let dx = p.x - T.x, dz = p.z - T.z, d = Math.hypot(dx, dz); if (d < 1e-6) { dx = 1e-6; d = 1e-6; } const k = Math.max(BODY.in, Math.min(BODY.out, d)); from.push([T.x + dx / d * k, T.z + dz / d * k, T, k]);
  }
  let best = null, m = 1e9; for (const c of from) { const q = (c[0] - p.x) ** 2 + (c[1] - p.z) ** 2; if (q < m - 1e-9) { m = q; best = c; } }
  if (!best) return; p.x = best[0]; p.z = best[1]; const c = climb(p, feet); if (!c || c.d > BODY.out + 0.01) return;
  // the closed side of each landing
  const e = RAD / c.d * 180 / Math.PI, t = c.t === null ? (feet < 3 ? -STAIR.from : STAIR.end) : c.t, q = Math.max(-STAIR.from + e, Math.min(STAIR.end - e, t)); if (q !== c.t) [p.x, , p.z] = stairAt(c.T, q, c.d, 0);
}
// Floor height from the building itself, without furniture
export function floorAt(p, feet) { if (Math.abs(p.x) >= 12 || Math.abs(p.z) >= 12) return 0; const c = climb(p, feet); return c && c.t !== null ? stairH(c.t) : feet > 3 ? UP : 0; }
export function roomAt(x, z) {
  for (const k in ROOMS) { const r = ROOMS[k]; if (x >= r.x[0] && x < r.x[1] && z >= r.z[0] && z < r.z[1]) return k; }
  return 'lobby';
}
export function drawPlan(cv, me) {
  const W = cv.width, H = cv.height, s = Math.min(W / 62, H / 52), g = cv.getContext('2d');
  const X = (x) => W / 2 + x * s, Z = (z) => H / 2 + z * s;
  g.fillStyle = '#f4ede1'; g.fillRect(0, 0, W, H);
  for (const k in ROOMS) {
    const r = ROOMS[k];
    g.fillStyle = k === 'rot' ? '#d9cdb9' : '#fffaf2';
    g.fillRect(X(r.x[0]), Z(r.z[0]), (r.x[1] - r.x[0]) * s, (r.z[1] - r.z[0]) * s);
  }
  g.fillStyle = '#fffaf2'; g.beginPath(); g.arc(X(0), Z(0), ROT.r * s, 0, 7); g.fill();
  g.strokeStyle = '#3a2a20'; g.lineWidth = 0.6 * s;
  for (const k in ROOMS) { const r = ROOMS[k]; g.strokeRect(X(r.x[0]), Z(r.z[0]), (r.x[1] - r.x[0]) * s, (r.z[1] - r.z[0]) * s); }
  g.beginPath(); g.arc(X(0), Z(0), (ROT.r + 0.3) * s, 0, 7); g.stroke();
  g.fillStyle = '#fffaf2';
  for (const d of [...DOORS, ...WINDOWS]) {
    const big = d.a === 'rot' || d.b === 'rot', t = big ? 1.9 : 0.4, off = big ? -Math.sign(d.at) * 0.8 : 0;
    g.fillStyle = d.b ? '#fffaf2' : '#a9c4d6';
    if (d.axis === 'z') g.fillRect(X(d.c - d.w / 2), Z(d.at + off - t), d.w * s, 2 * t * s);
    else g.fillRect(X(d.at + off - t), Z(d.c - d.w / 2), 2 * t * s, d.w * s);
  }
  g.fillStyle = '#b9a88f';
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; g.beginPath(); g.arc(X(Math.cos(a) * ROT.colR), Z(Math.sin(a) * ROT.colR), 0.45 * s, 0, 7); g.fill(); }
  for (const T of TOWERS) stairIcon(g, X(T.x), Z(T.z), 2.2 * s, s);
  g.textAlign = 'center'; g.fillStyle = '#3a2a20';
  for (const k in ROOMS) {
    const r = ROOMS[k], x = X((r.x[0] + r.x[1]) / 2), z = Z((r.z[0] + r.z[1]) / 2);
    g.font = `700 ${1.5 * s}px "Malgun Gothic",sans-serif`; { let q = 1.5; while (g.measureText(r.name).width > (r.x[1] - r.x[0] - 2) * s) g.font = `700 ${(q -= 0.1) * s}px "Malgun Gothic",sans-serif`; } g.fillText(r.name, x, z);
    g.font = `${0.95 * s}px "Malgun Gothic",sans-serif`; g.fillText(k === 'rot' ? `지름 ${Math.round(ROT.r * 2)} m` : `${r.x[1] - r.x[0]} × ${r.z[1] - r.z[0]} m`, x, z + 1.7 * s);
  }
  g.font = `700 ${1.2 * s}px "Malgun Gothic",sans-serif`; g.fillText('▲ 입구', X(0), Z(24.6));
  if (me) arrow(g, X(me.x), Z(me.z), me.yaw, s);
}
function arrow(g, x, z, yaw, s) { g.save(); g.translate(x, z); g.rotate(-yaw); g.fillStyle = '#c2410c'; g.beginPath(); g.moveTo(0, -1.3 * s); g.lineTo(0.85 * s, s); g.lineTo(-0.85 * s, s); g.fill(); g.restore(); }
function stairIcon(g, x, z, r, s) { g.fillStyle = '#fffaf2'; g.strokeStyle = '#3a2a20'; g.lineWidth = 0.28 * s; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.stroke(); g.lineWidth = 0.1 * s; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; g.moveTo(x + Math.cos(a) * r * 0.25, z + Math.sin(a) * r * 0.25); g.lineTo(x + Math.cos(a) * r, z + Math.sin(a) * r); } g.stroke(); }
// The upper floor alone, larger: the ring, its months and the two stairs
export function drawUpper(cv, me) {
  const W = cv.width, H = cv.height, s = Math.min(W / 30, H / 26.5), g = cv.getContext('2d'), X = (x) => W / 2 + x * s, Z = (z) => H / 2 + (z - 0.6) * s, arc = (r, a, b) => { g.beginPath(); g.arc(X(0), Z(0), r * s, a, b); };
  g.fillStyle = '#f4ede1'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fffaf2'; arc(ROT.r, 0, 7); g.fill(); g.strokeStyle = '#3a2a20'; g.lineWidth = 0.35 * s; arc(ROT.r + 0.2, 0, 7); g.stroke();
  g.fillStyle = '#d9cdb9'; arc(7.3, 0, 7); g.fill(); g.lineWidth = 0.22 * s; g.setLineDash([0.18 * s, 0.24 * s]); arc(7.35, 0, 7); g.stroke(); g.setLineDash([]);
  for (const T of TOWERS) { stairIcon(g, X(T.x), Z(T.z), 2.3 * s, s); const l = Math.hypot(T.x, T.z), at = (r) => [X(T.x / l * r), Z(T.z / l * r)]; g.strokeStyle = '#fffaf2'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(...at(10.2)); g.lineTo(...at(11.3)); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const text = (t, x, z, px, w = 700) => { g.font = `${w} ${px * s}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`; g.fillText(t, x, z); };
  BAYS.forEach((b, i) => {
    if (b.stair) return; const a = i * Math.PI / 8; g.strokeStyle = b.month ? '#b8694a' : '#3a2a20'; g.lineWidth = 0.5 * s; arc(10.3, a - 0.165, a + 0.165); g.stroke();
    g.fillStyle = '#3a2a20'; const x = X(Math.cos(a) * 8.85), z = Z(Math.sin(a) * 8.85); if (b.month) text(b.month + '월', x, z, 0.85); else if (b.lead) text('2027', x, z, 0.85); else { text('올해의', x, z - 0.42 * s, 0.68); text('최고 코스', x, z + 0.42 * s, 0.68); }
  });
  g.fillStyle = '#3a2a20'; text('2층 · 2027년', X(0), Z(-0.5), 1.5); text('아래는 1층 돔 홀', X(0), Z(1.3), 0.85, 400); for (const T of TOWERS) text('계단', X(T.x), Z(T.z + 3), 0.85);
  g.textBaseline = 'alphabetic'; if (me) arrow(g, X(me.x), Z(me.z), me.yaw, 0.62 * s);
}
