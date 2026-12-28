// Collects geometry per room and material, plus lights, occluders and colliders.
import * as THREE from 'three';
import { roomAt } from './rooms.js';
export const buckets = {};      // room -> material key -> arrays
export const occl = [];         // {b:[x0,y0,z0,x1,y1,z1]} or {c:[x,z,r,y0,y1]}, own
export const solids = [];       // {b:[x0,z0,x1,z1]} or {c:[x,z,r]}; h: height of a top one can stand on
export const lights = [];
export const portals = [];
const S = { stone: 3.2, parquet: 2.6, plaster: 2, marble: 1.6, wood: 1.4, velvet: 1.2, fabric: 0.7 };
let M = new THREE.Matrix4(), own = 0, nextOwn = 1, room = 'lobby';
export const setRoom = (r) => { room = r; };
const V = new THREE.Vector3(), N = new THREE.Vector3(), C = new THREE.Color(), NM = new THREE.Matrix3();
export function at(x, y, z, ry, s, fn) {
  const keep = M, keepOwn = own;
  M = M.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(s, s, s));
  if (!own) own = nextOwn++;
  fn(); M = keep; own = keepOwn;
}
export function tilt(x, y, z, rx, ry, rz, fn) {
  const keep = M; M = M.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
  fn(); M = keep;
}
function bucket(mat) {
  const r = (buckets[room] ||= {});
  return (r[mat] ||= { p: [], n: [], uv: [], c: [], i: [], own: [], gn: [], gl: [] });
}
function vert(b, o) {
  b.p.push(V.x, V.y, V.z); b.n.push(N.x, N.y, N.z); b.c.push(C.r, C.g, C.b); b.own.push(own);
  const n = o.gn || [0, 0, 0], l = o.gl || n; b.gn.push(...n); b.gl.push(...l);
}
// Flat rectangle: origin o, edges du and dv, facing n
export function panel(mat, o, du, dv, n, opt = {}) {
  const b = bucket(mat), cell = opt.cell || (mat === 'plaster' ? 0.16 : 0.35), base = b.p.length / 3;
  const lu = Math.hypot(...du), lv = Math.hypot(...dv);
  const nu = opt.one ? 1 : Math.max(1, Math.ceil(lu / cell)), nv = opt.one ? 1 : Math.max(1, Math.ceil(lv / cell));
  const s = S[mat] || 1; NM.getNormalMatrix(M); C.set(opt.col || '#ffffff');
  const ax = Math.abs(n[0]) > 0.6 ? 0 : Math.abs(n[1]) > 0.6 ? 1 : 2;
  const cr = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]];
  const ok = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, x = o[0] + du[0] * u + dv[0] * v, y = o[1] + du[1] * u + dv[1] * v, z = o[2] + du[2] * u + dv[2] * v;
    V.set(x, y, z).applyMatrix4(M); N.set(...n).applyMatrix3(NM).normalize(); vert(b, opt);
    if (opt.fit) b.uv.push(u, v); else if (ax === 0) b.uv.push(z / s, y / s); else if (ax === 1) b.uv.push(x / s, -z / s); else b.uv.push(x / s, y / s);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = base + j * (nu + 1) + i, c = a + nu + 1;
    if (ok) b.i.push(a, a + 1, c + 1, a, c + 1, c); else b.i.push(a, c + 1, a + 1, a, c, c + 1);
  }
}
// Box standing on y, centred on x and z
export function box(mat, w, h, d, x, y, z, opt = {}) {
  const a = x - w / 2, c = z - d / 2;
  panel(mat, [a, y, c + d], [w, 0, 0], [0, h, 0], [0, 0, 1], opt); panel(mat, [a, y, c], [w, 0, 0], [0, h, 0], [0, 0, -1], opt);
  panel(mat, [a + w, y, c], [0, 0, d], [0, h, 0], [1, 0, 0], opt); panel(mat, [a, y, c], [0, 0, d], [0, h, 0], [-1, 0, 0], opt);
  panel(mat, [a, y + h, c], [w, 0, 0], [0, 0, d], [0, 1, 0], opt); if (y > 0.02 || opt.bottom) panel(mat, [a, y, c], [w, 0, 0], [0, 0, d], [0, -1, 0], opt);
  if (opt.solid || opt.occl) {
    let q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const px of [a, a + w]) for (const py of [y, y + h]) for (const pz of [c, c + d]) { V.set(px, py, pz).applyMatrix4(M); q = [Math.min(q[0], V.x), Math.min(q[1], V.y), Math.min(q[2], V.z), Math.max(q[3], V.x), Math.max(q[4], V.y), Math.max(q[5], V.z)]; }
    if (!opt.noShadow) occl.push({ b: q, own }); if (opt.solid) solids.push({ b: [q[0], q[2], q[3], q[5]], h: q[4] });
  }
}
// Invisible blocker for walking, and for light when shade is set
export function block(w, h, d, x, y, z, shade = false) {
  let q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const px of [x - w / 2, x + w / 2]) for (const py of [y, y + h]) for (const pz of [z - d / 2, z + d / 2]) { V.set(px, py, pz).applyMatrix4(M); q = [Math.min(q[0], V.x), Math.min(q[1], V.y), Math.min(q[2], V.z), Math.max(q[3], V.x), Math.max(q[4], V.y), Math.max(q[5], V.z)]; }
  solids.push({ b: [q[0], q[2], q[3], q[5]] }); if (shade) occl.push({ b: q, own });
}
export function cylBlock(x, z, r, y0, y1, solid = true, shadow = true) {
  V.set(x, y0, z).applyMatrix4(M); const s = M.getMaxScaleOnAxis(), c = [V.x, V.z, r * s, V.y, V.y + (y1 - y0) * s];
  if (shadow) occl.push({ c, own }); if (solid) solids.push({ c: [c[0], c[1], c[2]] });
}
// Parametric surface; f(u,v) -> [x,y,z], normals from finite differences
const hexes = new Map(), hex = (h) => { let c = hexes.get(h); if (!c) hexes.set(h, c = new THREE.Color(h)); return c; };
export function surf(mat, nu, nv, f, opt = {}) {
  if (opt.auto) opt = { ...opt, flip: facesIn(f) };
  const b = bucket(mat), base = b.p.length / 3, e = 1e-3, su = opt.su || 1, sv = opt.sv || 1;
  NM.getNormalMatrix(M); C.set(opt.col || '#ffffff');
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, vv = Math.min(1 - 2 * e, Math.max(2 * e, v));
    const a = f(u - e, vv), c = f(u + e, vv), d = f(u, vv - e), g = f(u, vv + e), p = f(u, v);
    const A = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], B = [g[0] - d[0], g[1] - d[1], g[2] - d[2]];
    N.set(A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]); if (opt.flip) N.negate();
    if (N.lengthSq() < 1e-20) N.set(0, 1, 0); N.applyMatrix3(NM).normalize();
    V.set(...p).applyMatrix4(M); if (opt.colf) { const k = opt.colf(u, v); C.copy(hex(k[0])).multiplyScalar(k[1]); } if (opt.shade) { const k = opt.shade(u, v); C.set(opt.col).multiplyScalar(k); } vert(b, opt); b.uv.push(u * su, v * sv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = base + j * (nu + 1) + i, c = a + nu + 1;
    if (!opt.flip) b.i.push(a, a + 1, c + 1, a, c + 1, c); else b.i.push(a, c + 1, a + 1, a, c, c + 1);
  }
}
// True when a surface's plain normals point inwards: towards a tube's own middle, or the body axis for open cloth
function facesIn(f) {
  const a = f(0, 0.5), b = f(1, 0.5), closed = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2e-3, e = 1e-3; let t = 0;
  for (const v of [0.3, 0.5, 0.7]) {
    const c = [0, 0, -0.01]; if (closed) { c[2] = 0; for (let i = 0; i < 8; i++) { const p = f(i / 8, v); c[0] += p[0] / 8; c[1] += p[1] / 8; c[2] += p[2] / 8; } }
    for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8, p = f(u, v), g = f(u + e, v), q = f(u - e, v), h = f(u, v + e), k = f(u, v - e), A = [g[0] - q[0], g[1] - q[1], g[2] - q[2]], B = [h[0] - k[0], h[1] - k[1], h[2] - k[2]]; const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1; t += (n[0] * (p[0] - c[0]) + (closed ? n[1] * (p[1] - c[1]) : 0) + n[2] * (p[2] - c[2])) / l; }
  }
  return t < 0;
}
// Lathe: pts [[r,y]...] bottom to top, sharp between segments unless smooth
export function lathe(mat, pts, segs = 24, opt = {}) {
  const sz = opt.sz || 1, tau = Math.PI * 2;
  const seg = (p, q, n) => surf(mat, segs, n, (u, v) => { const r = p[0] + (q[0] - p[0]) * v, a = u * tau; return [Math.cos(a) * r, p[1] + (q[1] - p[1]) * v, Math.sin(a) * r * sz]; }, { flip: true, su: opt.su, sv: opt.sv, ...opt });
  if (!opt.smooth) { for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], opt.nv || 1); return; }
  const n = pts.length - 1, cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const P = (v, k) => { const x = Math.min(n - 1e-6, Math.max(0, v * n)), i = Math.floor(x), g = (m) => pts[Math.min(n, Math.max(0, m))][k]; return cr(g(i - 1), g(i), g(i + 1), g(i + 2), x - i); };
  surf(mat, segs, n * 3, (u, v) => { const r = Math.max(0, P(v, 0)), a = u * tau; return [Math.cos(a) * r, P(v, 1), Math.sin(a) * r * sz]; }, { flip: true, ...opt });
}
export const cyl = (mat, r, h, x, y, z, opt = {}) => tilt(x, y, z, 0, 0, 0, () => lathe(mat, [[0.0001, 0], [r, 0], [opt.r2 ?? r, h], [0.0001, h]], opt.segs || 20, opt));
export const ball = (mat, rx, ry, rz, x, y, z, opt = {}) => surf(mat, 18, 12, (u, v) => { const a = u * 2 * Math.PI, b = (v - 0.5) * Math.PI; return [x + Math.cos(a) * Math.cos(b) * rx, y + Math.sin(b) * ry, z + Math.sin(a) * Math.cos(b) * rz]; }, { flip: true, ...opt });
// Tube between two points
export function rod(mat, a, b, r0, r1 = r0, opt = {}) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(); d.normalize();
  const s = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), e = s.cross(d).normalize(), g = d.clone().cross(e);
  surf(mat, opt.segs || 10, opt.nv || 2, (u, v) => { const t = u * 2 * Math.PI, r = r0 + (r1 - r0) * v, c = Math.cos(t) * r, k = Math.sin(t) * r; return [A.x + d.x * L * v + e.x * c + g.x * k, A.y + d.y * L * v + e.y * c + g.y * k, A.z + d.z * L * v + e.z * c + g.z * k]; }, opt);
}
// Lights: state 'n' night, 'l' lit, 'b' both
const rgb = (c, i) => { C.set(c); return [C.r * i, C.g * i, C.b * i]; };
export function spot(st, p, t, col, I, deg = 28, fixture = false) {
  const a = new THREE.Vector3(...p).applyMatrix4(M), b = new THREE.Vector3(...t).applyMatrix4(M), d = b.sub(a).normalize();
  lights.push({ st, room: roomAt(a.x, a.z), p: a.toArray(), c: rgb(col, I), d: d.toArray(), co: Math.cos(deg * Math.PI / 180), ci: Math.cos(deg * 0.55 * Math.PI / 180), range: 13 });
  if (fixture) { const k = M, q = a.clone().addScaledVector(d, -0.26).toArray(), e = a.clone().addScaledVector(d, -0.02).toArray(); M = new THREE.Matrix4(); rod('black', q, e, 0.05, 0.062, { col: '#1b191b' }); rod('black', [q[0], q[1], q[2]], [q[0], q[1] + 0.3, q[2]], 0.012, 0.012, { col: '#1b191b', segs: 6 }); M = k; }
}
export function point(st, p, col, I, range = 9) { const a = new THREE.Vector3(...p).applyMatrix4(M); lights.push({ st, room: roomAt(a.x, a.z), p: a.toArray(), c: rgb(col, I), range }); }
export function area(st, x, y, z, w, d, nx, nz, col, L) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) lights.push({ st, room: roomAt(x, z), p: [x + ((i + 0.5) / nx - 0.5) * w, y, z + ((j + 0.5) / nz - 0.5) * d], c: rgb(col, L * w * d / nx / nz), d: [0, -1, 0], lam: true, range: 26 });
}
