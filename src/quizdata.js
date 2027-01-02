// The quiz's questions. Names, works and dates come from photos.js; here is only where each photo is enlarged.
import { PHOTOS } from './photos.js';
// photo: [across, down, part of the photo's width shown first, which way it widens: 1 down, -1 up, 0 evenly].
// Every spot was chosen by looking at the photo: a prop, a hair ornament, eyes, a costume detail, never the body.
// Left out: the two event posters, and two parts of the three-part photo that hangs as one (rukia_b stands for it),
// and castoria and jincheon2, of which only files 330 wide exist: enlarged, they are a blur.
const SPOTS = {
  p100: [0.937, 0.104, 0.2, 1],
  liberta: [0.619, 0.167, 0.2, 1],
  p102: [0.453, 0.115, 0.22, 1],
  p103: [0.565, 0.188, 0.2, 1],
  p104: [0.583, 0.188, 0.32, 1],
  p105: [0.25, 0.083, 0.28, 1],
  p106: [0.496, 0.299, 0.36, 0],
  p107: [0.812, 0.164, 0.35, 1],
  p108: [0.401, 0.192, 0.14, 1],
  p113: [0.674, 0.204, 0.22, 1],
  p114: [0.385, 0.61, 0.2, -1],
  p115: [0.749, 0.14, 0.22, 1],
  elysia: [0.648, 0.164, 0.16, 1],
  toki: [0.351, 0.578, 0.16, -1],
  p118: [0.846, 0.351, 0.24, 0],
  kiana: [0.684, 0.131, 0.16, 1],
  p120: [0.576, 0.075, 0.16, 1],
  p121: [0.506, 0.572, 0.2, -1],
  p122: [0.831, 0.705, 0.22, -1],
  p125: [0.532, 0.034, 0.24, 1],
  p127: [0.835, 0.229, 0.2, 0],
  p128: [0.438, 0.302, 0.2, -1],
  p129: [0.76, 0.326, 0.22, 0],
  p130: [0.413, 0.61, 0.2, -1],
  p131: [0.37, 0.099, 0.22, 1],
  arcana: [0.477, 0.237, 0.18, 0],
  p133: [0.37, 0.627, 0.2, -1],
  p134: [0.842, 0.637, 0.2, -1],
  p138: [0.811, 0.245, 0.22, 0],
  p137: [0.464, 0.112, 0.17, 1],
  p140: [0.097, 0.633, 0.24, -1],
  p142: [0.154, 0.643, 0.24, -1],
  p143: [0.429, 0.652, 0.2, -1],
  p144: [0.457, 0.237, 0.28, 0],
  p146: [0.879, 0.075, 0.24, 1],
  p147: [0.282, 0.123, 0.2, 1],
  p148: [0.6, 0.148, 0.18, 0],
  p149: [0.478, 0.607, 0.2, -1],
  avalon: [0.3, 0.06, 0.18, 1],
  citlali: [0.69, 0.11, 0.18, 1],
  p153: [0.64, 0.21, 0.22, 1],
  p156: [0.36, 0.46, 0.2, -1],
  mona: [0.72, 0.22, 0.18, 0],
  p158: [0.75, 0.23, 0.28, 0],
  haruna: [0.25, 0.1, 0.18, 1],
  p160: [0.12, 0.42, 0.3, 0],
  camellya: [0.54, 0.16, 0.18, 1],
  p161: [0.14, 0.46, 0.22, 0],
  p162: [0.55, 0.45, 0.26, 0],
  p163: [0.88, 0.12, 0.28, 1],
  p164: [0.08, 0.14, 0.3, 1],
  p165: [0.88, 0.38, 0.26, 0],
  goldcheese: [0.42, 0.27, 0.2, 0],
  p167: [0.7, 0.58, 0.16, 1],
  escoffier: [0.46, 0.17, 0.18, 1],
  p172: [0.87, 0.15, 0.28, 1],
  p173: [0.49, 0.55, 0.18, -1],
  p174: [0.48, 0.2, 0.26, 0],
  p175: [0.42, 0.35, 0.26, 0],
  p176: [0.5, 0.53, 0.22, -1],
  p178: [0.86, 0.22, 0.3, 0],
  p179: [0.68, 0.26, 0.24, 0],
  jincheon: [0.64, 0.09, 0.18, 1],
  p181: [0.55, 0.25, 0.2, 0],
  p182: [0.28, 0.27, 0.24, 0],
  p185: [0.57, 0.14, 0.22, 1],
  kaguya: [0.46, 0.29, 0.18, 0],
  p188: [0.34, 0.46, 0.18, 0],
  p189: [0.22, 0.15, 0.24, 1],
  p190: [0.31, 0.29, 0.18, 0],
  p191: [0.44, 0.125, 0.18, 1],
  p192: [0.53, 0.05, 0.26, 1],
  p193: [0.53, 0.25, 0.24, 0],
  lacrimosa: [0.6, 0.21, 0.16, 0],
  p195: [0.4, 0.25, 0.24, 0],
  p197: [0.6, 0.2, 0.24, 0],
  p198: [0.38, 0.18, 0.2, 0],
  p200: [0.38, 0.08, 0.22, 1],
  p202: [0.72, 0.1, 0.24, 1],
  p203: [0.47, 0.61, 0.18, -1],
  p204: [0.47, 0.12, 0.28, 1],
  virtuosa: [0.85, 0.29, 0.2, 0],
  homura: [0.77, 0.38, 0.2, 0],
  linnea: [0.8, 0.48, 0.16, -1],
  p208: [0.37, 0.36, 0.14, -1],
  rukia_wide: [0.585, 0.15, 0.18, 1],
  p211: [0.3, 0.41, 0.26, -1],
  p212: [0.15, 0.42, 0.22, -1],
  p213: [0.66, 0.12, 0.18, 1],
  p214: [0.65, 0.2, 0.18, 0],
  orihime: [0.715, 0.03, 0.16, 1],
  rukia_b: [0.5, 0.2, 0.4, 0],
  p219: [0.235, 0.22, 0.2, 0],
  sandrone: [0.5, 0.1, 0.18, 1],
  p220: [0.45, 0.07, 0.24, 1],
  p221: [0.27, 0.36, 0.24, 0],
  laplace: [0.53, 0.38, 0.16, 0],
  p223: [0.93, 0.2, 0.24, 0],
  p224: [0.27, 0.42, 0.14, 0],
  p226: [0.63, 0.51, 0.2, 0],
  p227: [0.29, 0.13, 0.24, 1],
  p228: [0.5, 0.47, 0.2, -1],
  p229: [0.42, 0.46, 0.2, -1],
  cinderella: [0.46, 0.26, 0.26, 0],
  p230: [0.28, 0.1, 0.24, 1],
  p237: [0.6, 0.22, 0.18, 0],
  p231: [0.55, 0.21, 0.2, 0],
  p232: [0.75, 0.1, 0.3, 1],
  p233: [0.48, 0.26, 0.24, 0],
  p234: [0.32, 0.27, 0.18, 0],
  p238: [0.48, 0.55, 0.18, -1],
  p239: [0.16, 0.14, 0.2, 1],
  p240: [0.45, 0.14, 0.24, 0],
  p241: [0.52, 0.085, 0.2, 1],
  p242: [0.72, 0.283, 0.2, -1],
};
const WIDE = [1, 1.7, 2.75];
// small originals start a little wider, so that the first view still has enough detail
const SOFT = { toki: 1.5, sandrone: 1.4, p241: 1.35, p242: 1.35, p173: 1.2, p237: 1.15 };
export const TRIPTYCH = { rukia_b: ['rukia_a', 'rukia_b', 'rukia_c'] };
export const plain = (s) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// the character without the costume: '슈엔 수영복' is 슈엔, '키아나(종언의 율자)' is 키아나
const SHORT = { liberta: '리베르타' }, COSTUME = / (사복|수영복|인기투표 ver|백하벌|메이드|바니|아이돌|윈터 스위츠|염야성연)$/;
const base = (k) => SHORT[k] || PHOTOS[k][0].replace(/\(.*\)/, '').replace(COSTUME, '').trim();
// other ways people write a name
const ALSO = { '아케미 호무라': ['호무라'], '골드치즈 쿠키': ['골드치즈'], '카구야 히메': ['카구야'], '알트리아 캐스터': ['캐스토리아', '아르토리아 캐스터'], '엘렌 조': ['엘렌'], '레이디 아발론': ['아발론'], 'C.I.E.L': ['시엘'], '아키타입:어스': ['아키타입'], '엘 페일': ['페일'], '소이퐁': ['소이폰'], 'AN-94': ['an94'] };
export const QUIZ = Object.entries(SPOTS).map(([k, [x, y, z, d]]) => {
  const [name, date, ratio, work, by] = PHOTOS[k], tall = 1 / ratio; // lengths in widths of the photo
  const views = (SOFT[k] ? [SOFT[k], (SOFT[k] + WIDE[2]) / 2, WIDE[2]] : WIDE).map((m) => { const s = Math.min(z * m, 1, tall), at = (c, max) => Math.max(0, Math.min(max - s, c - s / 2)); return { s, x: at(x, 1), y: at(y * tall + d * (s - z) * 0.4, tall) }; });
  // the quiz has its own cut of each photo: just the widest view, from the original. The views are parts of that cut
  const f = views[2], crops = views.map((c) => ({ s: c.s / f.s, x: (c.x - f.x) / f.s, y: (c.y - f.y) / f.s }));
  return { k, name, date, work, by, ratio: TRIPTYCH[k] ? 1.5 : ratio, who: base(k), spot: views[0], crops };
});
// Everything that counts as naming this character: each of their costumes, the plain name, a form in brackets
const NAMES = {};
for (const q of QUIZ) {
  const n = (NAMES[q.who] ||= new Set([plain(q.who), ...(ALSO[q.who] || []).map(plain)]));
  n.add(plain(q.name)); const form = q.name.match(/\((.*)\)/); if (form) for (const f of [form[1], ...form[1].split('·')]) n.add(plain(f));
}
export const isRight = (q, typed) => NAMES[q.who].has(plain(typed));
export const PEOPLE = [...new Map(QUIZ.map((q) => [q.who, q.work]))];
