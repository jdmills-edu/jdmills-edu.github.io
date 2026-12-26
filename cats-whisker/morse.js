// The sound of the game. Every signal is worked out sample by sample and played as one buffer,
// so timing is exact and the edges are rounded (no clicks). Only one signal ever plays at a time.
export const CODE = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--',
  N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
};
// "di-dah": how a letter sounds, which is what you want in your head (not dots on paper)
export const say = ch => { const c = CODE[ch]; return [...c].map((e, i) => e === '-' ? 'dah' : i === c.length - 1 ? 'dit' : 'di').join('-'); };

// Letters go out at `wpm`; the gaps stretch until the whole thing averages `eff` words a minute
// (Farnsworth spacing, ARRL's formula). Returns key-down times in seconds, and where each letter sits.
export function timing(text, wpm, eff) {
  const u = 1.2 / wpm, slow = eff < wpm ? (60 * wpm - 37.2 * eff) / (eff * wpm) : 0;
  const gapC = slow ? 3 * slow / 19 : 3 * u, gapW = slow ? 7 * slow / 19 : 7 * u;
  const keys = [], marks = []; let t = 0;
  text.split(' ').forEach((word, w) => {
    if (w) t += gapW;
    [...word].forEach((ch, i) => {
      if (i) t += gapC;
      const start = t;
      [...CODE[ch]].forEach((e, j) => { if (j) t += u; const d = e === '-' ? 3 * u : u; keys.push([t, d]); t += d; });
      marks.push({ ch, start, end: t });
    });
  });
  return { keys, marks, dur: t, gapW };
}

export function tone(keys, dur, rate, pitch, level = .8) {
  const ramp = .005, pad = .02, out = new Float32Array(Math.ceil((dur + pad * 2) * rate));
  for (const [t, d] of keys) {                       // the ramps straddle the key times, so the length at half height is exact
    const a = Math.round((pad + t - ramp / 2) * rate), n = Math.round((d + ramp) * rate), r = Math.round(ramp * rate);
    for (let i = 0; i < n; i++) {
      const env = i < r ? .5 - .5 * Math.cos(Math.PI * i / r) : i >= n - r ? .5 - .5 * Math.cos(Math.PI * (n - 1 - i) / r) : 1;
      out[a + i] = Math.sin(2 * Math.PI * pitch * i / rate) * env * level;
    }
  }
  return out;
}
export const PAD = .02;

let ac = null, bus = {}, now = null, silent = null, clips = {}, noiseBuf = null;
export const ctx = () => ac;
export const running = () => !!ac && ac.state === 'running';
export const time = () => ac ? ac.currentTime : 0;

// Call from a tap. iPhones mute web audio when the side switch is on silent unless the page says it is
// playback (iOS 17 on); older ones need a silent <audio> loop beside it.
export function wake() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    for (const k of ['signal', 'fx', 'music']) { bus[k] = ac.createGain(); bus[k].connect(ac.destination); }
    bus.signal.gain.value = .9; bus.fx.gain.value = .5; bus.music.gain.value = 0;
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const hiss = ac.createBufferSource(), g = ac.createGain();   // far too quiet to hear, but it stops Bluetooth
    hiss.buffer = noiseBuf; hiss.loop = true; g.gain.value = .0006;   // headphones dozing off and eating the first dit
    hiss.connect(g).connect(ac.destination); hiss.start();
    for (const [k, f] of [['happy', 'loaf_mrrp'], ['sad', 'loaf_mew'], ['hello', 'loaf_meow']])
      fetch(`audio/${f}.wav`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b, x => { clips[k] = x; }, () => {})).catch(() => {});
    if (!navigator.audioSession && /iP(hone|ad|od)/.test(navigator.userAgent)) {
      const n = 8000, v = new DataView(new ArrayBuffer(44 + n)), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true);
      for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
      silent = new Audio(URL.createObjectURL(new Blob([v], { type: 'audio/wav' }))); silent.loop = true; silent.setAttribute('playsinline', '');
    }
  }
  if (silent && silent.paused) silent.play().catch(() => {});
  return ac.state === 'running' ? Promise.resolve() : ac.resume().catch(() => {});
}
export function sleep() { hush(); if (silent) silent.pause(); if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }

// After a phone call Safari can leave the sound dead for good; if waking it doesn't work, start a new one.
export async function revive() {
  await Promise.race([wake(), new Promise(r => setTimeout(r, 700))]);
  if (!running()) { now = null; tuneSrc = null; try { ac.close(); } catch {} ac = null; await Promise.race([wake(), new Promise(r => setTimeout(r, 700))]); }
}
export function hush() {
  if (!now) return;
  const { src, g } = now, t = ac.currentTime; now = null;
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .003);
  try { src.stop(t + .03); } catch {}
}
export function send(text, { wpm, eff, pitch }) {
  hush();
  const tm = timing(text, wpm, eff), data = tone(tm.keys, tm.dur, ac.sampleRate, pitch);
  const buf = ac.createBuffer(1, data.length, ac.sampleRate); buf.getChannelData(0).set(data);
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.connect(g).connect(bus.signal);
  const at = ac.currentTime + .03; src.start(at);
  now = { src, g };
  return { ...tm, text, at: at + PAD, end: at + PAD + tm.dur };
}

// Effects stay low and noisy, well under the signal's pitch, and drop further while a signal is on.
export function fx(name, busy) {
  if (!running()) return;
  const t = ac.currentTime, v = busy ? .3 : 1;
  const thump = (f, to, len, lv) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(lv * v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(bus.fx); o.start(t); o.stop(t + len); };
  const puff = (cut, len, lv) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(80, t + len); g.gain.setValueAtTime(lv * v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(bus.fx); s.start(t, Math.random()); s.stop(t + len); };
  if (name === 'shot') puff(420, .09, .5);
  if (name === 'wrong') { thump(95, 60, .16, .7); }
  if (name === 'boom') { puff(380, .5, .9); thump(120, 38, .4, .8); }
  if (name === 'crash') { puff(300, .9, 1); thump(80, 28, .8, 1); }
  if (clips[name]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = clips[name]; g.gain.value = .55 * v; s.connect(g).connect(bus.fx); s.start(t); }
}

// ---- the start page tune ------------------------------------------------------------------------------
// The melody is keyed: W-H-I-S-K-E-R in real Morse, one dit to a sixteenth note. With its gaps the word is
// 59 sixteenths long, so each time round fills four bars (64) and every phrase starts on the beat.
const BPM = 112, S16 = 60 / BPM / 4;
const hz = n => 440 * 2 ** ((n - 69) / 12);
const P = { 'E4': 64, 'G#4': 68, 'A4': 69, 'B4': 71, 'C5': 72, 'D5': 74, 'E5': 76, 'F5': 77, 'G5': 79, 'G#5': 80, 'A5': 81, 'B5': 83, 'C6': 84, 'D6': 86 };
const LEAD = [
  'E5 A5 G5  E5 E5 A5 G5  E5 G5  C5 D5 E5  G5 E5 D5  D5  B4 D5 E5',
  'E5 A5 C6  B5 B5 C6 A5  G5 A5  E5 G5 G5  C6 G5 E5  D5  G5 B5 D6',
  'D5 F5 A5  A5 A5 B5 G5  G5 B5  D5 E5 G5  B5 G5 E5  A5  C6 B5 A5',
  'C6 A5 F5  A5 C6 B5 D6  B5 G5  D5 E5 A5  C6 A5 E5  B5  G#5 B5 E5',
];
const CHORDS = [
  [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]],
  [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]],
  [[38, 57, 60, 65, 69], [43, 55, 59, 62, 67], [40, 55, 59, 62, 67], [45, 57, 60, 64, 67]],
  [[41, 57, 60, 65, 69], [43, 55, 59, 62, 67], [45, 57, 60, 64, 69], [40, 56, 59, 62, 64]],
];
export const TITLE = 'WHISKER';
const titleSteps = (() => {
  const out = []; let s = 0;
  [...TITLE].forEach((ch, i) => { [...CODE[ch]].forEach((e, j) => { if (j) s++; const len = e === '-' ? 3 : 1; out.push({ i, s, len }); s += len; }); s += 3; });
  return out;
})();
let tuneJob = null, tuneSrc = null, tuneAt = 0;
function phrase(ph, rate, len) {                     // one four-bar phrase and its echo, rendered ahead of time
  const off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, len, rate);
  const mix = off.createGain(); mix.gain.value = .5; mix.connect(off.destination);
  const echo = off.createDelay(1), fb = off.createGain(), wet = off.createGain(); echo.delayTime.value = S16 * 3; fb.gain.value = .34; wet.gain.value = .3;
  echo.connect(fb).connect(echo); echo.connect(wet).connect(mix);
  const nz = off.createBuffer(1, rate, rate); { const d = nz.getChannelData(0); let r = 7; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823.5 - 1; } }
  const osc = (type, f, t, len, lv, { a = .006, rel = .06, to = mix, cut = 0, det = 0 } = {}) => {
    const o = off.createOscillator(), g = off.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + a); g.gain.setValueAtTime(lv, Math.max(t + a, t + len - .01)); g.gain.linearRampToValueAtTime(0, t + len + rel);
    let n = o; if (cut) { const b = off.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = cut; o.connect(b); n = b; }
    n.connect(g); g.connect(to); o.start(t); o.stop(t + len + rel + .02); return g;
  };
  const hit = (t, type, cut, len, lv) => { const s = off.createBufferSource(), b = off.createBiquadFilter(), g = off.createGain(); s.buffer = nz; b.type = type; b.frequency.value = cut; g.gain.setValueAtTime(lv, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(g).connect(mix); s.start(t, (t * 7) % .8); s.stop(t + len); };
  const notes = LEAD[ph].split(/\s+/);
  titleSteps.forEach((st, k) => {
    const f = hz(P[notes[k]]), t = st.s * S16, len = st.len * S16 * .86;
    osc('triangle', f, t, len, .3).connect(echo); osc('sine', f * 2, t, len, .06); if (ph > 1) osc('sine', f / 2, t, len, .09);
  });
  CHORDS[ph].forEach((ch, b) => {
    const t = b * 16 * S16, bar = 16 * S16;
    ch.slice(1).forEach((n, i) => { osc('sawtooth', hz(n), t, bar * .96, .028, { a: .25, rel: .4, cut: 900, det: i % 2 ? 6 : -6 }); });
    for (const s of ph ? [0, 3, 6, 8, 11, 14] : [0, 6, 8, 14]) osc('triangle', hz(ch[0]), t + s * S16, S16 * 1.6, .34, { rel: .05 });
    if (!ph) { hit(t + 8 * S16, 'highpass', 6500, .09, .07); return; }
    for (let s = 0; s < 16; s++) { const n = ch[1 + [0, 2, 1, 3][s % 4]] + 12; osc('sine', hz(n), t + s * S16, S16 * .4, s % 4 ? .03 : .05, { rel: .12, to: s % 2 ? echo : mix }); }
    for (let q = 0; q < 4; q++) {
      const k = t + q * 4 * S16, o = off.createOscillator(), g = off.createGain();
      o.frequency.setValueAtTime(130, k); o.frequency.exponentialRampToValueAtTime(42, k + .11); g.gain.setValueAtTime(.5, k); g.gain.exponentialRampToValueAtTime(.001, k + .24); o.connect(g).connect(mix); o.start(k); o.stop(k + .25);
      hit(k + 2 * S16, 'highpass', 7000, .05, .09); if (q % 2) hit(k, 'bandpass', 1900, .13, .2);
    }
  });
  return new Promise(res => { off.oncomplete = e => res(e.renderedBuffer); off.startRendering(); });
}
export function compose(rate = 44100) {
  return tuneJob || (tuneJob = (async () => {
    const part = Math.round(64 * S16 * rate), n = part * 4, len = part + Math.round(2.2 * rate), ch = [new Float32Array(n), new Float32Array(n)];
    for (let ph = 0; ph < 4; ph++) { const b = await phrase(ph, rate, len); for (const c of [0, 1]) { const d = b.getChannelData(c), o = ch[c], a = ph * part; for (let i = 0; i < len; i++) o[(a + i) % n] += d[i]; } }   // tails run on into the next phrase, and the last into the first
    return { len: n, rate, ch };
  })());
}
export async function playTune() {
  if (tuneSrc || !ac) return;
  const t = await compose(); if (tuneSrc || !wantTune) return;
  const b = ac.createBuffer(2, t.len, t.rate); t.ch.forEach((d, c) => b.getChannelData(c).set(d));
  tuneSrc = ac.createBufferSource(); tuneSrc.buffer = b; tuneSrc.loop = true; tuneSrc.connect(bus.music);
  tuneAt = ac.currentTime + .05; tuneSrc.start(tuneAt); bus.music.gain.cancelScheduledValues(tuneAt); bus.music.gain.setTargetAtTime(.75, tuneAt, .15);
}
let wantTune = false;
export function music(on) {
  wantTune = on;
  if (on) { playTune(); return; }
  if (tuneSrc) { const s = tuneSrc, t = ac.currentTime; tuneSrc = null; bus.music.gain.cancelScheduledValues(t); bus.music.gain.setTargetAtTime(0, t, .07); s.stop(t + .4); }
}
// which title letter is being keyed right now, and whether the key is down
export function titleNow() {
  if (!tuneSrc || !running()) return null;
  const s = ((ac.currentTime - tuneAt) / S16) % 64; if (s < 0) return null;
  let i = -1, down = false;
  for (const st of titleSteps) { if (s >= st.s - .1) i = st.i; if (s >= st.s && s < st.s + st.len * .9) down = true; }
  return { i: s > 60 ? -1 : i, down };
}
