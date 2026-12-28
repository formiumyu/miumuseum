// Bakes light into every vertex once at load: night in aN, all lamps on in aL.
// Direct light with shadows, then light bounced off the room's own walls, floor and ceiling.
import { Color } from 'three';
import { occl, lights, portals } from './build.js';
import { ROOMS, NEIGHBOURS, DOORS, ROT } from './rooms.js';
const MOON = (() => { const v = [0.45, 0.78, 0.5], l = Math.hypot(...v); return v.map((a) => a / l); })();
const ND = 24, DIRS = []; for (let i = 0; i < ND; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / ND); DIRS.push([Math.cos(a) * r, Math.sqrt(1 - r * r), Math.sin(a) * r]); }
const BASE = { n: [0.022, 0.03, 0.048], l: [0.16, 0.15, 0.135] }, NEAR = 1.7;
const lin = (h) => { const c = new Color(h); return [c.r, c.g, c.b]; };
const FLOOR = { stone: [0.56, 0.45, 0.32], parquet: [0.34, 0.2, 0.11] };
function hit(o, x, y, z, dx, dy, dz, L) {
  if (o.b) {
    const b = o.b; let t0 = 0, t1 = L, p, q, i;
    if (Math.abs(dx) < 1e-7) { if (x < b[0] + 0.02 || x > b[3] - 0.02) return false; } else { i = 1 / dx; p = (b[0] + 0.02 - x) * i; q = (b[3] - 0.02 - x) * i; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 >= t1) return false; }
    if (Math.abs(dy) < 1e-7) { if (y < b[1] + 0.01 || y > b[4] - 0.01) return false; } else { i = 1 / dy; p = (b[1] + 0.01 - y) * i; q = (b[4] - 0.01 - y) * i; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 >= t1) return false; }
    if (Math.abs(dz) < 1e-7) { if (z < b[2] + 0.02 || z > b[5] - 0.02) return false; } else { i = 1 / dz; p = (b[2] + 0.02 - z) * i; q = (b[5] - 0.02 - z) * i; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 >= t1) return false; }
    return true;
  }
  const c0 = o.c, cx = c0[0], cz = c0[1], r = c0[2], y0 = c0[3], y1 = c0[4], a = dx * dx + dz * dz, ex = x - cx, ez = z - cz, c = ex * ex + ez * ez - r * r;
  if (a < 1e-9) return c < 0 && (dy > 0 ? y < y1 && y + L > y0 : y > y0 && y - L < y1);
  const b = ex * dx + ez * dz, D = b * b - a * c; if (D <= 0) return false; const s = Math.sqrt(D), t0 = Math.max(0, (-b - s) / a), t1 = Math.min(L, (-b + s) / a); if (t0 >= t1) return false;
  const ya = y + dy * t0, yb = y + dy * t1; return Math.max(ya, yb) > y0 && Math.min(ya, yb) < y1;
}
const out = new Float64Array(6);
function direct(P, room, x, y, z, nx, ny, nz, id) {
  out.fill(0);
  for (const l of P.li) {
    let dx = l.p[0] - x, dy = l.p[1] - y, dz = l.p[2] - z; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.range * l.range) continue;
    const d = Math.sqrt(d2); dx /= d; dy /= d; dz /= d; const c = dx * nx + dy * ny + dz * nz; if (c <= 0.001) continue;
    let w = c / Math.max(d2, 0.09);
    if (l.d) { const q = -(dx * l.d[0] + dy * l.d[1] + dz * l.d[2]); if (l.lam) { if (q <= 0) continue; w *= q; } else { if (q <= l.co) continue; const e = Math.min(1, (q - l.co) / (l.ci - l.co)); w *= e * e * (3 - 2 * e); } }
    if (w * (l.c[0] + l.c[1] + l.c[2]) < 0.004) continue;
    const set = l.room === room ? P.own : P.wide; let block = false;
    for (const o of set) if ((o.own !== id || !id) && hit(o, x, y, z, dx, dy, dz, d - 0.12)) { block = true; break; }
    if (block) continue;
    if (l.st !== 'l') { out[0] += l.c[0] * w; out[1] += l.c[1] * w; out[2] += l.c[2] * w; }
    if (l.st !== 'n') { out[3] += l.c[0] * w; out[4] += l.c[1] * w; out[5] += l.c[2] * w; }
  }
  const mc = MOON[0] * nx + MOON[1] * ny + MOON[2] * nz; if (mc <= 0) return;
  for (const p of P.po) {
    let g = 0;
    for (let q = 0; q < 4; q++) {
      const ox = x + ((q & 1) - 0.5) * 0.14, oz = z + ((q >> 1) - 0.5) * 0.14, T = p.y !== undefined ? (p.y - y) / MOON[1] : (p.z - oz) / MOON[2]; if (T <= 0) continue;
      const u = (ox + MOON[0] * T - p.u0) / p.w, v = p.y !== undefined ? (oz + MOON[2] * T - p.v0) / p.h : (y + MOON[1] * T - p.v0) / p.h; if (u < 0 || u > 1 || v < 0 || v > 1) continue;
      const fu = (u * p.nu) % 1, fv = (v * p.nv) % 1, bu = p.bar * p.nu / p.w, bv = p.bar * p.nv / p.h; if (fu < bu || fu > 1 - bu || fv < bv || fv > 1 - bv) continue; g += 0.25;
    }
    if (g > 0) for (const o of P.own) if ((!o.b || o.b[4] < 6) && (o.own !== id || !id) && hit(o, x, y, z, MOON[0], MOON[1], MOON[2], 12)) { g = 0; break; }
    if (g > 0) { const I = g * mc * 1.3; out[0] += 0.5 * I; out[1] += 0.72 * I; out[2] += 1.15 * I; out[3] += 0.2 * I; out[4] += 0.28 * I; out[5] += 0.4 * I; }
  }
}
// Coarse map of the light leaving each face of a room's box
class Bounce {
  constructor(k) {
    const r = ROOMS[k], rot = k === 'rot', R = ROT.r; this.k = k; this.rot = rot; this.x0 = rot ? -R : r.x[0] + 0.3; this.x1 = rot ? R : r.x[1] - 0.3; this.z0 = rot ? -R : r.z[0] + 0.3; this.z1 = rot ? R : r.z[1] - 0.3; this.h = rot ? 16 : r.h; this.n = 14; this.d = [];
    const wall = lin(r.wall), floor = FLOOR[r.floor], ceil = [0.62, 0.58, 0.51]; this.alb = [wall, wall, floor, ceil, wall, wall]; for (let f = 0; f < 6; f++) this.d.push(new Float32Array(this.n * this.n * 6)); this.mean = new Float64Array(6);
  }
  point(f, u, v) {
    const X = this.x0 + (this.x1 - this.x0) * u, Z = this.z0 + (this.z1 - this.z0) * (f < 2 ? u : v), Y = this.h * v; let p, n;
    if (f === 0) { p = [this.x0, Y, Z]; n = [1, 0, 0]; } else if (f === 1) { p = [this.x1, Y, Z]; n = [-1, 0, 0]; } else if (f === 2) { p = [X, 0, Z]; n = [0, 1, 0]; } else if (f === 3) { p = [X, this.h, Z]; n = [0, -1, 0]; } else if (f === 4) { p = [X, Y, this.z0]; n = [0, 0, 1]; } else { p = [X, Y, this.z1]; n = [0, 0, -1]; }
    if (this.rot && f !== 2 && f !== 3) { const l = Math.hypot(p[0], p[2]); n = [-p[0] / l, 0, -p[2] / l]; p = [p[0] / l * (ROT.r - 0.05), p[1], p[2] / l * (ROT.r - 0.05)]; }
    return [p, n];
  }
  look(x, y, z, dx, dy, dz, acc, w) {
    let t = 1e9, f = 2, q;
    if (dx < 0 && (q = (this.x0 - x) / dx) < t && q > 0) { t = q; f = 0; } if (dx > 0 && (q = (this.x1 - x) / dx) < t && q > 0) { t = q; f = 1; } if (dy < 0 && (q = -y / dy) < t && q > 0) { t = q; f = 2; } if (dy > 0 && (q = (this.h - y) / dy) < t && q > 0) { t = q; f = 3; } if (dz < 0 && (q = (this.z0 - z) / dz) < t && q > 0) { t = q; f = 4; } if (dz > 0 && (q = (this.z1 - z) / dz) < t && q > 0) { t = q; f = 5; }
    if (t > 1e8) { for (let c = 0; c < 6; c++) acc[c] += this.mean[c] * w; return; }
    const X = (x + dx * t - this.x0) / (this.x1 - this.x0), Y = (y + dy * t) / this.h, Z = (z + dz * t - this.z0) / (this.z1 - this.z0), n = this.n, u = Math.min(n - 1.001, Math.max(0, (f < 2 ? Z : X) * n - 0.5)), v = Math.min(n - 1.001, Math.max(0, (f === 2 || f === 3 ? Z : Y) * n - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, D = this.d[f], k = (j * n + i) * 6;
    for (let c = 0; c < 6; c++) acc[c] += w * ((D[k + c] * (1 - a) + D[k + 6 + c] * a) * (1 - b) + (D[k + n * 6 + c] * (1 - a) + D[k + n * 6 + 6 + c] * a) * b);
  }
  solve(P) {
    const n = this.n, E = this.d.map((d) => new Float32Array(d.length)), acc = new Float64Array(6);
    for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [p, m] = this.point(f, (i + 0.5) / n, (j + 0.5) / n); direct(P, this.k, p[0] + m[0] * 0.06, p[1] + m[1] * 0.06, p[2] + m[2] * 0.06, m[0], m[1], m[2], 0); for (let c = 0; c < 6; c++) E[f][(j * n + i) * 6 + c] = Math.min(9, out[c]); }
    const set = (S) => { this.mean.fill(0); for (let f = 0; f < 6; f++) for (let q = 0; q < n * n; q++) for (let c = 0; c < 6; c++) { const b = this.alb[f][c % 3] * S[f][q * 6 + c]; this.d[f][q * 6 + c] = b; this.mean[c] += b / (6 * n * n); } }; set(E);
    for (let pass = 0; pass < 3; pass++) { const S = E.map((e) => Float32Array.from(e)); for (let f = 0; f < 6; f++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const [p, m] = this.point(f, (i + 0.5) / n, (j + 0.5) / n); acc.fill(0); fan(m[0], m[1], m[2], (dx, dy, dz) => this.look(p[0] + m[0] * 0.05, p[1] + m[1] * 0.05, p[2] + m[2] * 0.05, dx, dy, dz, acc, 1 / ND)); for (let c = 0; c < 6; c++) S[f][(j * n + i) * 6 + c] += acc[c] + (c < 3 ? BASE.n[c] : BASE.l[c - 3]); } set(S); }
  }
}
function fan(nx, ny, nz, fn) { const s = nz < 0 ? -1 : 1, a = -1 / (s + nz), t = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * t, tz = -s * nx, bx = t, by = s + ny * ny * a, bz = -ny; for (const d of DIRS) fn(tx * d[0] + nx * d[1] + bx * d[2], ty * d[0] + ny * d[1] + by * d[2], tz * d[0] + nz * d[1] + bz * d[2]); }
export async function bake(meshes, onProgress) {
  let total = 0, done = 0, last = performance.now(); for (const m of meshes) total += m.b.p.length / 3;
  const pre = {};
  for (const k in ROOMS) {
    const r = ROOMS[k], near = (o, m) => o.b ? o.b[3] > r.x[0] - m && o.b[0] < r.x[1] + m && o.b[5] > r.z[0] - m && o.b[2] < r.z[1] + m : o.c[0] + o.c[2] > r.x[0] - m && o.c[0] - o.c[2] < r.x[1] + m && o.c[1] + o.c[2] > r.z[0] - m && o.c[1] - o.c[2] < r.z[1] + m;
    pre[k] = { own: occl.filter((o) => near(o, 0.4)), wide: occl.filter((o) => near(o, 7)), li: lights.filter((l) => NEIGHBOURS[k].has(l.room)), po: portals.filter((p) => p.room === k) }; pre[k].bounce = new Bounce(k); pre[k].bounce.solve(pre[k]); await new Promise((r2) => setTimeout(r2));
  }
  const loc = [], acc = new Float64Array(6);
  for (const m of meshes) {
    const b = m.b, n = b.p.length / 3, aN = new Float32Array(n * 3), aL = new Float32Array(n * 3), P = pre[m.room], B = P.bounce; let sx = 1e9, sz = 1e9;
    if (m.mat === 'glow') { aN.set(b.gn); aL.set(b.gl); done += n; m.done(aN, aL); continue; }
    for (let i = 0; i < n; i++) {
      const k = i * 3, nx = b.n[k], ny = b.n[k + 1], nz = b.n[k + 2], id = b.own[i], x = b.p[k] + nx * 0.04, y = b.p[k + 1] + ny * 0.04, z = b.p[k + 2] + nz * 0.04;
      if (Math.abs(x - sx) + Math.abs(z - sz) > 0.5) { loc.length = 0; sx = x; sz = z; for (const o of P.own) if (o.b ? o.b[0] < x + 2.3 && o.b[3] > x - 2.3 && o.b[2] < z + 2.3 && o.b[5] > z - 2.3 : Math.hypot(o.c[0] - x, o.c[1] - z) < o.c[2] + 2.3) loc.push(o); }
      direct(P, m.room, x, y, z, nx, ny, nz, id); const D = [out[0], out[1], out[2], out[3], out[4], out[5]]; acc.fill(0); let open = 0;
      const s = nz < 0 ? -1 : 1, a = -1 / (s + nz), t = nx * ny * a, tx = 1 + s * nx * nx * a, ty = s * t, tz = -s * nx, by = s + ny * ny * a, bz = -ny;
      for (const d of DIRS) {
        const dx = tx * d[0] + nx * d[1] + t * d[2], dy = ty * d[0] + ny * d[1] + by * d[2], dz = tz * d[0] + nz * d[1] + bz * d[2]; let shut = false;
        for (const o of loc) if ((o.own !== id || !id) && hit(o, x, y, z, dx, dy, dz, NEAR)) { shut = true; break; }
        if (shut) { for (let c = 0; c < 6; c++) acc[c] += B.mean[c] * 0.4 / ND; open += 0.25; } else { B.look(x, Math.max(0.01, y), z, dx, dy, dz, acc, 1 / ND); open += 1; }
      }
      open /= ND;
      for (let c = 0; c < 3; c++) { aN[k + c] = D[c] + acc[c] + BASE.n[c] * open; aL[k + c] = D[c + 3] + acc[c + 3] + BASE.l[c] * open; } done++;
      if ((i & 127) === 0 && performance.now() - last > 60) { onProgress(done / total); await new Promise((r2) => setTimeout(r2)); last = performance.now(); }
    }
    m.done(aN, aL);
  }
  return total;
}
// The same light, worked out beforehand, because a phone takes most of a minute over it.
// Made from bake() by packLight and kept in src/light.bin: make it again whenever walls, exhibits or lamps change.
// Three 9-bit parts and a shared 5-bit exponent per vertex: all of the night first, then all of the lit state.
const sum = (jobs) => { let n = 0, s = 0; for (const { b } of jobs) { n += b.p.length / 3; for (let i = 0; i < b.p.length; i++) s += Math.abs(b.p[i]) * (1 + i % 7); } return [n, jobs.length, s]; };
export function packLight(jobs) {
  const [n, m, s] = sum(jobs), u = new Uint32Array(3 + 2 * n); u.set([n, m, Math.round(s)]); let o = 3;
  for (const name of ['aN', 'aL']) for (const j of jobs) { const a = j.g.getAttribute(name).array; for (let i = 0; i < a.length; i += 3) { const top = Math.max(a[i], a[i + 1], a[i + 2], 1e-6), e = Math.max(0, Math.min(31, Math.floor(Math.log2(top)) + 16)), q = 2 ** (e - 24), c = (v) => Math.max(0, Math.min(511, Math.round(v / q))); u[o++] = (e << 27 | c(a[i + 2]) << 18 | c(a[i + 1]) << 9 | c(a[i])) >>> 0; } }
  return u;
}
export async function savedLight(jobs) {
  try {
    const r = await fetch('src/light.bin'); if (!r.ok) return 0;
    const u = new Uint32Array(await r.arrayBuffer()), [n, m, s] = sum(jobs);
    if (u[0] !== n || u[1] !== m || Math.abs(u[2] - s) > s * 1e-5 + 1 || u.length !== 3 + 2 * n) { console.warn('saved light is from another layout'); return 0; }
    let a = 3, b = 3 + n; const open = (v, out, i) => { const q = 2 ** ((v >>> 27) - 24); out[i] = (v & 511) * q; out[i + 1] = (v >>> 9 & 511) * q; out[i + 2] = (v >>> 18 & 511) * q; };
    for (const j of jobs) { const k = j.b.p.length, N = new Float32Array(k), L = new Float32Array(k); for (let i = 0; i < k; i += 3) { open(u[a++], N, i); open(u[b++], L, i); } j.done(N, L); }
    return n;
  } catch (e) { console.warn('no saved light', e); return 0; }
}
