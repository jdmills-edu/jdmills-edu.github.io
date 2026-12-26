// Pixel art. Loaf is JD's cat from the TV (his sprite and his palette, 20 px wide);
// everyone else here is drawn to match: one-pixel plum outline, flat fills, no gradients.
// A sprite is a list of rows; '.' is clear and every other character is a colour below.
export const PAL = {
  k: '#1d1a2f', W: '#ffffff', w: '#fff1e8', G: '#c2c3c7', g: '#83769c', m: '#5f574f',
  r: '#ff004d', R: '#a3002e', o: '#ffa300', O: '#d9730d', y: '#ffec27', Y: '#ffe0a3',
  n: '#ab5236', N: '#6b3a24', e: '#00e436', E: '#008751', b: '#29adff', B: '#1d2b53',
  p: '#ff77a8', P: '#ffc2d6', v: '#7e2553', V: '#b06ad8', c: '#9ff3ff', s: '#ffccaa',
};

const EARS = [
  '..k..............k..',
  '..kk............kk..',
  '..kpk..........kpk..',
  '..kppk........kppk..',
  '..kpppkkkkkkkkpppk..',
  '.kooooooooooooooook.',
  'kooooooooooooooooook',
];
const CHIN = ['koooooYYYYYYYYoooook', '.koooYYYYYYYYYYoook.'];
const FACES = {
  open: ['kooooWkooooooWkooook', 'kooookkooooookkooook', 'kooookkooppookkooook', 'koPPoooookkoooooPPok', 'koooooookookoooooook'],
  shut: ['kooooooooooooooooook', 'kooookkooooookkooook', 'kooooooooppooooooook', 'koPPoooookkoooooPPok', 'koooooookookoooooook'],
  happy: ['kooookkooooookkooook', 'koookookooookookoook', 'kooooooooppooooooook', 'koPPoooookkoooooPPok', 'koooooookrrkoooooook'],
  listen: ['kooookkooooookkooook', 'kooookWooooookWooook', 'kooooooooppooooooook', 'koPPoooookkoooooPPok', 'koooooooooooooooooook'.slice(0, 20)],
  sad: ['kooooooooooooooooook', 'kooookkooooookkooook', 'kooookWooppookWooook', 'koooobooookkoooboook'.slice(0, 20), 'koooooookookoooooook'],
};
const face = m => EARS.concat(FACES[m], CHIN);

const blank = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'));
function put(g, rows, x, y, swap) {
  rows.forEach((r, j) => [...r].forEach((c, i) => {
    if (c === '.' || !g[y + j] || g[y + j][x + i] === undefined) return;
    g[y + j][x + i] = swap && swap[c] ? swap[c] : c;
  }));
  return g;
}
const rows = g => g.map(r => r.join(''));

// ---- our side: Loaf the astronaut, in a glass helmet and a white suit with a jetpack ----------------
function ship(mood, flame) {
  const W = 32, g = blank(W, 44), cx = 15.5, cy = 13.5, R = 12.7;
  put(g, [                                                              // jetpack tanks, then the suit
    '.kkkk......................kkkk.',
    'krrrrk....................krrrrk',
    'krrWrk....................krrWrk'.slice(0, 32),
    'krrrrk....................krrrrk',
    'krrrrk....................krrrrk',
    'krrrrk....................krrrrk',
    'kRRRRk....................kRRRRk',
    'kmmmmk....................kmmmmk',
    '.kkkk......................kkkk.',
  ], 0, 26);
  put(g, [
    '...kkkkkkkkkkkkkkkkkk...',
    '..kwwwwwwwwwwwwwwwwwwk..',
    '.kwwwwwwwwwwwwwwwwwwwwk.',
    'kwwwkwwwkkkkkkkkwwwkwwwk',
    'kwwwkwwwkrrkyybkwwwkwwwk'.replace('yyb', 'bby'),
    'kooowwwwkkkkkkkkwwwwoook',
    'kooowwwwwwwwwwwwwwwwoook',
    '.kkkwwwwwwwwwwwwwwwwkkk.',
    '...kGGGGGGkkkkGGGGGGk...',
    '...koooooGk..kGoooook...',
    '....kkkkkk....kkkkkk....',
  ], 4, 25);
  for (let y = 0; y < 28; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= R) g[y][x] = 'B';
    if (d > R && d <= R + 1) g[y][x] = 'W';
    if (d > R + 1 && d <= R + 2) g[y][x] = 'k';
  }
  put(g, face(mood), 6, 7);
  put(g, ['ccc', 'cc.', 'c..'], 7, 4); put(g, ['c', 'c'], 24, 21);
  const f = [['yWWy', '.yy.', '.o..'], ['yWWy', 'oyyo', 'oooo', '.rr.', '..r.']][flame];
  put(g, f, 1, 35); put(g, f, 27, 35);
  return rows(g);
}

// ---- their side: cats from somewhere else, in saucers ---------------------------------------------
// o = fur, Y = muzzle, p = inner ear and nose
const ALIEN_HEAD = [
  'k............k',
  'kk..........kk',
  'kpk........kpk',
  'kppkkkkkkkkppk',
  'kooooooooooook',
  'kokkooooookkok',
  'kokkkooookkkok',
  'kookWkookWkook',
  'koooooppoooook',
  'koooYYkkYYoook',
  'koooYYYYYYoook',
  '.kooooooooook.',
].map(r => r.length === 13 ? r.slice(0, 7) + 'o' + r.slice(7) : r);
const TRI_HEAD = ALIEN_HEAD.map((r, i) => i === 4 ? 'kooookWkoooook' : i === 5 ? 'kokkookkookkok' : r);
const STRIPE_HEAD = ALIEN_HEAD.map((r, i) => i === 4 ? 'koopoppopooook' : i === 5 ? 'kokkoppookkkok'.replace('ookkkok', 'oookkok') : i === 9 ? 'kpooYYkkYYoopk' : i === 10 ? 'kpooYYYYYYoopk' : r);
const FURS = [
  { o: 'e', Y: 'c', p: 'E' },
  { o: 'V', Y: 'P', p: 'v' },
  { o: 'b', Y: 'c', p: 'B' },
  { o: 'p', Y: 'w', p: 'R' },
  { o: 'c', Y: 'W', p: 'b' },
];
function saucer(kind, lit) {
  const g = blank(28, 24), head = [ALIEN_HEAD, STRIPE_HEAD, TRI_HEAD][kind % 3];
  const cx = 13.5, cy = 11;
  for (let y = 0; y < 17; y++) for (let x = 0; x < 28; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= 9.4) g[y][x] = 'B'; else if (d <= 10.4) g[y][x] = 'c';
  }
  put(g, head, 7, 4, FURS[kind % FURS.length]);
  put(g, ['W', 'W'], 5, 7); put(g, ['WW'], 7, 4);
  put(g, [lit ? 'y' : 'r', 'G'], 13, 0); put(g, [lit ? 'y' : 'r', 'G'], 14, 0);
  const a = lit ? 'y' : 'm', z = lit ? 'm' : 'y';
  put(g, [
    '.....kkkkkkkkkkkkkkkkkk.....',
    '..kkkGGGGGGGGGGGGGGGGGGkkk..',
    `.kGGG${a}${a}GGG${z}${z}GGGG${z}${z}GGG${a}${a}GGGk.`.slice(0, 28),
    'kggggggggggggggggggggggggggk',
    '.kkkgggggggggggggggggggkkkk.'.slice(0, 28),
    '....kkkkkkkkkkkkkkkkkkkk....',
  ], 0, 16);
  return rows(g);
}

// ---- the boss: a very large cat, a crown, and a mothership ------------------------------------------
const CROWN = ['..k....k....k..', '.kyk..kyk..kyk.', '.kyykkyyykkyyk.', '.kyyyyyyyyyyyk.', '.kyrryybbyyrrk.', '.kyyyyyyyyyyyk.', '.kOOOOOOOOOOOk.', '..kkkkkkkkkkk..'];
function bigHead(hurt) {          // 34 x 27, built from the same parts as the small ones
  const g = blank(34, 27), fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && g[j][i] !== undefined) g[j][i] = c; };
  for (let i = 0; i < 9; i++) {   // ears
    fill(2, i, Math.min(9, 2 + i), 1, 'k'); if (i > 1) fill(3, i, Math.min(7, i), 1, 'o'); if (i > 3) fill(4, i, Math.min(5, i - 2), 1, 'p');
    const w = Math.min(9, 2 + i); fill(32 - w, i, w, 1, 'k'); if (i > 1) { const v = Math.min(7, i); fill(31 - v, i, v, 1, 'o'); } if (i > 3) { const u = Math.min(5, i - 2); fill(30 - u, i, u, 1, 'p'); }
  }
  fill(1, 8, 32, 18, 'k'); fill(0, 10, 34, 14, 'k'); fill(2, 9, 30, 16, 'o'); fill(1, 11, 32, 12, 'o');
  if (hurt) { for (const x of [7, 22]) put(g, ['k...k', '.k.k.', '..k..', '.k.k.', 'k...k'], x, 12); }
  else for (const [x, f] of [[6, 0], [21, 1]]) {
    const e = ['kk.....', 'kkkk...', 'kkkkkk.', 'kkkkkkk', '.kWWkkk', '..kkkk.'];
    put(g, f ? e.map(r => [...r].reverse().join('')) : e, x, 11);
  }
  fill(11, 19, 12, 6, 'Y'); fill(10, 20, 14, 4, 'Y'); fill(15, 18, 4, 2, 'p');
  put(g, hurt ? ['..kkkk..', '.k....k.'] : ['k..kk..k', '.kk..kk.', '.W....W.'], 13, 21);
  fill(3, 19, 4, 1, 'p'); fill(27, 19, 4, 1, 'p'); fill(3, 21, 4, 1, 'p'); fill(27, 21, 4, 1, 'p');
  return rows(g);
}
function boss(kind, lit, hurt) {
  const g = blank(60, 48), fur = FURS[kind % FURS.length];
  for (let y = 0; y < 40; y++) for (let x = 0; x < 60; x++) {
    const d = Math.hypot((x - 29.5) * .94, y - 24.5);
    if (d <= 22.6) g[y][x] = 'B'; else if (d <= 23.8) g[y][x] = 'c';
  }
  put(g, bigHead(hurt), 13, 12, fur);
  put(g, CROWN, 22, 14);
  put(g, ['.WW', 'WW.', 'W..'], 12, 10); put(g, ['W', 'W', 'W'], 9, 17);
  let lamp = 'k';
  for (let i = 0; i < 9; i++) lamp += 'GG' + (i % 2 === (lit ? 0 : 1) ? 'yy' : 'rr') + 'GG';
  put(g, [
    '...........kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk...........',
    '......kkkkkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkkkkk......',
    '..kkkkGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGkkkk..',
    '.' + (lamp + 'GGGG').slice(0, 57) + 'k.',
    'kggggggggggggggggggggggggggggggggggggggggggggggggggggggggggk',
    '.kkkgggggggggggggggggggggggggggggggggggggggggggggggggggkkkk.',
    '....kkkkkkkkggggggggggggggggggggggggggggggggggggkkkkkkkk....',
    '............kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk............',
  ], 0, 39);
  return rows(g);
}

const HEART = ['.kk.kk.', 'kppkrrk', 'kprrrrk', '.krrrk.', '..krk..', '...k...'];
const MINI = [ // Loaf's face, small enough for the lives counter
  'k.........k', 'kk.......kk', 'kpkkkkkkkpk', 'koooooooook', 'kokooooookk'.replace('kokooooookk', 'kookoookook'), 'kookopokook', 'kPoookoooPk', '.koooooook.', '..kkkkkkk..'];

// ---- the station on the title page ------------------------------------------------------------------
const HEADSET = ['......kkkkkkkk......', '....kkmmmmmmmmkk....', '...kmmkkkkkkkkmmk...', '..kmk..........kmk..', '..kmk..........kmk..'];
const CUP = ['kkkk', 'krrk', 'krWk', 'krrk', 'krrk', 'kkkk'];
function operator(mood, down) {   // Loaf in headphones, one paw on the key
  const g = blank(46, 30);
  put(g, face(mood), 3, 4);
  put(g, HEADSET, 3, 4); put(g, CUP, 1, 9); put(g, CUP, 21, 9);
  put(g, ['kwwwwwwwwwwwwwwwwwwwwk', 'kwwwwwwwrrwwwbbwwwwwwk', 'kwwwwwwwrrwwwbbwwwwwwk', 'kGwwwwwwwwwwwwwwwwwwGk', 'kGGwwwwwwwwwwwwwwwwGGk', '.kkkkkkkkkkkkkkkkkkkk.'], 2, 18);
  const y = down ? 21 : 19;
  put(g, ['..kkkkkkk.', '.kwwwwoook', '.kwwwwoook', '..kkkkkkk.'], 21, y);
  put(g, ['kkkkk', 'kkkkk', '..k..'], 30, down ? 23 : 22);
  put(g, down ? ['.........', 'yyyyyyyyyyy'] : ['yyyy.......', '....yyyyyyy'], 31, 25);
  put(g, ['kkkkkkkkkkkkkkkk', 'knnnnnnnnnnnnnnk', 'kNNNNNNNNNNNNNNk', 'kkkkkkkkkkkkkkkk'], 28, 26);
  return rows(g);
}

const src = {
  shipA: ship('open', 0), shipB: ship('open', 1), shipShutA: ship('shut', 0), shipShutB: ship('shut', 1),
  shipHappyA: ship('happy', 0), shipHappyB: ship('happy', 1), shipSadA: ship('sad', 0), shipSadB: ship('sad', 1),
  heart: HEART, mini: MINI, opUp: operator('open', false), opDown: operator('happy', true), opShut: operator('shut', false),
  loaf: face('open'), loafHappy: face('happy'), loafSad: face('sad'), loafShut: face('shut'),
};
for (let i = 0; i < 5; i++) {
  src['ufo' + i + 'A'] = saucer(i, false); src['ufo' + i + 'B'] = saucer(i, true);
  src['boss' + i + 'A'] = boss(i, false, false); src['boss' + i + 'B'] = boss(i, true, false); src['boss' + i + 'C'] = boss(i, true, true);
}
export const RAW = src;

export function bake(rows) {
  const w = Math.max(...rows.map(r => r.length)), h = rows.length;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = PAL[ch] || '#f0f'; x.fillRect(i, j, 1, 1); } }));
  return c;
}
export const ART = {};
export function load() { for (const k in src) ART[k] = bake(src[k]); return ART; }
