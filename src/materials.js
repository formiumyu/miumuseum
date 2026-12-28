import * as THREE from 'three';
import { drawPlan } from './rooms.js';
import { PHOTOS } from './photos.js';
// Phones and tablets: a lighter picture pipeline, so the page fits in their memory
export const LITE = navigator.maxTouchPoints > 0 && (matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|Macintosh/.test(navigator.userAgent));
const tl = new THREE.TextureLoader(); let aniso = 8;
export const defs = {}; // material key -> factory
const waits = [];
// Lite only: the picture scaled to fit max, on a canvas that is emptied once the graphics chip has it
const shrink = (img, max) => { const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(w * k); c.height = Math.round(h * k); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height); return c; };
const drain = (t) => { if (LITE) t.onUpdate = () => { t.image.width = t.image.height = 0; t.onUpdate = null; }; return t; };
const fetchImage = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i; };
const tex = (id, srgb) => { let ok; waits.push(new Promise((r) => (ok = r))); const t = LITE ? new THREE.Texture() : tl.load(`assets/textures/${id}.jpg`, ok, undefined, () => { console.error('texture missing', id); ok(); }); if (LITE) fetchImage(`assets/textures/${id}.jpg`).then((i) => { t.image = shrink(i, srgb ? 1024 : 512); drain(t).needsUpdate = true; }).catch(() => console.error('texture missing', id)).then(ok); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const texturesReady = () => Promise.all(waits);
function canvas(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, c); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return drain(t); }
// Lettering is drawn at twice its layout size, so it stays crisp when a visitor leans in
const LETTER = LITE ? 1.5 : 2, sharp = (w, h, draw) => canvas(w * LETTER, h * LETTER, (g) => { g.scale(LETTER, LETTER); draw(g, w, h); });
const SERIF = '"Noto Serif KR","Batang","AppleMyungjo",serif', SANS = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
let seq = 0;
const artKey = (t, o = {}) => { const k = 'art' + seq++; defs[k] = () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, ...o }); return k; };
const fitText = (g, s, px, max, f, w = 700) => { do { g.font = `${w} ${px}px ${f}`; px -= 2; } while (g.measureText(s).width > max && px > 8); };
const loaded = {};
export const QUIZ_DOOR = '?quiz'; // what the quiz frame answers to in place of a photo name
export const photoOf = {}; // material key -> photo name
// Lite photos hang as blank paper first. Every photo gets a small copy, and the ones nearest the visitor a sharp one
export const hung = {}; // material key -> photo
let paper, busy = 0;
const NEAR = 10, KEEP = 15, SMALL = 320, LARGE = Math.max(screen.width, screen.height) * Math.min(devicePixelRatio, 2) > 2000 ? 1600 : 1280;
const hang = (k) => {
  paper ||= canvas(4, 4, (g) => { g.fillStyle = '#d8d0c2'; g.fillRect(0, 0, 4, 4); });
  const key = artKey(paper, { roughness: 0.42 }), make = defs[key], p = hung[key] = { k, mats: [], pts: [], low: null, high: null, busy: false, tries: 0, after: 0 };
  defs[key] = () => { const m = make(); p.mats.push(m); return m; }; return key;
};
const show = (p) => { for (const m of p.mats) m.map = p.high || p.low || paper; };
async function fetchPhoto(p, sharpen, renderer) {
  p.busy = true; busy++;
  const put = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  try {
    const c = shrink(await fetchImage(`assets/photos/${p.k}.jpg`), sharpen ? LARGE : SMALL);
    if (!p.low) { p.low = put(sharpen ? shrink(c, SMALL) : c); renderer.initTexture(drain(p.low)); }
    if (sharpen) { p.high = put(c); renderer.initTexture(drain(p.high)); }
    p.tries = 0; show(p);
  } catch (e) { p.after = performance.now() + Math.min(30000, 1000 * 2 ** p.tries++); console.warn('photo not loaded yet', p.k); }
  p.busy = false; busy--;
}
export function stream(renderer, x, y, z) {
  const near = Object.values(hung), now = performance.now();
  for (const p of near) { p.d = Infinity; for (const v of p.pts) for (let i = 0; i < v.length; i += 3) p.d = Math.min(p.d, (v[i] - x) ** 2 + (v[i + 1] - y - 1.6) ** 2 + (v[i + 2] - z) ** 2); }
  near.sort((a, b) => a.d - b.d);
  near.forEach((p, i) => { if (i >= KEEP && p.high) { p.high.dispose(); p.high = null; show(p); } });
  const free = (p) => !p.busy && now > p.after, todo = [...near.slice(0, NEAR).filter((p) => free(p) && !p.high), ...near.slice(NEAR).filter((p) => free(p) && !p.low)];
  for (const p of todo) { if (busy >= 3) break; fetchPhoto(p, near.indexOf(p) < NEAR, renderer); }
}
export const art = {
  // One material per photo, shown whole and unretouched
  real: (k) => { const key = (loaded[k] ||= LITE ? hang(k) : (() => { let ok; waits.push(new Promise((r) => (ok = r))); const t = tl.load(`assets/photos/${k}.jpg`, ok, undefined, () => { console.error('photo missing', k); ok(); }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return artKey(t, { roughness: 0.42 }); })()); photoOf[key] = k; return key; },
  label: (a, b, c) => artKey(sharp(320, 170, (g, w) => {
    g.fillStyle = '#f5f0e6'; g.fillRect(0, 0, 320, 170); g.fillStyle = '#2b211a';
    const cut = a.indexOf('('), two = cut > 0 && !c; // 이름(형태): the form gets its own line
    fitText(g, two ? a.slice(0, cut) : a, 44, w - 40, SANS); g.fillText(two ? a.slice(0, cut) : a, 20, two ? 56 : 70);
    if (two) { fitText(g, a.slice(cut), 30, w - 40, SANS); g.fillText(a.slice(cut), 20, 94); }
    fitText(g, b, 28, w - 40, SANS); g.fillText(b, 20, two ? 136 : 114); if (c) { fitText(g, c, 26, w - 40, SANS); g.fillText(c, 20, 150); }
  })),
  title: (a, b, ink = '#fff6e6') => artKey(sharp(1024, 354, (g) => { g.fillStyle = ink; g.textAlign = 'center'; fitText(g, a, 150, 960, SERIF); g.fillText(a, 512, 185); g.font = `600 44px ${SANS}`; g.letterSpacing = '14px'; g.fillText(b, 512, 275); }), { transparent: true, depthWrite: false }),
  plaque: (a, b) => artKey(sharp(768, 230, (g) => { const l = g.createLinearGradient(0, 0, 768, 230); l.addColorStop(0, '#caa158'); l.addColorStop(0.5, '#e0c07e'); l.addColorStop(1, '#a87e39'); g.fillStyle = l; g.fillRect(0, 0, 768, 230); g.fillStyle = '#3a2410'; g.textAlign = 'center'; fitText(g, a, 96, 700, SERIF); g.fillText(a, 384, 120); g.font = `600 32px ${SANS}`; g.letterSpacing = '8px'; g.fillText(b, 384, 180); }), { metalness: 0.5, roughness: 0.35 }),
  banner: (a, b, col) => artKey(sharp(512, 1152, (g) => { g.fillStyle = col; g.fillRect(0, 0, 512, 1152); g.strokeStyle = '#e3c891'; g.lineWidth = 5; g.strokeRect(30, 30, 452, 1092); g.fillStyle = '#fff2dc'; g.textAlign = 'center'; g.font = `700 170px ${SERIF}`; g.fillText(a, 256, 630); g.font = `600 48px ${SANS}`; g.fillText(b, 256, 960); g.fillText('밍뮤 전시관', 256, 180); }), { roughness: 0.9 }),
  month: (a, ink = '#fff2dc') => artKey(sharp(450, 170, (g) => { g.fillStyle = ink; g.font = `700 130px ${SERIF}`; g.fillText(a, 10, 130); }), { transparent: true, depthWrite: false }),
  // a word for an empty bay upstairs
  bay: (a, b) => artKey(sharp(400, 230, (g) => { g.fillStyle = '#fff2dc'; g.textAlign = 'center'; fitText(g, a, 120, 380, SERIF); g.fillText(a, 200, 130); g.font = `600 30px ${SANS}`; g.letterSpacing = '6px'; g.fillText(b, 203, 195); }), { transparent: true, depthWrite: false }),
  // the frame that opens the quiz: one photo, very close
  quiz: (k, q) => { const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c); c.width = c.height = 512; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; waits.push(fetchImage(`assets/photos/${k}.jpg`).then((i) => { const w = i.naturalWidth; c.getContext('2d').drawImage(i, q.x * w, q.y * w, q.s * w, q.s * w, 0, 0, 512, 512); drain(t).needsUpdate = true; }).catch(() => console.error('photo missing', k))); const key = artKey(t, { roughness: 0.42 }); photoOf[key] = QUIZ_DOOR; return key; },
  map: () => artKey(canvas(1240, 960, (g, w, h, c) => drawPlan(c))),
};
export function setup(renderer) {
  aniso = Math.min(LITE ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const S = (o) => () => new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), n = (x) => new THREE.Vector2(x, x);
  const pbr = (id, ns = 1) => ({ map: tex(id + '_diff', true), normalMap: tex(id + '_nor'), roughnessMap: tex(id + '_rough'), normalScale: n(ns) });
  const marble = canvas(1024, 1024, (g) => {
    g.fillStyle = '#f1ece2'; g.fillRect(0, 0, 1024, 1024); let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { const x = R() * 1024, y = R() * 1024, r = 60 + R() * 200, c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(${R() > 0.5 ? '196,184,166' : '255,252,246'},.16)`); c.addColorStop(1, 'rgba(230,220,205,0)'); g.fillStyle = c; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (let i = 0; i < 26; i++) { let x = R() * 1024, y = R() * 1024, a = 0.7 + R() * 0.5; g.strokeStyle = `rgba(160,146,130,${0.05 + R() * 0.09})`; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 40; k++) { a += (R() - 0.5) * 0.7; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); } g.stroke(); }
  }); marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
  const plasterN = tex('white_plaster_02_nor'), fabN = tex('poly_wool_herringbone_nor'), velN = tex('velour_velvet_nor');
  Object.assign(defs, {
    stone: S({ ...pbr('marble_01', 0.35), roughness: 0.4 }), parquet: S({ ...pbr('herringbone_parquet', 0.22), roughness: 0.8 }), wood: S({ ...pbr('black_walnut_veneer_01', 0.4), roughness: 0.8, color: new THREE.Color(3.4, 3.6, 3.9) }),
    plaster: S({ normalMap: plasterN, normalScale: n(0.45), roughness: 0.9 }), white: S({ roughness: 0.6 }), marble: S({ map: marble, roughness: 0.34 }), black: S({ roughness: 0.5 }), brass: S({ metalness: 0.85, roughness: 0.33 }), leather: S({ roughness: 0.48 }),
    fabric: S({ normalMap: fabN, normalScale: n(0.5), roughness: 0.92, side: THREE.DoubleSide }), velvet: S({ normalMap: velN, normalScale: n(0.5), roughness: 0.95, side: THREE.DoubleSide }),
    glass: S({ transparent: true, opacity: 0.045, roughness: 0.04, metalness: 0, depthWrite: false, envMapIntensity: 3.5, side: THREE.DoubleSide }),
    glow: () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    exit: () => new THREE.MeshBasicMaterial({ map: canvas(410, 140, (g) => { g.fillStyle = '#0b7d43'; g.fillRect(0, 0, 410, 140); g.fillStyle = '#eafff2'; g.font = `700 84px ${SANS}`; g.textAlign = 'center'; g.fillText('비상구', 160, 100); g.beginPath(); g.moveTo(300, 70); g.lineTo(345, 34); g.lineTo(345, 56); g.lineTo(385, 56); g.lineTo(385, 84); g.lineTo(345, 84); g.lineTo(345, 106); g.fill(); }) }),
  });
}
// Baked light in, box-corrected reflections of the room itself
export function dress(mat, key, U) {
  if (key === 'exit') return mat;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec3 aN; attribute vec3 aL; uniform float uMix; varying vec3 vBake; varying vec3 vWP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvBake = mix(aN, aL, uMix); vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = 'uniform vec3 uMin; uniform vec3 uMax; uniform vec3 uProbe; varying vec3 vBake; varying vec3 vWP;\n' + s.fragmentShader;
    if (key === 'glow') s.fragmentShader = s.fragmentShader.replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', 'vec3 outgoingLight = vBake;');
    else s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `
      irradiance += vBake;
      #ifdef USE_ENVMAP
        vec3 rW = ( vec4( reflect( - geometryViewDir, geometryNormal ), 0.0 ) * viewMatrix ).xyz;
        vec3 tA = ( uMax - vWP ) / rW, tB = ( uMin - vWP ) / rW, tM = max( tA, tB );
        float tH = max( 0.0, min( min( tM.x, tM.y ), tM.z ) );
        vec3 rC = normalize( ( viewMatrix * vec4( normalize( vWP + rW * tH - uProbe ), 0.0 ) ).xyz );
        radiance += getIBLRadiance( - reflect( rC, geometryNormal ), geometryNormal, material.roughness );
      #endif`);
  };
  mat.customProgramCacheKey = () => 'baked-' + (key === 'glow' ? 'g' : 's');
  return mat;
}
