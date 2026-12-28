import * as THREE from 'three';
import { ROOMS, ROT, roomAt, drawPlan, drawUpper, UP, STAIR, climb, domeWalls, floorAt } from './rooms.js';
import { buckets, solids } from './build.js';
import { buildShell } from './museum.js';
import { buildExhibits } from './exhibits.js';
import { bake, savedLight } from './bake.js';
import { defs, setup, dress, texturesReady, hung, stream, photoOf, LITE, QUIZ_DOOR } from './materials.js';
import { PHOTOS } from './photos.js';
import { QUIZ_PAGE } from './quizpage.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
const $ = (id) => document.getElementById(id);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
const FULL = Math.min(devicePixelRatio, LITE ? 2 : 1.75); renderer.setPixelRatio(FULL); renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.45;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070c);
const camera = new THREE.PerspectiveCamera(68, 1, 0.06, 90); camera.rotation.order = 'YXZ'; scene.add(camera);
const composer = LITE ? null : new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
if (composer) { composer.addPass(new RenderPass(scene, camera)); composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.05, 0.5, 1.6)); composer.addPass(new OutputPass()); }
// an upright phone sees at least 50 degrees across
const resize = () => { renderer.setSize(innerWidth, innerHeight); composer?.setPixelRatio(renderer.getPixelRatio()); composer?.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = Math.max(68, Math.min(88, 114.6 * Math.atan(0.4663 / camera.aspect))); camera.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();
const me = { x: 0, z: 20.2, yaw: 0, pitch: 0, bob: 0, y: 0, vy: 0, eye: 0, air: false, want: 0, sit: false, low: 0, room: '' }; let lit = true, flash = true, ready = false, planOpen = false;
const torch = new THREE.SpotLight(0xffe9c8, 75, 26, 0.42, 0.65, 2); torch.position.set(0.22, -0.2, 0.05); torch.target.position.set(0, -0.12, -4); torch.castShadow = !LITE; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = 0.3; torch.shadow.bias = -0.0006; torch.shadow.normalBias = 0.03; camera.add(torch, torch.target);
const uMix = { value: 0 }, envs = {}, byRoom = {}, shots = [];
async function load() {
  setup(renderer); buildShell(); buildExhibits();
  const jobs = [];
  for (const room in buckets) {
    const r = ROOMS[room], rot = room === 'rot', cx = (r.x[0] + r.x[1]) / 2, cz = (r.z[0] + r.z[1]) / 2, h = rot ? ROT.r : 0;
    const probe = new THREE.Vector3(cx, rot ? 3.4 : 2.4, rot ? 4.6 : cz);
    const U = { uMix, uProbe: { value: probe }, uMin: { value: new THREE.Vector3(rot ? -h : r.x[0], 0, rot ? -h : r.z[0]) }, uMax: { value: new THREE.Vector3(rot ? h : r.x[1], r.h, rot ? h : r.z[1]) } };
    byRoom[room] = { probe, mats: [] };
    for (const key in buckets[room]) {
      const b = buckets[room][key], g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, s));
      f('position', b.p, 3); f('normal', b.n, 3); f('uv', b.uv, 2); f('color', b.c, 3); g.setIndex(b.i);
      if (hung[key]) hung[key].pts.push(b.p);
      const mat = dress(defs[key](), key, U), m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; if (photoOf[key]) { m.userData.photo = photoOf[key]; shots.push(m); }
      const solid = !['glow', 'glass', 'exit'].includes(key) && !mat.transparent; m.castShadow = solid; m.receiveShadow = solid; if (mat.isMeshStandardMaterial) byRoom[room].mats.push(mat);
      scene.add(m); jobs.push({ room, mat: key, b, g, done: (n, l) => { g.setAttribute('aN', new THREE.BufferAttribute(n, 3)); g.setAttribute('aL', new THREE.BufferAttribute(l, 3)); } });
    }
  }
  const t0 = performance.now(); const verts = (LITE && await savedLight(jobs)) || await bake(jobs, (p) => { $('bar').style.width = Math.round(p * 92) + '%'; }); await texturesReady();
  // reflections: one capture per room for each light state
  const pm = new THREE.PMREMGenerator(renderer), cube = new THREE.WebGLCubeRenderTarget(LITE ? 128 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.1, 60, cube); torch.visible = false;
  for (const s of [0, 1]) { uMix.value = s; for (const k in byRoom) { cam.position.copy(byRoom[k].probe); cam.update(renderer, scene); (envs[k] ||= [])[s] = pm.fromCubemap(cube.texture).texture; } }
  cube.dispose(); pm.dispose(); uMix.value = 1; applyEnv(1); torch.visible = true; ready = true; $('bar').style.width = '100%'; $('go').textContent = touch ? '눌러서 들어가기' : '클릭해서 들어가기'; $('gate').classList.add('ready');
  console.info(`museum ready: ${verts} vertices, ${jobs.length} meshes, light ${Math.round(performance.now() - t0)} ms`);
  const v = new URLSearchParams(location.hash.slice(1)).get('view');
  if (v) { const [x, z, yaw, pitch, l] = v.split(',').map(Number); Object.assign(me, { x, z, yaw, pitch }); lit = !!l; uMix.value = l ? 1 : 0; applyEnv(uMix.value); $('gate').hidden = true; $('hud').hidden = true; }
}
let envState = -1; function applyEnv(s) { if (s === envState) return; envState = s; for (const k in byRoom) for (const m of byRoom[k].mats) { m.envMap = envs[k][s]; m.needsUpdate = true; } }
// ---- input
const keys = new Set(), el = renderer.domElement; let drag = false, lost = false, noLock = false, from = [0, 0];
const enter = () => { if (lost) location.reload(); if (!ready || lost) return; $('gate').hidden = true; if (touch) return; const p = el.requestPointerLock?.(); if (p?.then) p.then(() => { noLock = false; }, () => { noLock = true; }); else if (!el.requestPointerLock) noLock = true; };
$('gate').addEventListener('click', enter); el.addEventListener('mousedown', (e) => {
  from = [e.clientX, e.clientY]; if (viewing) return closeView(); if (document.pointerLockElement === el) { const k = aim(); if (k) return openView(k); }
  drag = true; if (ready && document.pointerLockElement !== el) enter(); }); addEventListener('mouseup', () => { drag = false; });
// where the mouse can't be held, a click without a drag looks at the photo under it
el.addEventListener('click', (e) => { if (!noLock || touch || viewing || !$('gate').hidden || Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) return; const k = aim(e.clientX, e.clientY); if (k) openView(k); });
addEventListener('mousemove', (e) => { if (viewing) { if (document.pointerLockElement === el) pan(-e.movementX, -e.movementY); return; } if (!ready || (document.pointerLockElement !== el && !drag)) return; me.yaw -= e.movementX * 0.0021; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - e.movementY * 0.0021)); });
// Phones may take the graphics memory back while the page is in the background
el.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; document.exitPointerLock?.(); $('gate').hidden = false; $('gate').classList.add('ready'); $('go').textContent = touch ? '화면을 눌러 다시 열기' : '클릭해서 다시 열기'; });
// ---- touch: the left side of the screen walks, the rest looks around
let touch = false; const stick = { id: null, x: 0, y: 0, f: 0, s: 0, run: false }, looks = new Map(), taps = new Map(), REACH = 52;
const useTouch = () => { if (touch) return; touch = true; document.body.classList.add('touch'); if (ready) $('go').textContent = '눌러서 들어가기'; }; if (LITE) useTouch();
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') useTouch(); }, true);
const rest = () => { Object.assign(stick, { id: null, f: 0, s: 0, run: false }); $('stick').style.cssText = $('knob').style.cssText = ''; $('stick').classList.remove('on', 'run'); };
el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false }); // no mouse events after a tap
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) addEventListener(n, (e) => { if (touch) e.preventDefault(); });
el.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch' || !ready || !$('gate').hidden) return;
  el.setPointerCapture?.(e.pointerId); taps.set(e.pointerId, [e.clientX, e.clientY, performance.now()]);
  if (stick.id === null && e.clientX < innerWidth * 0.45) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY }); $('stick').style.cssText = `left:${e.clientX - 60}px;top:${e.clientY - 60}px;bottom:auto`; $('stick').classList.add('on'); }
  else looks.set(e.pointerId, [e.clientX, e.clientY]);
});
el.addEventListener('pointermove', (e) => {
  if (e.pointerId === stick.id) {
    const x = e.clientX - stick.x, y = e.clientY - stick.y, l = Math.hypot(x, y), v = Math.max(0, Math.min(1, (l - 7) / (REACH - 7))), k = Math.min(1, REACH / (l || 1));
    stick.s = l ? x / l * v : 0; stick.f = l ? -y / l * v : 0; stick.run = l > REACH * 1.5; $('stick').classList.toggle('run', stick.run); $('knob').style.transform = `translate(${x * k}px,${y * k}px)`;
  } else if (looks.has(e.pointerId)) {
    const p = looks.get(e.pointerId); me.yaw -= (e.clientX - p[0]) * 0.005; me.pitch = Math.max(-1.45, Math.min(1.45, me.pitch - (e.clientY - p[1]) * 0.005)); looks.set(e.pointerId, [e.clientX, e.clientY]);
  }
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => {
  if (e.pointerId === stick.id) rest(); looks.delete(e.pointerId); const t = taps.get(e.pointerId); taps.delete(e.pointerId);
  if (n === 'pointerup' && t && !viewing && performance.now() - t[2] < 350 && Math.hypot(e.clientX - t[0], e.clientY - t[1]) < 10) { const k = aim(t[0], t[1]); if (k) openView(k); }
});
const release = () => { rest(); looks.clear(); }; addEventListener('blur', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
const plan = () => { planOpen = !planOpen; $('plan').hidden = !planOpen; };
const press = { bJump: () => { me.want = 0.12; }, bSit: () => { me.sit = !me.sit; }, bMap: plan, bLamp: () => { lit = !lit; }, bTorch: () => { flash = !flash; }, plan };
for (const id in press) $(id).addEventListener('pointerdown', (e) => { if (!ready || (id === 'plan' && !touch)) return; e.preventDefault(); press[id](); });
let pads = ''; function buttons() { const s = `${me.sit}${lit}${flash}${planOpen}`; if (s === pads) return; pads = s; $('bSit').classList.toggle('on', me.sit); $('bSit').textContent = me.sit ? '서기' : '앉기'; $('bLamp').textContent = lit ? '불 끄기' : '불 켜기'; $('bTorch').hidden = lit; $('bTorch').classList.toggle('on', flash); $('bMap').classList.toggle('on', planOpen); }
// ---- a photo up close: aim at one within reach and press
const REACHES = 6, ray = new THREE.Raycaster(), spotOn = new THREE.Vector2(); ray.far = REACHES; let viewing = null, aimed = null, aimAt = 0;
function aim(x = innerWidth / 2, y = innerHeight / 2) { camera.updateMatrixWorld(); ray.setFromCamera(spotOn.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); const hit = ray.intersectObjects(shots, false)[0]; return hit && (hit.point.y > UP) === (camera.position.y > UP) ? hit.object.userData.photo : null; }
const lens = { s: 1, x: 0, y: 0 }, tips = new Map(); let swiped = false;
function place() {
  const i = $('shot'), r = Math.min(i.clientWidth / (i.naturalWidth || 1), i.clientHeight / (i.naturalHeight || 1)), mx = Math.max(0, (i.naturalWidth * r * lens.s - innerWidth) / 2), my = Math.max(0, (i.naturalHeight * r * lens.s - innerHeight) / 2);
  lens.x = Math.max(-mx, Math.min(mx, lens.x)); lens.y = Math.max(-my, Math.min(my, lens.y)); i.style.transform = `translate(${lens.x}px,${lens.y}px) scale(${lens.s})`;
}
const pan = (dx, dy) => { lens.x += dx; lens.y += dy; place(); };
const zoom = (f, cx = innerWidth / 2, cy = innerHeight / 2) => { const was = lens.s, x = cx - innerWidth / 2, y = cy - innerHeight / 2; lens.s = Math.max(1, Math.min(5, was * f)); const q = lens.s / was; lens.x = x - (x - lens.x) * q; lens.y = y - (y - lens.y) * q; place(); };
// the quiz lies over the exhibition, which waits underneath
let quizOpen = false;
function openQuiz() { quizOpen = true; release(); keys.clear(); drag = false; me.sit = false; sitAt = 0; document.exitPointerLock?.(); $('look').hidden = true; const q = $('quiz'); q.srcdoc = QUIZ_PAGE; q.hidden = false; q.onload = () => q.contentWindow.focus(); }
function closeQuiz() { if (!quizOpen) return; quizOpen = false; $('quiz').hidden = true; $('quiz').onload = null; $('quiz').removeAttribute('srcdoc'); aimAt = 0; aimed = null; focus(); if (!touch) enter(); }
addEventListener('message', (e) => { if (e.source === $('quiz').contentWindow && e.data === 'quiz-close') closeQuiz(); });
addEventListener('keydown', (e) => { if (quizOpen) { e.stopImmediatePropagation(); if (e.code === 'Escape') closeQuiz(); } });
function openView(k) {
  if (k === QUIZ_DOOR) return openQuiz();
  const [name, date, , work, by] = PHOTOS[k]; viewing = k; release(); keys.clear(); drag = false; Object.assign(lens, { s: 1, x: 0, y: 0 }); tips.clear();
  $('shot').onload = place; $('shot').src = `assets/photos/${k}.jpg`; $('shot').alt = name; $('shot').style.transform = ''; $('shotName').textContent = name; $('shotInfo').textContent = [work, date, by && '사진 ' + by].filter(Boolean).join(' · '); $('view').hidden = false; $('look').hidden = true;
}
function closeView() { if (!viewing) return; viewing = null; $('view').hidden = true; $('shot').onload = null; $('shot').removeAttribute('src'); aimAt = 0; aimed = null; }
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) closeView(); });
addEventListener('wheel', (e) => { if (!viewing) return; if (document.pointerLockElement) zoom(Math.exp(-e.deltaY * 0.0015)); else zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); });
$('view').addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
$('view').addEventListener('pointerdown', (e) => { if (!tips.size) swiped = false; tips.set(e.pointerId, [e.clientX, e.clientY, e.clientX, e.clientY]); if (tips.size > 1) swiped = true; $('view').setPointerCapture?.(e.pointerId); });
$('view').addEventListener('pointermove', (e) => {
  const p = tips.get(e.pointerId); if (!p) return; const other = [...tips].find(([id]) => id !== e.pointerId)?.[1], x = e.clientX, y = e.clientY;
  if (Math.hypot(x - p[2], y - p[3]) > 8) swiped = true;
  if (other) { const a = Math.hypot(p[0] - other[0], p[1] - other[1]), b = Math.hypot(x - other[0], y - other[1]); lens.x += (x - p[0]) / 2; lens.y += (y - p[1]) / 2; zoom(b / Math.max(a, 1), (x + other[0]) / 2, (y + other[1]) / 2); } else if (lens.s > 1) pan(x - p[0], y - p[1]);
  p[0] = x; p[1] = y;
});
$('view').addEventListener('pointerup', (e) => { if (!tips.delete(e.pointerId) || tips.size || swiped) return; closeView(); }); $('view').addEventListener('pointercancel', (e) => { tips.delete(e.pointerId); swiped = true; });
// first of the key handlers: an open photo takes every key
addEventListener('keydown', (e) => { if (!viewing) { if (e.code === 'KeyE' && ready && !e.repeat && $('gate').hidden) { const k = aim(); if (k) openView(k); } return; } e.stopImmediatePropagation(); if (e.ctrlKey || e.code === 'Space') e.preventDefault(); if (!e.repeat && ['Escape', 'KeyE', 'Space', 'Enter'].includes(e.code)) closeView(); });
// Ctrl or C crouches: a tap stays down until the next tap, holding lasts as long as the key
const SIT = ['ControlLeft', 'ControlRight', 'KeyC']; let sitAt = 0, sitWas = false;
addEventListener('keydown', (e) => { if (!ready || e.repeat || !SIT.includes(e.code) || !$('gate').hidden) return; sitWas = me.sit; me.sit = true; sitAt = performance.now(); });
addEventListener('keyup', (e) => { if (!SIT.includes(e.code) || !sitAt) return; if (sitWas || performance.now() - sitAt > 300) me.sit = false; sitAt = 0; });
// Browsers close the tab on Ctrl+W, which is also Ctrl held while walking: have them ask first
addEventListener('beforeunload', (e) => { if (keys.has('ControlLeft') || keys.has('ControlRight')) e.preventDefault(); });
addEventListener('keydown', (e) => { if (ready && e.ctrlKey) e.preventDefault(); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.repeat || !ready) return; keys.add(e.code); if (e.code === 'Space') me.want = 0.12; if (e.code === 'KeyF') flash = !flash; if (e.code === 'KeyL') lit = !lit; if (e.code === 'KeyM') plan(); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); if (sitAt) { me.sit = false; sitAt = 0; } });
const RAD = 0.34, STEP = 0.2, G = 12, JUMP = 3.8; // the visitor is an upright cylinder; a jump rises 0.6 m
// feet: anything whose top is no higher than this is underfoot, not in the way
export function collide(p, feet = STEP) {
  if (feet < 3) for (let it = 0; it < 3; it++) for (const s of solids) { // all furniture stands on the ground floor
    if (s.h <= feet) continue;
    if (s.b) { const [a, b, c, d] = s.b, nx = Math.max(a, Math.min(c, p.x)), nz = Math.max(b, Math.min(d, p.z)), dx = p.x - nx, dz = p.z - nz, q = dx * dx + dz * dz; if (q >= RAD * RAD) continue; if (q > 1e-9) { const l = Math.sqrt(q); p.x = nx + dx / l * RAD; p.z = nz + dz / l * RAD; } else { const e = [p.x - a, c - p.x, p.z - b, d - p.z], m = Math.min(...e), i = e.indexOf(m); if (i === 0) p.x = a - RAD; else if (i === 1) p.x = c + RAD; else if (i === 2) p.z = b - RAD; else p.z = d + RAD; } }
    else { const dx = p.x - s.c[0], dz = p.z - s.c[1], l = Math.hypot(dx, dz), R = s.c[2] + RAD; if (l < R && l > 1e-6) { p.x = s.c[0] + dx / l * R; p.z = s.c[1] + dz / l * R; } }
  }
  domeWalls(p, feet);
}
// Highest top under the body that is within reach of the feet
export function ground(p, feet) {
  let y = floorAt(p, feet); if (feet > 3) return y;
  for (const s of solids) if (s.h > y && s.h <= feet) { const d = s.b ? Math.hypot(p.x - Math.max(s.b[0], Math.min(s.b[2], p.x)), p.z - Math.max(s.b[1], Math.min(s.b[3], p.z))) : Math.hypot(p.x - s.c[0], p.z - s.c[1]) - s.c[2]; if (d < RAD) y = s.h; }
  return y;
}
export function step(dt) {
  let f = (keys.has('KeyW') || keys.has('ArrowUp')) - (keys.has('KeyS') || keys.has('ArrowDown')), s = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft'));
  const byKey = f || s; if (!byKey) { f = stick.f; s = stick.s; }
  if (f || s) { const c0 = climb(me, me.y + STEP), l = Math.hypot(f, s), run = byKey ? keys.has('ShiftLeft') || keys.has('ShiftRight') : stick.run, pace = (me.sit ? 1.5 : run ? 5.6 : 3) * (byKey ? 1 : l), v = (c0?.t > STAIR.from && c0.t < STAIR.to ? Math.min(pace, c0.d * 2.6) : pace) * dt, F = f / l, R = s / l, S = Math.sin(me.yaw), C = Math.cos(me.yaw), n = Math.ceil(v / 0.15); for (let i = 0; i < n; i++) { me.x += (-S * F + C * R) * v / n; me.z += (-C * F - S * R) * v / n; collide(me, me.y + (me.air ? 0.02 : STEP)); } if (!me.air) me.bob += v * 2.1;
    // on the round stair nobody sprints, and the view turns with the climb, so walking straight on follows the steps
    const c1 = climb(me, me.y + STEP); if (c0?.t && c1?.t && c1.t > STAIR.from && c1.t < STAIR.to && Math.abs(c1.t - c0.t) < 40) me.yaw -= c1.T.s * (c1.t - c0.t) * Math.PI / 180; }
  me.want -= dt; if (!me.air && me.want > 0) { if (!sitAt) me.sit = false; me.vy = JUMP; me.air = true; me.want = 0; }
  const g = ground(me, me.y + (me.air ? 0.02 : STEP)), was = me.y;
  if (!me.air) { if (me.y - g > STEP) { me.air = true; me.vy = 0; } else me.y = g; }
  if (me.air) { me.y += me.vy * dt - G * dt * dt / 2; me.vy -= G * dt; if (me.y <= g && (me.vy < 0 || me.y < g - 0.02)) { me.y = g; me.vy = 0; me.air = false; } }
  me.low += ((me.sit ? 1 : 0) - me.low) * (1 - Math.exp(-11 * dt));
  // the eye follows a jump exactly and glides over a step
  me.eye = me.air ? me.eye + me.y - was : me.eye + (me.y - me.eye) * (1 - Math.exp(-14 * dt));
}
let last = performance.now(), said = 0, looked = 0;
// A slower graphics chip walks with a softer picture, and gets full sharpness back whenever the visitor stands still to look
const LEAST = Math.min(1, FULL); let walk = FULL, ratio = FULL, spent = 0, drawn = 0, slow = 0, still = 0, pose = '';
function pace(raw) {
  const p = [me.x, me.y - me.low, me.z, me.yaw, me.pitch].map((v) => v.toFixed(3)).join(); still = p === pose ? still + raw : 0; pose = p;
  const want = still > 0.25 ? FULL : walk; if (want !== ratio) { ratio = want; renderer.setPixelRatio(ratio); resize(); spent = drawn = 0; return; }
  if (raw > 0.25 || still || !$('gate').hidden) { spent = drawn = 0; return; }
  spent += raw; if (++drawn < 30) return;
  slow = spent / drawn > 1 / 30 ? slow + 1 : 0; spent = drawn = 0;
  if (slow > 1 && walk > LEAST) { walk = Math.max(LEAST, walk * 0.8); slow = 0; }
}
function frame(now) {
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; requestAnimationFrame(frame); if (!ready || lost || viewing || quizOpen) return;
  for (let r = Math.min(0.2, raw); r > 1e-6; r -= 1 / 60) step(Math.min(r, 1 / 60)); pace(raw); camera.position.set(me.x, 1.63 - 0.65 * me.low + me.eye + Math.sin(me.bob) * 0.018, me.z); camera.rotation.set(me.pitch, me.yaw, 0);
  uMix.value = Math.max(0, Math.min(1, uMix.value + (lit ? dt : -dt) * 1.1)); applyEnv(uMix.value > 0.5 ? 1 : 0); torch.intensity = flash ? 75 * (1 - uMix.value) : 0;
  const k = me.y > UP - 0.1 ? 'up' : roomAt(me.x, me.z); if (k !== me.room && $('gate').hidden) { me.room = k; $('room').textContent = k === 'up' ? '2층 · 2027년' : ROOMS[k].name; $('room').classList.add('on'); said = now; } if (now - said > 2600) $('room').classList.remove('on');
  if (planOpen) (me.y > UP / 2 ? drawUpper : drawPlan)($('plan'), me); if (now - aimAt > 150) { aimAt = now; const k = $('gate').hidden ? aim() : null; if (k !== aimed) { aimed = k; $('look').hidden = !k; $('look').classList.toggle('door', k === QUIZ_DOOR); } }
  if (touch) buttons();
  if (LITE && now - looked > 250) { looked = now; stream(renderer, me.x, me.y, me.z); }
  if (composer) composer.render(); else renderer.render(scene, camera);
}
window.museum = { me, aim, lens, get viewing() { return viewing; }, get quizOpen() { return quizOpen; }, keys, step, solids, stick, hung, info: () => renderer.info.render, memory: () => renderer.info.memory, get ready() { return ready; } };
requestAnimationFrame(frame); load().catch((e) => { console.error(e); $('go').textContent = '불러오지 못했어요. 새로 고침해 주세요'; });
