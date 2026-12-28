// 누구 코스게? A photo shown very close: whose costume is it? Runs on its own page, or in a frame over the exhibition.
import { QUIZ, PEOPLE, TRIPTYCH, isRight } from './quizdata.js';
import { CUTS } from './quizcuts.js';
const $ = (id) => document.getElementById(id), stage = $('stage'), inside = window.frameElement?.id === 'quiz';
const h = (tag, o = {}, ...kids) => { const { on, css, ...rest } = o, e = Object.assign(document.createElement(tag), rest); if (on) e.addEventListener('click', on); if (css) e.style.cssText = css; e.append(...kids.filter((k) => k || k === '')); return e; };
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const touch = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
if (/genex\.technology$/.test((inside ? parent : window).location.hostname)) document.body.classList.add('guest'); // the site's own button sits in the top right corner
// ---- the visible height, which an open phone keyboard makes smaller
const fit = () => { const v = window.visualViewport; document.documentElement.style.setProperty('--h', Math.round(v ? v.height * v.scale : innerHeight) + 'px'); scrollTo(0, 0); }; fit(); addEventListener('resize', fit); visualViewport?.addEventListener('resize', fit);
// ---- what is remembered on this device
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('miuquiz.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('miuquiz.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
let sound = store.get('sound', true), typing = store.get('typing', false);
// ---- small sounds
let ac; const note = (f, t, len, vol = 0.12, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + len); };
const TUNES = { right: [[659, 0, .25], [988, .09, .45]], wrong: [[233, 0, .28, .14, 'triangle'], [175, .12, .42, .14, 'triangle']], wide: [[523, 0, .14, .06]], tick: [[880, 0, .07, .05]], end: [[523, 0, .4], [659, .12, .4], [784, .24, .7]] };
const play = (n) => { if (!sound) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); for (const t of TUNES[n]) note(...t); } catch { /* no sound here */ } };
// ---- the three games
const MODES = {
  ten: { name: '10문제', text: '적게 볼수록 높은 점수', unit: '점' },
  streak: { name: '연속 맞히기', text: '틀리면 끝', unit: '연속' },
  minute: { name: '60초', text: '시간 안에 최대한 많이', unit: '개' },
};
const POINTS = [100, 70, 40], url = (k) => `assets/photos/${k}.jpg`, bestKey = (m) => `best.${m}.${typing ? 'type' : 'four'}`, say = (m, n) => m === 'streak' ? `${n}개 연속` : n + MODES[m].unit;
const ready = {}, photo = (src) => (ready[src] ||= (() => { const i = new Image(); i.src = src; return i.decode().then(() => i, (e) => { delete ready[src]; throw e; }); })()), whole = (q) => TRIPTYCH[q.k] || [q.k];
// the enlarged part of a photo: a few of them share a file, which is fetched once
const packs = {}, cut = {}, pack = (n) => (packs[n] ||= fetch(`assets/quiz/${String(n).padStart(2, '0')}.bin`).then((r) => { if (!r.ok) throw new Error('photo ' + r.status); return r.arrayBuffer(); }).catch((e) => { delete packs[n]; throw e; }));
const close = async (k) => { const [n, at, len] = CUTS[k], b = await pack(n); cut[k] ||= URL.createObjectURL(new Blob([new Uint8Array(b, at, len)], { type: 'image/jpeg' })); return photo(cut[k]); };
let g = null, screen = 'title', act = {};
const bar = (l, m, r) => { $('left').replaceChildren(l); $('mid').replaceChildren(m); $('right').replaceChildren(r); $('right').classList.remove('hurry'); };
const leave = () => { if (inside) parent.postMessage('quiz-close', '*'); else location.href = 'index.html'; };
const soundButton = () => { const b = h('button', { textContent: sound ? '소리 켜짐' : '소리 꺼짐', on: () => { sound = !sound; store.set('sound', sound); b.textContent = sound ? '소리 켜짐' : '소리 꺼짐'; play('wide'); } }); return b; };
const place = (img, c) => { img.style.width = 100 / c.s + '%'; img.style.left = -c.x / c.s * 100 + '%'; img.style.top = -c.y / c.s * 100 + '%'; };
const frame = (inner) => h('div', { className: 'frame' }, h('div', { className: 'mat' }, inner));
function title() {
  g = null; screen = 'title'; act = { 1: () => start('ten'), 2: () => start('streak'), 3: () => start('minute') };
  bar(h('button', { textContent: inside ? '← 전시관으로' : '밍뮤 전시관', on: leave }), '', soundButton());
  const best = (m) => { const b = store.get(bestKey(m), 0); return b ? '최고 기록 ' + say(m, b) : ''; };
  const ways = h('div', { className: 'line' }, ...[[false, '보기 4개'], [true, '직접 입력']].map(([t, s]) => { const b = h('button', { className: 'pill' + (typing === t ? ' on' : ''), textContent: s, on: () => { typing = t; store.set('typing', t); title(); } }); b.setAttribute('aria-pressed', typing === t); return b; }));
  stage.replaceChildren(h('h1', { className: 'big', textContent: '누구 코스게?' }), h('p', { className: 'lite', textContent: '확대된 사진을 보고 코스를 맞혀 보세요' }),
    h('div', { className: 'modes' }, ...Object.entries(MODES).map(([m, o]) => h('button', { className: 'card', on: () => start(m) }, o.name, h('small', { textContent: o.text }), h('b', { textContent: best(m) })))), ways);
}
function start(mode) {
  let deck = mix(QUIZ);
  if (mode === 'ten') { const seen = new Set(); deck = deck.filter((q) => !seen.has(q.who) && seen.add(q.who)).slice(0, 10); } // ten different characters
  g = { mode, typing, deck, i: -1, hits: [], score: 0, spare: 3, left: 60, tick: 60 }; next();
}
function choices(q) { // one other character from the same work when there is one, the rest from anywhere
  const others = mix(PEOPLE.filter(([w]) => w !== q.who)), near = others.find(([, work]) => work === q.work), rest = others.filter((o) => o !== near);
  return mix([q.who, ...[near, ...rest].filter(Boolean).slice(0, 3).map(([w]) => w)]);
}
const top = () => g.mode === 'ten' ? `${g.i + 1} / 10` : g.mode === 'streak' ? `${g.i + 1}번째` : `${g.hits.length}개`;
const tally = () => g.mode === 'ten' ? `${g.score}점` : g.mode === 'streak' ? `${g.hits.length}개 연속` : `${Math.ceil(g.left)}초`;
const status = () => { bar(top(), h('button', { textContent: '그만하기', on: title }), tally()); };
async function next() {
  if (++g.i >= g.deck.length) return result();
  const game = g, q = g.q = g.deck[g.i]; g.level = 0; g.seen = 0; screen = 'wait'; act = {}; status();
  const slow = setTimeout(() => { if (g === game) stage.replaceChildren(h('p', { className: 'lite', textContent: '사진을 거는 중' })); }, 250);
  try { await close(q.k); } catch { clearTimeout(slow); if (g === game) stage.replaceChildren(h('p', { className: 'lite', textContent: '사진을 불러오지 못했어요' }), h('button', { className: 'pill on', textContent: '다시 불러오기', on: () => { g.i--; next(); } })); return; }
  clearTimeout(slow); if (g !== game) return;
  for (const n of g.deck.slice(g.i + 1, g.i + (g.mode === 'minute' ? 5 : 3))) close(n.k).catch(() => {}); for (const k of whole(q)) photo(url(k)).catch(() => {});
  ask(q);
}
function ask(q) {
  screen = 'ask'; const img = h('img', { src: cut[q.k], alt: '' }), crop = h('div', { className: 'crop still' }, img); place(img, q.crops[0]);
  const hint = g.mode === 'minute' ? null : h('button', { id: 'hint', className: 'pill', on: widen }), reply = h('div', { id: 'reply' });
  act = { h: widen };
  g.wide = () => { crop.classList.remove('still'); place(img, q.crops[g.level]); label(); };
  const label = () => { if (!hint) return; const end = g.level > 1, out = g.mode === 'streak' && !g.spare; hint.disabled = end || out; hint.textContent = end ? '여기까지 볼 수 있어요' : g.mode === 'ten' ? `조금 더 보기 (−${POINTS[g.level] - POINTS[g.level + 1]}점)` : `조금 더 보기 (${g.spare}번 남음)`; }; label();
  if (g.typing) {
    const input = h('input', { type: 'text', placeholder: '캐릭터 이름', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', maxLength: 30 }); input.setAttribute('aria-label', '캐릭터 이름'); input.setAttribute('autocorrect', 'off');
    const form = h('form', { id: 'type' }, input, h('div', { className: 'line' }, h('button', { type: 'submit', className: 'pill on', textContent: '확인' }), h('button', { type: 'button', className: 'pill', textContent: '모르겠어요', on: () => judge(false) })));
    form.addEventListener('submit', (e) => { e.preventDefault(); if (input.value.trim()) judge(isRight(q, input.value)); }); reply.append(form); if (hint) reply.append(hint);
    if (!touch || g.keyboard) setTimeout(() => input.focus(), 0); input.addEventListener('focus', () => { if (g) g.keyboard = g.mode === 'minute'; });
  } else {
    reply.append(h('div', { id: 'opts' }, ...choices(q).map((w, i) => { const go = () => judge(w === q.who); act[i + 1] = go; return h('button', { className: 'card', textContent: w, on: go }); }))); if (hint) reply.append(hint);
  }
  stage.replaceChildren(h('div', { id: 'ask', className: g.typing ? 'typing' : '' }, frame(crop), reply)); status(); last = performance.now();
}
function widen() {
  if (screen !== 'ask' || g.mode === 'minute' || g.level > 1 || (g.mode === 'streak' && !g.spare)) return;
  if (g.mode === 'streak') g.spare--; g.level++; play('wide'); g.wide();
}
function judge(right) {
  if (screen !== 'ask') return; screen = 'answer'; const q = g.q, mode = g.mode, gain = right && mode === 'ten' ? POINTS[g.level] : 0;
  if (right) { g.hits.push(q); g.score += gain; } else if (mode === 'minute') g.left = Math.max(0, g.left - 3);
  play(right ? 'right' : 'wrong'); status(); if (mode !== 'minute') document.activeElement?.blur?.();
  const over = mode === 'streak' ? !right || g.i + 1 >= g.deck.length : mode === 'ten' ? g.i + 1 >= g.deck.length : g.left <= 0;
  const game = g, go = () => { if (screen !== 'answer' || g !== game) return; clearTimeout(g.wait); if (over) result(); else next(); };
  // as large as the wall allows, never cut
  const upright = innerWidth <= innerHeight, room = upright ? 'calc(var(--h) - 352px)' : 'calc(var(--h) - 140px)', wide = upright ? '82vw' : '52vw';
  const pic = h('div', { id: 'whole', css: `width:min(${wide}, calc(max(90px, ${room}) * ${q.ratio}));aspect-ratio:${q.ratio}` }, ...whole(q).map((k) => h('img', { src: url(k), alt: '' })));
  const note = right ? gain && `+${gain}점` : mode === 'minute' ? '−3초' : '';
  stage.replaceChildren(h('div', { id: 'answer' }, frame(pic), h('div', { id: 'said' }, h('p', { className: 'big', textContent: right ? '정답!' : '아쉬워요' }), note && h('p', { id: 'gain', className: 'lite', textContent: note }),
    h('div', { className: 'plate' }, q.name, h('small', { textContent: [q.work, q.date].filter(Boolean).join(' · ') }), q.by && h('small', { textContent: '사진 ' + q.by })), h('button', { className: 'pill on', textContent: over ? '결과 보기' : '다음 문제', on: go }))));
  act = { Enter: go, ' ': go }; if (mode === 'minute') g.wait = setTimeout(go, right ? 1100 : 1700); // the clock stands still meanwhile
}
function result() {
  screen = 'result'; const { mode, hits, score } = g, n = mode === 'ten' ? score : hits.length, was = store.get(bestKey(mode), 0), record = n > was; if (record) store.set(bestKey(mode), n); play('end');
  const again = () => start(mode); act = { Enter: again }; document.activeElement?.blur?.();
  bar(`${MODES[mode].name} · ${g.typing ? '직접 입력' : '보기 4개'}`, '', '최고 ' + say(mode, Math.max(n, was)));
  const all = hits.length && hits.length === QUIZ.length ? '모든 사진을 맞혔어요!' : '';
  stage.replaceChildren(...[h('p', { className: 'lite', textContent: all || (mode === 'ten' ? `10문제 중 ${hits.length}개 정답` : mode === 'streak' ? '연속으로 맞힌 코스' : '60초 동안 맞힌 코스') }), h('p', { className: 'big', textContent: say(mode, n) }), record && h('p', { className: 'lite', textContent: '새 최고 기록!' }),
    hits.length ? h('div', { id: 'wall' }, ...hits.map((q) => { const i = h('img', { src: cut[q.k], alt: '' }); place(i, q.crops[2]); const f = frame(h('div', { className: 'crop' }, i)); f.title = q.name; return f; })) : h('p', { className: 'lite', textContent: '다음 판에는 벽을 채워 봐요' }),
    h('div', { className: 'line' }, h('button', { className: 'pill on', textContent: '한 판 더', on: again }), h('button', { className: 'pill', textContent: '다른 방식', on: title }), h('button', { className: 'pill', textContent: '전시관 가기', on: leave }))].filter(Boolean));
}
// ---- the clock of the 60 second game: runs only while a question is on the wall and the page is in view
let last = performance.now();
function clock(now) {
  requestAnimationFrame(clock); const dt = Math.min(0.25, Math.max(0, (now - last) / 1000)); last = now; if (screen !== 'ask' || g?.mode !== 'minute') return;
  g.left -= dt; g.seen += dt; const s = Math.ceil(g.left); if (s < g.tick) { g.tick = s; $('right').textContent = `${Math.max(0, s)}초`; if (s <= 10 && s > 0) play('tick'); } $('right').classList.toggle('hurry', s <= 10);
  if (g.left <= 0) return result();
  const level = Math.min(2, Math.floor(g.seen / 3)); if (level !== g.level) { g.level = level; g.wide(); }
}
requestAnimationFrame(clock);
addEventListener('keydown', (e) => {
  if (e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return; if (e.key === 'Escape') return screen === 'title' ? inside && leave() : title();
  if (/^(INPUT|BUTTON)$/.test(e.target.tagName) && (e.target.tagName === 'INPUT' || e.key === 'Enter' || e.key === ' ')) return;
  const f = act[e.code === 'KeyH' ? 'h' : e.key]; if (f) { e.preventDefault(); f(); }
});
for (const n of ['contextmenu', 'gesturestart']) addEventListener(n, (e) => e.preventDefault());
window.quiz = { get g() { return g; }, get screen() { return screen; }, QUIZ, PEOPLE, isRight };
title();
