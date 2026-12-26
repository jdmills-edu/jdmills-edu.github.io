import * as M from './morse.js';
import { SECTORS, WORDS, NUMBERS, lettersTo } from './words.js';
import { ART, load, PAL } from './sprites.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
load();

// ---- what is remembered -----------------------------------------------------------------------------
const FRESH = { v: 1, know: null, at: 1, open: 1, paws: {}, wpm: 18, eff: 8, pitch: 600, rush: 1, show: false, openAll: false, music: true, best: 0, fast: 0, letters: {}, tipped: false };
const KEY = 'cats-whisker';
let save = { ...FRESH };
try { save = { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const stat = ch => save.letters[ch] || (save.letters[ch] = { h: 0, m: 0, c: {} });
const weak = ch => { const s = save.letters[ch]; return s ? (s.m + 1) / (s.h + s.m + 3) : .34; };
const isOpen = n => n <= save.open || save.openAll;
const effText = v => (v >= 10 ? Math.round(v) : Math.round(v * 2) / 2) + '';

// ---- the sky: everything is drawn small and scaled up by a whole number, so pixels stay square -------------
const cv = $('#sky'), g = cv.getContext('2d');
let W = 200, H = 400, K = 2, F = { x: 0, y: 0, w: 200, h: 300 }, STAGE = { x: 0, y: 0, w: 200, h: 100 }, neb = null, nebKey = '', stars = [];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function noise(w, h, cell, seed) {                 // smooth noise that wraps top to bottom, so the sky can scroll
  const gw = Math.ceil(w / cell) + 2, gh = Math.max(2, Math.round(h / cell)); let r = seed; const v = Array.from({ length: gw * gh }, () => (r = (r * 16807) % 2147483647) / 2147483647);
  return (x, y) => { const fx = x / cell, fy = y / h * gh, x0 = fx | 0, y0 = fy | 0, sx = fx - x0, sy = fy - y0, a = sx * sx * (3 - 2 * sx), b = sy * sy * (3 - 2 * sy), q = (i, j) => v[((j % gh) + gh) % gh * gw + i]; return lerp(lerp(q(x0, y0), q(x0 + 1, y0), a), lerp(q(x0, y0 + 1), q(x0 + 1, y0 + 1), a), b); };
}
function paintSky(n) {
  const key = [n, W, H].join(); if (key === nebKey) return; nebKey = key;
  const s = SECTORS[n - 1], cols = s.sky.map(rgb), base = rgb('#16143a');
  neb = document.createElement('canvas'); neb.width = W; neb.height = H;
  const x = neb.getContext('2d'), im = x.createImageData(W, H), a = noise(W, H, 64, n * 7919 + 11), b = noise(W, H, 26, n * 104729 + 5);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const v = clamp((a(i, j) * .68 + b(i, j) * .32 - .3) * 3.1, 0, 2.35), lv = v + dith(i, j) - .5;
    const c = lv < .55 ? base : lv < 1.35 ? cols[0] : lv < 2.3 ? cols[1] : cols[2], dim = c === cols[2] ? .62 : 1, o = (j * W + i) * 4;
    im.data[o] = c[0] * dim; im.data[o + 1] = c[1] * dim; im.data[o + 2] = c[2] * dim; im.data[o + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  stars = Array.from({ length: W * H / 700 | 0 }, () => ({ x: rnd(0, W) | 0, y: rnd(0, H), z: pick([.25, .25, .5, 1]), c: pick(['#fff', '#fff1e8', '#c2c3c7', '#9ff3ff', '#ffec27']), p: rnd(0, 9) }));
}
const globes = {};
function globe(r, cols, key, holes) {              // a dithered planet, lit from the top left
  if (globes[key]) return globes[key];
  const c = document.createElement('canvas'); c.width = c.height = r * 2 + 3; const x = c.getContext('2d'), m = r + 1;
  let q = 91; const pit = holes ? Array.from({ length: holes }, () => { q = (q * 16807) % 2147483647; const a = q / 2147483647 * 6.28; q = (q * 16807) % 2147483647; const d = Math.sqrt(q / 2147483647) * r * .9; q = (q * 16807) % 2147483647; return [m + Math.cos(a) * d, m + Math.sin(a) * d, r * (.05 + q / 2147483647 * .1)]; }) : [];
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
    const d = Math.hypot(i - m, j - m); if (d > r + 1) continue;
    if (d > r) { x.fillStyle = PAL.k; x.fillRect(i, j, 1, 1); continue; }
    let l = Math.hypot(i - m + r * .4, j - m + r * .45) / r; for (const [px, py, pr] of pit) { const e = Math.hypot(i - px, (j - py) * 1.3); if (e < pr) l += j < py ? .6 : -.1; }
    const v = l * 1.5 + dith(i, j) * .7 - .35; x.fillStyle = cols[v < .8 ? 0 : v < 1.6 ? 1 : 2]; x.fillRect(i, j, 1, 1);
  }
  return globes[key] = c;
}
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 4), iw = window.innerWidth, ih = window.innerHeight;
  const f = $('#field').getBoundingClientRect(), st = $('#stage').getBoundingClientRect(), title = document.body.classList.contains('title');
  const want = title ? clamp(iw / 190, 1.5, 3) : clamp(Math.min(f.width / 182, f.height / 206), 1.25, 4);
  const S = Math.max(1, Math.round(want * dpr)); K = S / dpr;
  W = Math.ceil(iw / K); H = Math.ceil(ih / K);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.width = W * K + 'px'; cv.style.height = H * K + 'px';
  const toArt = r => ({ x: r.left / K, y: r.top / K, w: r.width / K, h: r.height / K });
  F = toArt(f); STAGE = toArt(st);
}
const spr = (name, x, y, flip) => { const s = ART[name]; x = Math.round(x); y = Math.round(y); if (flip) { g.save(); g.translate(x + s.width, y); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore(); } else g.drawImage(s, x, y); };
function arcs(cx, cy, t, col, up, n = 3) {          // radio waves, chunky like the Flipper banner's
  g.fillStyle = col;
  for (let i = 0; i < n; i++) { const r = 5 + ((t * 13 + i * 8) % (n * 8)), a0 = up ? -2.5 : .64, a1 = up ? -.64 : 2.5; for (let a = a0; a <= a1; a += 1 / r) if (r < n * 8 + 1) g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); }
}

// ---- the run ----------------------------------------------------------------------------------------
let run = null, cur = null, mode = 'title', T = 0, bolts = [], bits = [], gone = [], tasks = [], shake = 0, ship = { x: 100, mood: '', until: 0 }, sector = 1;
const after = (s, f) => tasks.push({ s, f });
const RUSH = [{ n: 'Calm', r: 3.7 }, { n: 'Steady', r: 2.6 }, { n: 'Red alert', r: 1.6 }];
const sound = () => { const eff = run ? run.eff : save.eff; return { wpm: Math.max(save.wpm, eff), eff, pitch: save.pitch }; };

const canSpell = (w, L) => [...w].every(c => L.includes(c));
function deal(L, fresh, lo, hi, n, used) {           // words you can already spell, leaning on new and shaky letters
  let pool = WORDS.filter(w => w.length >= lo && w.length <= hi && !used.has(w) && canSpell(w, L));
  if (fresh) { const nw = pool.filter(w => [...w].some(c => fresh.includes(c))); if (nw.length >= n) pool = nw; }
  if (pool.length < n) pool = pool.concat(WORDS.filter(w => w.length >= Math.max(2, lo - 1) && w.length <= hi && !pool.includes(w) && canSpell(w, L)));
  const out = [];
  while (out.length < n && pool.length) {
    const ws = pool.map(w => ([...w].reduce((a, c) => a + weak(c) ** 2, 0) / w.length + .02)); let r = Math.random() * ws.reduce((a, b) => a + b, 0), i = 0;
    while (i < ws.length - 1 && (r -= ws[i]) > 0) i++;
    out.push(pool[i]); used.add(pool[i]); pool.splice(i, 1);
  }
  return out;
}
function waves(n) {
  const s = SECTORS[n - 1], L = lettersTo(n), used = new Set(), fresh = s.add, shuf = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
  const old = [...L].filter(c => !fresh.includes(c)).sort((a, b) => weak(b) - weak(a)).slice(0, 3);
  let single = shuf([...fresh, ...fresh]); if (single.length > 10) single = shuf([...fresh]); single = single.concat(shuf(old)).slice(0, n === 12 ? 10 : 9);
  for (let i = 1; i < single.length; i++) if (single[i] === single[i - 1]) { const j = single.findIndex((c, k) => c !== single[i] && single[k - 1] !== single[i] && single[k + 1] !== single[i]); if (j >= 0) [single[i], single[j]] = [single[j], single[i]]; }
  const num = n === 12, nums = (lo, hi, k) => shuf(NUMBERS.filter(w => w.length >= lo && w.length <= hi)).slice(0, k);
  return [
    { t: num ? 'Digits' : 'Letters', q: single },
    { t: num ? 'Short numbers' : 'Short words', q: num ? nums(2, 2, 5) : deal(L, fresh, 2, 3, 5, used) },
    { t: num ? 'Hundreds' : 'Words', q: num ? nums(3, 3, 5) : deal(L, fresh, 3, 5, 6, used) },
    { t: num ? 'Years' : 'Longer words', q: num ? nums(4, 4, 4) : deal(L, fresh, n < 2 ? 3 : 4, 9, 5, used) },
    { t: 'The Emperor', boss: true, q: [pick(s.say)] },
  ];
}
const target = (text, boss) => ({ words: text.split(' '), wi: 0, text: text.split(' ')[0], boss, kind: boss ? (run.n - 1) % 5 : Math.random() * 5 | 0, typed: '', el: 0, tries: 0, wrong: 0, T: 1, state: 'form', x: 0, y: 0 });

function start(kind, n) {
  M.music(false); M.wake(); awake();
  run = { kind, n, lives: 9, got: 0, lost: 0, eff: Math.max(4, save.eff - (kind === 'sector' && !save.paws[n] ? .5 : 0)), eff0: save.eff, wi: -1, waves: kind === 'sector' ? waves(n) : [], q: [], slips: {}, done: 0, total: 0, used: new Set() };
  run.total = run.waves.reduce((a, w) => a + w.q.reduce((b, t) => b + t.split(' ').length, 0), 0);
  run.L = kind === 'sector' ? lettersTo(n) : lettersTo(save.openAll ? 11 : Math.min(11, save.open)); if (kind !== 'sector' && save.openAll) run.L = lettersTo(11);
  cur = null; bolts = []; bits = []; gone = []; tasks = []; shake = 0; ship.mood = ''; ship.x = 0;
  show('play'); keysFor(run.L, kind === 'sector' ? SECTORS[n - 1].add : ''); hud(); lcd();
  ship.x = F.x + F.w / 2;
  nextWave();
}
let lock = null; const awake = () => { try { navigator.wakeLock && !lock && navigator.wakeLock.request('screen').then(l => { lock = l; l.addEventListener('release', () => { lock = null; }); }).catch(() => {}); } catch {} };
function nextWave() {
  run.wi++; let w;
  if (run.kind === 'sector') { w = run.waves[run.wi]; if (!w) return finish(true); }
  else {
    const i = run.wi, prac = run.kind === 'practice';
    if (prac && i % 2 === 0) w = { t: 'Letters', q: [...run.L].map(c => [weak(c) * rnd(.6, 1), c]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(v => v[1]) };
    else w = { t: prac ? 'Words' : 'Wave ' + (i + 1), q: deal(run.L, '', i < 1 ? 2 : prac ? 2 : 3, prac ? 6 : 4 + Math.min(5, i), 6, run.used) };
    if (!w.q.length) { run.used.clear(); w.q = deal(run.L, '', 2, 9, 6, run.used); }
  }
  run.q = w.q.map(t => target(t, w.boss)); form();
  for (const t of run.q) { t.oy = -60 - rnd(0, 30); }
  pop(w.t, w.boss ? 'copy the whole message' : '', true); ship.mood = '';
  after(w.boss ? 1.9 : 1.5, next);
}
function form() {                                     // where each saucer waits: rows across the top, like the old arcade
  const q = run.q, n = q.length; if (!n) return;
  const cols = Math.max(1, Math.min(Math.floor((F.w - 8) / 32), n > 3 ? Math.ceil(n / (n > 8 ? 3 : 2)) : n)), top = F.y + 30;
  q.forEach((t, i) => { const r = i / cols | 0, inRow = Math.min(cols, n - r * cols), step = Math.min(38, (F.w - 34) / Math.max(1, cols - 1)); t.sx = F.x + F.w / 2 + ((i % cols) - (inRow - 1) / 2) * step - (t.boss ? 30 : 14); t.sy = top + r * 25; });
}
function next() {
  if (!run) return;
  if (!run.q.length) return nextWave();
  cur = run.q.pop(); cur.state = 'live'; cur.fx = cur.x; cur.fy = cur.boss ? F.y + 24 : cur.y; cur.dx = cur.boss ? 0 : rnd(-1, 1) * F.w * .2; form();
  cur.k = 0; transmit(true);
}
function transmit(first) {
  const h = M.send(cur.text, sound()); cur.sig = h; cur.tries++;
  if (first) { const gap = Math.max(1, Math.min(2.6, h.gapW)), r = RUSH[save.rush].r * (run.kind === 'endless' ? Math.max(.62, 1 - run.got * .008) : 1); cur.gap = gap; cur.el = 0; cur.T = (h.dur + gap) * r + 1.4 + .5 * cur.text.length + (cur.boss ? 1 : 0); }
  lcd();
}
const sending = () => cur && cur.sig && M.time() < cur.sig.end + .02;

function type(ch) {
  if (mode !== 'play' || !cur || cur.state !== 'live' || !M.running()) return;
  if (T < (cur.jam || 0)) return;
  const want = cur.text[cur.typed.length], key = $(`.key[data-k="${ch}"]`);
  if (ch !== want) {
    const s = stat(want); s.m++; s.c[ch] = (s.c[ch] || 0) + 1; slip(want, ch);
    cur.wrong++; cur.jam = T + .28; cur.el += run.kind === 'practice' ? 0 : cur.T * .06; blip(key, 'no'); flash('bad'); M.fx('wrong', sending()); return;
  }
  stat(ch).h++; cur.typed += ch; blip(key, 'ok'); save.tipped = true;
  bolts.push({ x: ship.x, y: shipY() + 2, t: cur, last: cur.typed === cur.text });
  M.fx('shot', sending());
  if (cur.typed === cur.text) copied(); lcd();
}
function copied() {
  M.hush(); const quick = cur.tries < 2, t = cur; run.got++; run.done++;
  run.eff = clamp(run.eff + (run.kind === 'endless' ? .28 : t.text.length < 2 ? .06 : quick && !t.wrong ? .24 : t.tries < 3 ? .1 : 0), 4, 45);
  t.state = 'hit'; ship.mood = 'Happy'; ship.until = T + .9; hud();
  if (t.wi < t.words.length - 1) {
    after(.34, () => { burst(t.x + 30, t.y + 26, 14); shake = 3; M.fx('boom'); pop(t.text); });
    after(1.25, () => { t.wi++; t.text = t.words[t.wi]; t.typed = ''; t.tries = 0; t.wrong = 0; t.state = 'live'; t.fx = t.x; t.fy = F.y + 24; transmit(true); });
    return;
  }
  after(.26, () => {
    const w = t.boss ? 30 : 14, h = t.boss ? 24 : 12; burst(t.x + w, t.y + h, t.boss ? 90 : 26); shake = t.boss ? 9 : 4; M.fx('boom');
    gone.push({ n: (t.boss ? 'boss' : 'ufo') + t.kind + (t.boss ? 'C' : 'A'), x: t.x, y: t.y, vx: rnd(-26, 26), vy: -34, t: 0 }); cur = null; lcd();
    pop(t.boss ? t.words.join(' ') : t.text, t.boss ? 'Message copied' : '', t.boss); if (t.boss) M.fx('happy');
  });
  after(t.boss ? 2.6 : 1.05, next);
}
function landed() {
  const t = cur, miss = t.text[t.typed.length]; t.state = 'down'; M.hush();
  const s = stat(miss); s.m++; slip(miss, ''); run.lost++; run.done++; run.lives--; run.eff = clamp(run.eff - (t.text.length < 2 ? .15 : .55), 4, 45);
  shake = 10; ship.mood = 'Sad'; ship.until = T + 3; burst(t.x + (t.boss ? 30 : 14), t.y + (t.boss ? 40 : 20), 34, ['#ff004d', '#ffa300', '#ffec27', '#fff']); M.fx('crash');
  const l = $('#lives'); l.classList.remove('ouch'); void l.offsetWidth; l.classList.add('ouch'); hud();
  // the useful part of a miss: hear it once more with the letters lit up
  after(.95, () => { t.state = 'review'; t.sig = M.send(t.text, sound()); lcd(); after(t.sig.dur + .75, () => {
    if (run.lives <= 0) return finish(false);
    if (t.wi < t.words.length - 1) { t.wi++; t.text = t.words[t.wi]; t.typed = ''; t.tries = 0; t.wrong = 0; t.state = 'live'; t.fx = t.x; t.fy = F.y + 24; transmit(true); return; }
    gone.push({ n: (t.boss ? 'boss' : 'ufo') + t.kind + 'A', x: t.x, y: t.y, vx: 40, vy: -70, t: 0, fly: true }); cur = null; lcd(); after(.35, next);
  }); });
}
const slip = (want, got) => { const s = run.slips[want] || (run.slips[want] = { n: 0, c: {} }); s.n++; if (got) s.c[got] = (s.c[got] || 0) + 1; };
function finish(won) {
  const r = run; cur = null; tasks = []; M.hush(); mode = 'over'; lcd();
  if (r.kind !== 'practice') { save.eff = clamp(Math.round(r.eff * 10) / 10, 4, 45); save.fast = Math.max(save.fast, save.eff); if (save.eff > save.wpm) save.wpm = Math.min(40, Math.ceil(save.eff)); }
  const endless = r.kind === 'endless', paws = won ? r.lost < 2 ? 3 : r.lost < 5 ? 2 : 1 : 0, best = endless && r.got > save.best;
  if (endless) save.best = Math.max(save.best, r.got);
  if (won) { save.paws[r.n] = Math.max(save.paws[r.n] || 0, paws); if (r.n < 12) save.open = Math.max(save.open, r.n + 1); }
  keep();
  $('#overT').textContent = endless ? best ? 'A new best' : 'All nine lives gone' : won ? SECTORS[r.n - 1].name + ' is safe' : 'The saucers got through';
  $('#paws').hidden = endless || !won; $('#paws').innerHTML = [1, 2, 3].map(i => `<svg viewBox="0 0 40 38" class="${i <= paws ? 'got' : ''}"><path d="M20 18c6 0 11 6 11 11 0 4-3 6-6 6-2 0-3-1-5-1s-3 1-5 1c-3 0-6-2-6-6 0-5 5-11 11-11z"/><ellipse cx="8" cy="17" rx="4" ry="5.4"/><ellipse cx="32" cy="17" rx="4" ry="5.4"/><ellipse cx="15" cy="8" rx="4" ry="5.8"/><ellipse cx="25" cy="8" rx="4" ry="5.8"/></svg>`).join('');
  $('#overN').textContent = r.got; $('#overU').textContent = endless ? 'copied' : 'of ' + (r.got + r.lost) + ' copied';
  const a = effText(r.eff0), b = effText(save.eff);
  $('#overP').textContent = a === b ? `Copy speed ${b} words a minute` : +b > +a ? `Copy speed up from ${a} to ${b} words a minute` : `Copy speed eased from ${a} to ${b} words a minute`;
  const bad = Object.entries(r.slips).sort((p, q) => q[1].n - p[1].n).slice(0, 4), box = $('#overL'); box.innerHTML = '';
  if (bad.length) {
    box.insertAdjacentHTML('beforeend', '<h3>Worth another listen</h3><div class="row"></div>');
    for (const [ch, s] of bad) { const c = Object.entries(s.c).sort((p, q) => q[1] - p[1])[0], e = document.createElement('button'); e.className = 'hear'; e.innerHTML = `<b>${ch}</b><span>${M.say(ch)}${c ? `<br>you typed ${c[0]}` : ''}</span>`; e.onclick = () => M.wake().then(() => M.send(ch, sound())); box.lastElementChild.append(e); }
  }
  $('#onward').textContent = won && r.n < 12 ? 'Next sector' : won ? 'Go endless' : 'Try again'; $('#retry').hidden = !won || endless;
  $('#onward').onclick = () => won && r.n < 12 ? (setSector(r.n + 1), brief()) : won ? start('endless', r.n) : start(r.kind, r.n);
  $('#retry').onclick = () => start(r.kind, r.n);
  after(won ? .5 : .2, () => { sheet('over'); M.fx(won || best ? 'happy' : 'sad'); });
}

// ---- drawing and moving --------------------------------------------------------------------------------
const shipY = () => F.y + F.h - 47;
function burst(x, y, n, cols = ['#ffec27', '#ffa300', '#ff77a8', '#9ff3ff', '#fff']) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(18, 95); bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: rnd(.35, .9), c: pick(cols), s: pick([1, 2, 2, 3]) }); } }
function update(dt) {
  T += dt;
  for (const k of tasks.slice()) if ((k.s -= dt) <= 0) { tasks.splice(tasks.indexOf(k), 1); k.f(); if (!run) return; }
  if (!run) return;
  const sway = Math.round(Math.sin(Math.floor(T * 2.2) / 2.2 * .9) * 5);          // they step, they don't glide
  for (const t of run.q) { t.oy = lerp(t.oy || 0, 0, 1 - Math.exp(-dt * 4)); t.x = t.sx + sway; t.y = t.sy + t.oy; }
  if (cur && cur.state === 'live') {
    const hover = run.kind === 'practice', foot = shipY() - (cur.boss ? 38 : 14), p = hover ? Math.min(.36, cur.el / 6) : cur.el / cur.T;
    cur.el += dt; cur.k = Math.min(1, (cur.k || 0) + dt * 1.6);
    const mid = F.x + F.w / 2 - (cur.boss ? 30 : 14), lim = Math.max(0, F.w / 2 - (cur.boss ? 30 : 18));
    cur.x = lerp(cur.fx, mid + clamp(cur.dx + Math.sin(T * 1.1) * F.w * (cur.boss ? .1 : .16), -lim, lim), cur.k); cur.y = lerp(cur.fy, foot, clamp(p, 0, 1)); cur.p = p;
    if (M.running() && cur.sig && M.time() > cur.sig.end + cur.gap) transmit();
    if (p >= 1 && !hover) landed();
  }
  const aim = cur && cur.state !== 'review' ? cur.x + (cur.boss ? 30 : 14) : F.x + F.w / 2; ship.x = lerp(ship.x, clamp(aim, F.x + 18, F.x + F.w - 18), 1 - Math.exp(-dt * 6));
  for (const b of bolts) { const tx = b.t.x + (b.t.boss ? 30 : 14), ty = b.t.y + (b.t.boss ? 34 : 14); b.y -= dt * 430; b.x = lerp(b.x, tx, Math.min(1, dt * 14)); if (b.y <= ty) { b.dead = true; if (!b.last) burst(tx, ty, 5, ['#9ff3ff', '#fff']); } }
  bolts = bolts.filter(b => !b.dead);
  for (const b of bits) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 60 * dt; } bits = bits.filter(b => b.t > 0);
  for (const o of gone) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; if (!o.fly) o.vy += 150 * dt; } gone = gone.filter(o => o.t < 2.4);
  shake = Math.max(0, shake - dt * 22); if (ship.mood && T > ship.until) ship.mood = '';
}
let dangerWas = -1, hot = -2;
function draw(t) {
  const flying = mode !== 'title' && run, sp = flying && mode === 'play' ? 1 : .35;
  paintSky(sector); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  const off = Math.floor(sky.y) % H; g.drawImage(neb, 0, off); g.drawImage(neb, 0, off - H);
  for (const s of stars) { const y = Math.floor((s.y + sky.y * (1 + s.z * 4)) % H); if (s.z < .5 && Math.sin(t * 2 + s.p) > .86) continue; g.fillStyle = s.c; g.globalAlpha = .35 + s.z * .6; g.fillRect(s.x, y, 1, s.z === 1 && flying ? 2 : 1); } g.globalAlpha = 1;
  sky.y += (calm ? 1.5 : 6) * sp * sky.dt;
  const s = SECTORS[sector - 1];
  if (!flying) return drawTitle(t, s);
  const pr = 21, pl = globe(pr, s.sun, 'p' + sector); g.drawImage(pl, Math.round(F.x + F.w - 32), Math.round(F.y + F.h * .3));
  if (shake > .3 && !calm) g.translate(Math.round(rnd(-shake, shake) * .5), Math.round(rnd(-shake, shake) * .5));
  const lit = Math.floor(t * 4) % 2 ? 'A' : 'B';
  for (const o of gone) spr(o.n, o.x, o.y);
  for (const q of run.q) spr((q.boss ? 'boss' : 'ufo') + q.kind + (q.boss ? 'A' : lit), q.x, q.y);
  if (cur) {
    const b = cur.boss, hurt = b && cur.state === 'hit';
    if (sending() && cur.state === 'live') arcs(cur.x + (b ? 30 : 14), cur.y + (b ? 47 : 23), t, PAL.y, false, b ? 4 : 3);
    spr((b ? 'boss' : 'ufo') + cur.kind + (hurt ? 'C' : lit), cur.x, cur.y);
    if (cur.state === 'live' && !b) { const x = Math.round(cur.x) - 3, y = Math.round(cur.y) - 3, w = 33, h = 29, c = cur.p > .66 && Math.floor(t * 6) % 2 ? '#ff004d' : '#fff'; g.fillStyle = c; for (const [i, j, p, q] of [[0, 0, 1, 1], [w, 0, -1, 1], [0, h, 1, -1], [w, h, -1, -1]]) { g.fillRect(x + i + (p < 0 ? -4 : 0), y + j + (q < 0 ? -1 : 0), 5, 1); g.fillRect(x + i, y + j + (q < 0 ? -5 : 0), 1, 5); } }
  }
  for (const b of bolts) { g.fillStyle = '#fff'; g.fillRect(Math.round(b.x), Math.round(b.y), 2, 9); g.fillStyle = '#29adff'; g.fillRect(Math.round(b.x) - 1, Math.round(b.y) + 2, 1, 7); g.fillRect(Math.round(b.x) + 2, Math.round(b.y) + 2, 1, 7); }
  spr('ship' + ship.mood + (Math.floor(t * 9) % 2 ? 'A' : 'B'), ship.x - 16, shipY() + Math.round(Math.sin(t * 2.4)));
  for (const b of bits) { g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
  const d = cur && cur.state === 'live' && run.kind !== 'practice' ? clamp((cur.p - .55) / .45, 0, 1) * (.72 + .28 * Math.sin(t * (6 + cur.p * 8))) : 0; if (Math.abs(d - dangerWas) > .02) $('#danger').style.opacity = dangerWas = d;
  if (cur && cur.sig && (cur.state === 'review' || save.show)) { const now = M.time(); let i = -1; cur.sig.marks.forEach((m, k) => { if (now >= m.start + cur.sig.at) i = k; }); if (now > cur.sig.end + .25) i = -1; const key = cur.state + i + (save.show ? cur.sig.keys.filter(k => now >= k[0] + cur.sig.at).length : ''); if (key !== hot) { hot = key; lcd(i); } }
  const live = !!sending(); if (live !== meterOn) { meterOn = live; $('#meter').classList.toggle('live', live); lcdTop(); }
}
let meterOn = false;
const sky = { y: 0, dt: .016 };
function drawTitle(t, s) {
  const now = M.titleNow(), ground = Math.round(STAGE.y + STAGE.h - 12), cx = Math.round(STAGE.x + STAGE.w / 2), r = 150;
  const pl = globe(26, s.sun, 't' + sector); g.drawImage(pl, Math.round(W - 44), Math.round(Math.max(4, STAGE.y - 22)));
  for (let i = 0; i < 3; i++) { const x = ((t * (7 + i * 3) + i * 97) % (W + 60)) - 40, y = STAGE.y + STAGE.h * (.1 + .2 * i) - 14 + Math.sin(t * 1.3 + i * 2) * 4; if (STAGE.h > 62 + i * 22) spr('ufo' + ((sector + i) % 5) + (Math.floor(t * 3 + i) % 2 ? 'A' : 'B'), x, y); }
  g.drawImage(globe(r, ['#c2c3c7', '#83769c', '#54487a'], 'moon', 34), cx - r - 1, ground - 1);
  const mx = cx + 30, top = ground - 45, down = now && now.down;      // the mast
  g.fillStyle = PAL.k; g.fillRect(mx - 1, top + 3, 4, 48); g.fillStyle = PAL.G; g.fillRect(mx, top + 4, 2, 46); g.fillStyle = PAL.k; g.fillRect(mx - 9, top + 8, 20, 3); g.fillStyle = PAL.w; g.fillRect(mx - 8, top + 9, 18, 1);
  g.fillStyle = PAL.k; g.fillRect(mx - 2, top - 2, 6, 6); g.fillStyle = down ? PAL.y : PAL.r; g.fillRect(mx - 1, top - 1, 4, 4);
  if (down) { arcs(mx + 1, top + 1, 0.2, PAL.y, true, 2); }
  g.fillStyle = PAL.k; g.fillRect(cx - 5, ground - 5, 44, 1);
  spr(down ? 'opDown' : Math.sin(t * .9) > .985 ? 'opShut' : 'opUp', cx - 34, ground - 22);
  const i = now ? now.i : -1; if (i !== logoWas || down !== logoKey) { logoWas = i; logoKey = down; logo.forEach((e, k) => { e.classList.toggle('lit', k === i); e.classList.toggle('key', k === i && !!down); }); }
}
const logo = $$('#logo i'); let logoWas = -1, logoKey = false;
let last = 0, deaf = 0;
function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; sky.dt = dt;
  if (mode === 'over' || mode === 'play' && M.running()) { update(dt); deaf = 0; } else if (mode === 'play' && (deaf += dt) > .9) { deaf = 0; pause('Sound was interrupted'); }
  draw(ms / 1000); requestAnimationFrame(frame);
}

// ---- the receiver, the keys and the rest of the interface ---------------------------------------------------
function lcdTop() {
  const w = run && run.kind === 'sector' && run.waves[run.wi], st = cur && cur.state;
  $('#lcdL').textContent = !run ? '' : st === 'review' ? 'MISSED. LISTEN' : st === 'hit' ? 'COPIED' : cur && cur.boss && cur.wi ? cur.words.slice(0, cur.wi).join(' ') : sending() ? 'RECEIVING' : cur ? 'YOUR COPY?' : w ? w.t.toUpperCase() : 'STAND BY';
  $('#lcdR').textContent = run ? (cur && cur.text.length < 2 && !cur.boss ? Math.round(sound().wpm) : effText(run.eff)) + ' WPM' : '';
}
function lcd(i = -1) {
  lcdTop(); const c = $('#copy'); $('#screen').classList.toggle('inv', !!cur && cur.state === 'review');
  if (!cur) { c.textContent = ''; return; }
  const rev = cur.state === 'review'; let h = rev ? [...cur.text].map((ch, k) => `<b class="${k === i ? 'hot' : k > i ? 'dim' : ''}">${ch}</b>`).join('') : [...cur.typed].map(ch => `<b>${ch}</b>`).join('');
  if (cur.state === 'live') h += '<span class="cur"></span>' + (save.tipped || cur.typed ? '' : '<span class="tip">Type the letter you hear</span>');
  if (save.show && cur.sig) { const now = M.time() - cur.sig.at; let k = 0, out = []; for (const m of cur.sig.marks) { let s = ''; for (const e of M.CODE[m.ch]) { if (now >= cur.sig.keys[k][0]) s += e === '-' ? '−' : '·'; k++; } if (s) out.push(s); } h += `<span class="code">${out.slice(-3).join(' ')}</span>`; }
  c.innerHTML = h;
}
const flash = c => { const e = $('#screen'); e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
const blip = (k, c) => { if (!k) return; k.classList.add(c); setTimeout(() => k.classList.remove(c), 170); };
function hud() { $('#livesN').textContent = run.kind === 'practice' ? '∞' : run.lives; $('#lives').setAttribute('aria-label', run.lives + ' lives'); const p = run.total ? run.done / run.total : 0; $('#fill').style.clipPath = `inset(0 ${100 - p * 100}% 0 0 round 14px)`; $('#bar').style.visibility = run.total ? '' : 'hidden'; }
function pop(t, small, long) { const e = $('#pop'); e.textContent = t; if (small) { const s = document.createElement('small'); s.textContent = small; e.append(s); } e.style.top = clamp(run && cur && !long ? (cur.y - F.y) * K - 10 : F.h * K * .4, 58, F.h * K * .62) + 'px'; e.className = ''; void e.offsetWidth; e.className = 'show' + (long ? ' long' : ''); }
function keysFor(L, fresh) {
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']; if (/\d/.test(L)) rows.unshift('1234567890');
  $('#keys').innerHTML = rows.map(r => `<div class="kr">${[...r].map(c => `<button class="key${L.includes(c) ? '' : ' off'}${fresh.includes(c) ? ' new' : ''}" data-k="${c}" ${L.includes(c) ? '' : 'disabled'}>${c}</button>`).join('')}</div>`).join(''); resize();
}
$('#keys').addEventListener('pointerdown', e => { const k = e.target.closest('.key'); if (!k) return; e.preventDefault(); k.classList.add('down'); M.wake(); type(k.dataset.k); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) document.addEventListener(ev, () => $$('.key.down').forEach(k => k.classList.remove('down')), true);
$('#again').addEventListener('pointerdown', e => { e.preventDefault(); M.wake(); if (mode === 'play' && cur && cur.state === 'live') transmit(); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape') { if (mode === 'play') pause(); else if (!$('#pauseS').hidden) resume(); return; }
  if (mode !== 'play') return; const k = e.key.toUpperCase();
  if (k === ' ') { e.preventDefault(); if (!e.repeat && cur && cur.state === 'live') transmit(); } else if (/^[A-Z0-9]$/.test(k) && !e.repeat && run.L.includes(k)) type(k);
});

const SHEETS = ['ask', 'learn', 'over', 'roomS', 'set', 'pauseS', 'help'];
function show(m) { mode = m; for (const s of SHEETS) $('#' + s).hidden = true; document.body.classList.toggle('title', m === 'title'); document.body.classList.toggle('on', m !== 'title'); $('#danger').style.opacity = dangerWas = 0; resize(); }
const sheet = id => { for (const s of SHEETS) $('#' + s).hidden = s !== id; $(`#${id} .card`).scrollTop = 0; };
function home() { run = null; cur = null; tasks = []; M.hush(); quizOff(); show('title'); setSector(sector); if (save.music && M.ctx()) M.wake().then(() => M.music(true)); }
function pause(t = 'Paused') { if (mode !== 'play') return; mode = 'pause'; M.hush(); $('#pauseT').textContent = t; $('#quit').textContent = run.kind === 'practice' ? 'Finish practice' : 'Home'; sheet('pauseS'); }
function resume() { M.revive().then(() => { $('#pauseS').hidden = true; mode = 'play'; if (cur && cur.state === 'live') { cur.sig = M.send(cur.text, sound()); } else if (cur && cur.state === 'review') cur.sig = M.send(cur.text, sound()); }); }
$('#pause').onclick = () => pause(); $('#resume').onclick = resume; $('#quit').onclick = () => { keep(); home(); }; $('#home').onclick = home;
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); keep(); M.music(false); M.sleep(); } else if (mode === 'title' && M.ctx() && save.music && SHEETS.every(s => $('#' + s).hidden)) M.wake().then(() => { if (M.running()) M.music(true); }); });

function setSector(n) {
  sector = clamp(n, 1, 12); save.at = sector; keep(); const s = SECTORS[sector - 1], ok = isOpen(sector), p = save.paws[sector] || 0;
  $('#sName').textContent = s.name; $('#sNum').textContent = `Sector ${sector} of 12` + (p ? ', ' + p + (p > 1 ? ' paws' : ' paw') : ''); $('#prevS').disabled = sector < 2; $('#nextS').disabled = sector > 11;
  const box = $('#sNew'); box.classList.toggle('many', s.add.length > 5); box.innerHTML = ok ? (s.add.length > 5 ? '' : '<span>New</span>') + [...s.add].map(c => `<b>${c}</b>`).join('') : `<span>Clear ${SECTORS[sector - 2].name} to open this</span>`;
  $('#go').disabled = !ok;
}
$('#prevS').onclick = () => setSector(sector - 1); $('#nextS').onclick = () => setSector(sector + 1);
$('#go').onclick = () => { M.wake(); if (save.know === null) { M.music(false); sheet('ask'); } else brief(); };
$('#endless').onclick = () => { M.wake(); if (save.know === null) { M.music(false); sheet('ask'); } else start('endless', sector); };
$$('.opt').forEach(b => b.onclick = () => { const k = +b.dataset.know; save.know = k; if (k) save.openAll = true; if (k === 2) { save.wpm = 25; save.eff = 15; sector = 11; } keep(); setSector(sector); if (k === 2) start('endless', sector); else if (k) home(); else brief(); });

// ---- meeting new letters ----------------------------------------------------------------------------------
let qz = null;
function brief() {
  M.music(false); M.wake(); show('title'); document.body.classList.remove('title'); mode = 'learn'; const s = SECTORS[sector - 1];
  $('#learnT').textContent = s.name; $('#learnP').textContent = 'Listen for the rhythm. Tap each one until it sticks.'; $('#learnF').style.width = '0'; $('#quiz').textContent = 'Quiz me'; $('#quiz').hidden = false; $('#launch').textContent = 'Skip to launch';
  const box = $('#learnKeys'); box.className = s.add.length > 5 ? 'ten' : ''; box.innerHTML = [...s.add].map(c => `<button class="big-key" data-c="${c}"><b>${c}</b><span>${M.say(c)}</span></button>`).join('');
  qz = { L: [...s.add], score: {}, ask: null, on: false, heard: 0 }; sheet('learn');
  const me = qz; let i = 0; const roll = () => { if (qz !== me || qz.on || qz.heard || i >= Math.min(5, qz.L.length)) return; hear(qz.L[i++]); setTimeout(roll, 1350); }; setTimeout(roll, 550);
}
const quizOff = () => { qz = null; };
function hear(c) { M.wake().then(() => { const h = M.send(c, { ...sound(), eff: save.wpm }), k = $(`.big-key[data-c="${c}"]`); if (k && !(qz && qz.on)) { k.classList.add('hot'); setTimeout(() => k.classList.remove('hot'), h.dur * 1000 + 220); } }); }
function askOne() { if (!qz) return; const left = qz.L.filter(c => (qz.score[c] || 0) < 2 && c !== qz.ask), p = left.length ? left : qz.L.filter(c => (qz.score[c] || 0) < 2); if (!p.length) { qz.on = false; $('#learnP').textContent = 'You have them. Time to fly.'; $('#learnKeys').classList.remove('quizzing'); $('#quiz').hidden = false; $('#quiz').textContent = 'Launch'; $('#launch').textContent = 'Listen again'; M.fx('happy'); qz.done = true; return; } qz.ask = pick(p); hear(qz.ask); }
$('#quiz').onclick = () => { if (qz.done) return start('sector', sector); if (qz.on) return hear(qz.ask); qz.on = true; $('#learnP').textContent = 'Which letter is this?'.replace('letter', sector === 12 ? 'number' : 'letter'); $('#learnKeys').classList.add('quizzing'); $('#quiz').textContent = 'Hear it again'; askOne(); };
$('#launch').onclick = () => qz && qz.done ? brief() : start('sector', sector);
$('#learnKeys').addEventListener('click', e => {
  const k = e.target.closest('.big-key'); if (!k || !qz) return; const c = k.dataset.c; if (!qz.on) { qz.heard++; return hear(c); }
  if (qz.wait) return; qz.wait = true; const ok = c === qz.ask, me = qz, right = $(`.big-key[data-c="${qz.ask}"]`), s = stat(qz.ask);
  if (ok) { qz.score[c] = (qz.score[c] || 0) + 1; s.h++; } else { qz.score[qz.ask] = Math.max(0, (qz.score[qz.ask] || 0) - 1); s.m++; s.c[c] = (s.c[c] || 0) + 1; }
  k.classList.add(ok ? 'ok' : 'no'); right.classList.add('ok'); $('#learnF').style.width = Object.values(qz.score).reduce((a, b) => a + Math.min(2, b), 0) / qz.L.length * 50 + '%';
  if (!ok) hear(qz.ask);
  setTimeout(() => { k.classList.remove('ok', 'no'); right.classList.remove('ok'); if (qz !== me) return; qz.wait = false; askOne(); }, ok ? 480 : 1500);
});

// ---- letters, settings, help --------------------------------------------------------------------------------
function room() {
  M.music(false); M.wake(); const L = lettersTo(save.openAll ? 12 : save.open), all = lettersTo(12);
  $('#grid').innerHTML = [...all.replace(/\d/g, '')].sort().concat([...'1234567890']).map(c => { const s = save.letters[c], n = s ? s.h + s.m : 0, p = n ? Math.round(s.h / n * 100) : 0; return `<button class="g${L.includes(c) ? '' : ' off'}" data-c="${c}" style="--p:${p}%;--c:${p > 84 ? '#55cc6a' : p > 60 ? '#ffc93c' : '#ff7fb8'}">${c}<i></i></button>`; }).join('');
  $('#gridP').textContent = save.best ? `Endless best: ${save.best} copied` : ''; sheet('roomS');
}
$('#room').onclick = room; $('#drill').onclick = () => start('practice', sector);
$('#grid').addEventListener('click', e => { const k = e.target.closest('.g'); if (!k) return; const c = k.dataset.c; M.wake().then(() => { const h = M.send(c, { ...sound(), eff: save.wpm }); k.classList.add('hot'); setTimeout(() => k.classList.remove('hot'), h.dur * 1000 + 200); const s = save.letters[c], w = s && Object.entries(s.c).sort((p, q) => q[1] - p[1])[0]; $('#gridP').textContent = `${c} is ${M.say(c)}` + (w ? `. You mix it up with ${w[0]}` : ''); }); });
const OPTS = { wpm: { a: [13, 15, 18, 20, 23, 25, 28, 30, 35, 40], t: v => v + ' wpm' }, eff: { a: [4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 22, 25, 28, 30, 35, 40], t: v => effText(v) + ' wpm' }, pitch: { a: [400, 450, 500, 550, 600, 650, 700, 750, 800, 900], t: v => v + ' Hz' }, rush: { a: [0, 1, 2], t: v => RUSH[v].n } };
function settings() { $$('.set[data-k]').forEach(e => { const k = e.dataset.k, o = OPTS[k]; $('em', e); e.querySelector('em').textContent = o.t(save[k]); const [a, b] = e.querySelectorAll('.arrow'); a.disabled = save[k] <= o.a[0]; b.disabled = save[k] >= o.a[o.a.length - 1]; }); $('#show').checked = save.show; $('#openAll').checked = save.openAll; $('#wipe').textContent = 'Reset progress'; }
$('#gear').onclick = () => { M.wake(); M.music(false); settings(); sheet('set'); };
$$('.set[data-k] .arrow').forEach(b => b.onclick = () => { const k = b.closest('.set').dataset.k, a = OPTS[k].a, d = +b.dataset.d, v = d > 0 ? a.find(x => x > save[k] + .01) : [...a].reverse().find(x => x < save[k] - .01); if (v === undefined) return; save[k] = v; if (k === 'wpm' && save.eff > v) save.eff = v; if (k === 'eff' && v > save.wpm) save.wpm = v; keep(); settings(); if (k !== 'rush') M.wake().then(() => M.send(k === 'eff' ? 'CAT' : 'C', k === 'eff' ? sound() : { ...sound(), eff: save.wpm })); });
$('#show').onchange = e => { save.show = e.target.checked; keep(); }; $('#openAll').onchange = e => { save.openAll = e.target.checked; keep(); setSector(sector); };
$('#wipe').onclick = e => { if (e.target.textContent !== 'Really reset?') { e.target.textContent = 'Really reset?'; return; } save = { ...FRESH, paws: {}, letters: {}, music: save.music }; keep(); settings(); setSector(1); e.target.textContent = 'Reset'; };
$$('.back').forEach(b => b.onclick = home);
const muted = () => $('#sound').classList.toggle('muted', !save.music);
$('#sound').onclick = () => { save.music = !save.music; keep(); muted(); document.body.classList.add('tuned'); M.wake().then(() => M.music(save.music)); };
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios && !navigator.standalone) $('#a2hs').hidden = false; $('#a2hs').onclick = () => sheet('help');

// iPhones only let sound start from a tap; the first one anywhere on the start page turns the tune on
for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, e => { if (mode === 'title' && !(e.target.closest && e.target.closest('#sound'))) { document.body.classList.add('tuned'); const quiet = SHEETS.every(s => $('#' + s).hidden); M.wake().then(() => { if (save.music && mode === 'title' && quiet && SHEETS.every(s => $('#' + s).hidden)) M.music(true); }); } else if (mode === 'play' && !M.running()) M.wake(); }, { passive: true });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false });

{ const x = $('#lifeCat').getContext('2d'); x.drawImage(ART.mini, 0, 0); }
addEventListener('resize', () => { resize(); if (run) form(); }); addEventListener('orientationchange', () => setTimeout(() => { resize(); if (run) form(); }, 250));
document.fonts && document.fonts.ready.then(resize);
muted(); setSector(save.at); keysFor('', ''); resize(); requestAnimationFrame(frame);
setTimeout(() => M.compose().catch(() => {}), 300);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (location.hash === '#test') window.CW = { M, get run() { return run; }, get cur() { return cur; }, get save() { return save; }, get mode() { return mode; }, get F() { return F; }, type, start, finish };
