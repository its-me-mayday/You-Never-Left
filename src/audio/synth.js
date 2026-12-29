/** Everything is synthesised: there are no audio files. Nothing here fails without Web Audio. */
import { random } from '../core/random.js';
import { settings } from '../core/settings.js';
import { clamp } from '../domain/math.js';

export const audio = {
  context: null,
  master: null,
  lowpass: null,
  reverb: null,
  effects: null,
  /** Straight to the ears, past the rooms. */
  output: null,
  /** What headphones let through of everything else. */
  ears: null,
  noise: null,
  drone: null,
};

const OPEN = 19000;

const glide = (param, target, seconds) => param.setTargetAtTime(target, audio.context.currentTime, seconds);

export const suspendAudio = () => audio.context?.suspend();
export const resumeAudio = () => audio.context?.resume();
export function applyVolume() {
  if (audio.master) audio.master.gain.value = (settings.volume / 100) * 1.1;
}
export const setShowerNoise = (level, seconds) => audio.drone && glide(audio.drone.sh.gain, level, seconds);
export const setNeonHum = (level) => audio.drone && glide(audio.drone.neon.gain, level, 0.03);
/** Everything sounds as if from under water. */
export const muffle = (frequency, seconds) =>
  audio.lowpass && glide(audio.lowpass.frequency, frequency, seconds);
export const unmuffle = (seconds) => muffle(OPEN, seconds);

/** With headphones on, the building is far away. */
export function coverEars(isCovered) {
  if (!audio.ears) return;
  glide(audio.ears.filter.frequency, isCovered ? 520 : OPEN, 0.18);
  glide(audio.ears.gain.gain, isCovered ? 0.3 : 1, 0.18);
}

export function startAudio() {
  if (audio.context) {
    audio.context.resume();
    return;
  }
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) {
    return;
  }
  audio.context = new A();
  const co = audio.context.createDynamicsCompressor();
  co.threshold.value = -14;
  co.connect(audio.context.destination);
  audio.lowpass = audio.context.createBiquadFilter();
  audio.lowpass.type = 'lowpass';
  audio.lowpass.frequency.value = 19000;
  audio.output = co;
  audio.ears = { filter: audio.context.createBiquadFilter(), gain: audio.context.createGain() };
  audio.ears.filter.type = 'lowpass';
  audio.ears.filter.frequency.value = OPEN;
  audio.lowpass.connect(audio.ears.filter).connect(audio.ears.gain).connect(co);
  audio.master = audio.context.createGain();
  applyVolume();
  audio.master.connect(audio.lowpass);
  const sr = audio.context.sampleRate;
  audio.noise = audio.context.createBuffer(1, sr * 2, sr);
  {
    const d = audio.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) {
      d[i] = random() * 2 - 1;
    }
  }
  const ir = audio.context.createBuffer(2, sr * 4.2, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const k = i / d.length;
      l += (random() * 2 - 1 - l) * (0.65 - 0.55 * k);
      d[i] = l * Math.pow(1 - k, 2.6);
    }
  }
  audio.reverb = audio.context.createConvolver();
  audio.reverb.buffer = ir;
  const rg = audio.context.createGain();
  rg.gain.value = 0.9;
  audio.reverb.connect(rg).connect(audio.master);
  audio.effects = audio.context.createGain();
  audio.effects.connect(audio.master);
  audio.drone = {
    g: audio.context.createGain(),
    f: audio.context.createBiquadFilter(),
    o: [],
  };
  audio.drone.g.gain.value = 0;
  audio.drone.f.type = 'lowpass';
  audio.drone.f.frequency.value = 240;
  audio.drone.f.Q.value = 2;
  audio.drone.f.connect(audio.drone.g);
  audio.drone.g.connect(audio.master);
  const ds = audio.context.createGain();
  ds.gain.value = 0.5;
  audio.drone.g.connect(ds).connect(audio.reverb);
  for (let i = 0; i < 5; i++) {
    const o = audio.context.createOscillator();
    const g = audio.context.createGain();
    const l = audio.context.createOscillator();
    const lg = audio.context.createGain();
    o.type = i < 3 ? 'sawtooth' : 'triangle';
    o.frequency.value = 50;
    g.gain.value = [0.14, 0.1, 0.08, 0.16, 0.05][i];
    l.frequency.value = 0.05 + i * 0.037;
    lg.gain.value = g.gain.value * 0.7;
    l.connect(lg).connect(g.gain);
    l.start();
    o.connect(g).connect(audio.drone.f);
    o.start();
    audio.drone.o.push(o);
  }
  /* neon hum and air */
  const n = audio.context.createBufferSource();
  const nf = audio.context.createBiquadFilter();
  audio.drone.air = audio.context.createGain();
  n.buffer = audio.noise;
  n.loop = true;
  nf.type = 'lowpass';
  nf.frequency.value = 320;
  audio.drone.air.gain.value = 0.05;
  n.connect(nf).connect(audio.drone.air).connect(audio.master);
  n.start();
  audio.drone.neon = audio.context.createGain();
  audio.drone.neon.gain.value = 0;
  for (const f of [100, 200, 300, 1200]) {
    const o = audio.context.createOscillator();
    const g = audio.context.createGain();
    o.type = f > 1000 ? 'square' : 'sawtooth';
    o.frequency.value = f * 1.003;
    g.gain.value = f > 1000 ? 0.0015 : 0.012;
    o.connect(g).connect(audio.drone.neon);
    o.start();
  }
  audio.drone.neon.connect(audio.master);
  const sw = audio.context.createBufferSource();
  const sf = audio.context.createBiquadFilter();
  audio.drone.sh = audio.context.createGain();
  sw.buffer = audio.noise;
  sw.loop = true;
  sf.type = 'bandpass';
  sf.frequency.value = 2600;
  sf.Q.value = 0.5;
  audio.drone.sh.gain.value = 0;
  sw.connect(sf).connect(audio.drone.sh);
  audio.drone.sh.connect(audio.master);
  audio.drone.sh.connect(audio.reverb);
  sw.start();
  setMood(0);
}
const CHORDS = [
  [36.7, 55, 73.4, 110, 220],
  [41.2, 58.3, 82.4, 123.5, 233],
  [38.9, 55, 77.8, 116.5, 246.9],
  [34.6, 49, 73.4, 103.8, 277],
  [32.7, 46.2, 65.4, 92.5, 184.9],
  [65.4, 98, 130.8, 196, 261.6],
];
export function setMood(i, v) {
  if (!audio.context) {
    return;
  }
  const t = audio.context.currentTime;
  audio.drone.o.forEach((o, k) => o.frequency.setTargetAtTime(CHORDS[i][k], t, 2.5));
  audio.drone.g.gain.setTargetAtTime(v ?? [0.2, 0.16, 0.24, 0.26, 0.32, 0.05][i], t, 2);
}
function route(n, pan = 0, v = 1, rv = 0.4) {
  const p = audio.context.createStereoPanner
    ? audio.context.createStereoPanner()
    : audio.context.createGain();
  if (p.pan) {
    p.pan.value = clamp(pan, -1, 1);
  }
  const g = audio.context.createGain();
  g.gain.value = v;
  n.connect(p).connect(g);
  g.connect(audio.effects);
  const w = audio.context.createGain();
  w.gain.value = rv;
  g.connect(w).connect(audio.reverb);
}
export function tone(f, f2, d, v, type = 'sine', pan = 0, rv = 0.4, at = 0) {
  if (!audio.context) {
    return;
  }
  const t = audio.context.currentTime + at;
  const o = audio.context.createOscillator();
  const g = audio.context.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(8, f2), t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + Math.min(0.02, d * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  route(g, pan, 1, rv);
  o.start(t);
  o.stop(t + d + 0.05);
}
export function hiss(f, q, d, v, pan = 0, rv = 0.4, at = 0, atk = 0.004, f2) {
  if (!audio.context) {
    return;
  }
  const t = audio.context.currentTime + at;
  const n = audio.context.createBufferSource();
  const b = audio.context.createBiquadFilter();
  const g = audio.context.createGain();
  n.buffer = audio.noise;
  n.loop = true;
  b.type = 'bandpass';
  b.frequency.setValueAtTime(f, t);
  if (f2) {
    b.frequency.exponentialRampToValueAtTime(f2, t + d);
  }
  b.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  n.connect(b).connect(g);
  route(g, pan, 1, rv);
  n.start(t, random() * 1.5);
  n.stop(t + d + 0.05);
}
