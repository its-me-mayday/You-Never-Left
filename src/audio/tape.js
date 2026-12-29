/** Plays the tape in the headphones: close to the ears, while the building goes quiet. */
import { settings } from '../core/settings.js';
import { audio, coverEars } from './synth.js';

const LEVEL = 0.62;
/** How flat it gets when the batteries die, in cents. */
const DYING = -900;

/** The tape that is playing, or null. */
let deck = null;

const frequencyOf = (note) => 440 * 2 ** ((note - 69) / 12);

function envelope(at, attack, seconds, peak) {
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(peak, at + attack);
  gain.gain.setValueAtTime(peak, at + Math.max(attack, seconds * 0.6));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  gain.connect(deck.input);
  return gain;
}

function oscillator(type, frequency, at, seconds, output) {
  const osc = audio.context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  deck.speed.connect(osc.detune);
  osc.connect(output);
  osc.start(at);
  osc.stop(at + seconds + 0.05);
  return osc;
}

function filtered(type, frequency, output) {
  const filter = audio.context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.connect(output);
  return filter;
}

function noise(at, seconds, type, frequency, peak) {
  const source = audio.context.createBufferSource();
  source.buffer = audio.noise;
  source.connect(filtered(type, frequency, envelope(at, 0.002, seconds, peak)));
  source.start(at);
  source.stop(at + seconds + 0.05);
}

/** A sine that shakes another one: struck metal, which is what an electric piano is. */
function struck(note, at, seconds, output, { ratio, index, fade }) {
  const frequency = frequencyOf(note);
  const carrier = oscillator('sine', frequency, at, seconds, output);
  const depth = audio.context.createGain();
  depth.gain.setValueAtTime(frequency * index, at);
  depth.gain.exponentialRampToValueAtTime(frequency * 0.02, at + fade);
  depth.connect(carrier.frequency);
  oscillator('sine', frequency * ratio, at, seconds, depth);
}

/** Louder at once, then slowly gone, as when something is hit or plucked. */
function ringing(at, seconds, peak, output = deck.input) {
  const gain = audio.context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(peak, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  gain.connect(output);
  return gain;
}

const VOICES = {
  keys({ note, seconds, loudness }, at) {
    const long = Math.max(seconds, 1.1);
    const output = ringing(at, long, 0.3 * loudness);
    output.connect(deck.echo);
    struck(note, at, long, output, { ratio: 1, index: 1.4, fade: 0.5 });
    struck(note, at, 0.3, ringing(at, 0.3, 0.035 * loudness), { ratio: 14, index: 0.6, fade: 0.06 });
  },
  box({ note, loudness }, at) {
    const output = ringing(at, 1.9, 0.2 * loudness);
    output.connect(deck.echo);
    struck(note, at, 1.9, output, { ratio: 3.5, index: 0.9, fade: 0.12 });
  },
  glass({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 3000, envelope(at, 0.05, seconds + 0.35, 0.13 * loudness));
    output.connect(deck.echo);
    oscillator('triangle', frequencyOf(note), at, seconds + 0.35, output);
    oscillator('square', frequencyOf(note) * 1.003, at, seconds + 0.35, output);
  },
  strings({ note, seconds, loudness }, at) {
    const output = filtered(
      'lowpass',
      1500,
      envelope(at, Math.min(0.9, seconds / 3), seconds, 0.036 * loudness),
    );
    output.connect(deck.echo);
    for (const spread of [0.994, 1, 1.006])
      oscillator('sawtooth', frequencyOf(note) * spread, at, seconds, output);
  },
  pluck({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 2600, ringing(at, seconds + 0.12, 0.1 * loudness));
    output.connect(deck.echo);
    oscillator('sawtooth', frequencyOf(note), at, seconds + 0.12, output);
  },
  pulse({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 620, envelope(at, 0.006, seconds, 0.2 * loudness));
    oscillator('sawtooth', frequencyOf(note), at, seconds, output);
    oscillator('sine', frequencyOf(note), at, seconds, output);
  },
  sub({ note, seconds, loudness }, at) {
    const output = envelope(at, 0.02, seconds, 0.14 * loudness);
    oscillator('sine', frequencyOf(note), at, seconds, output);
    // Small headphones cannot play the lowest notes: this is the part that is heard.
    oscillator('triangle', frequencyOf(note) * 2, at, seconds, filtered('lowpass', 500, output));
  },
  kick({ loudness }, at) {
    const osc = oscillator('sine', 125, at, 0.24, ringing(at, 0.24, 0.34 * loudness));
    osc.frequency.exponentialRampToValueAtTime(48, at + 0.1);
  },
  rim({ loudness }, at) {
    noise(at, 0.12, 'bandpass', 1700, 0.34 * loudness);
    oscillator('triangle', 420, at, 0.05, ringing(at, 0.05, 0.12 * loudness));
  },
  clap({ loudness }, at) {
    for (const late of [0, 0.012, 0.025])
      noise(at + late, late ? 0.15 : 0.02, 'bandpass', 1500, 0.26 * loudness);
  },
  hat({ loudness }, at) {
    noise(at, 0.045, 'highpass', 7000, 0.06 * loudness);
  },
};

/** Repeats of what is played, each one duller, as from a tape that goes round and round. */
function createEcho(output, seconds) {
  const input = audio.context.createGain();
  const delay = audio.context.createDelay(1);
  const again = audio.context.createGain();
  input.gain.value = 0.28;
  delay.delayTime.value = seconds;
  again.gain.value = 0.42;
  input.connect(delay);
  delay.connect(filtered('lowpass', 2100, again));
  again.connect(delay);
  again.connect(output);
  return input;
}

/** @param {import('../domain/tape-music.js').Song} song */
export function startTape({ notes, level }) {
  if (!audio.context || deck) return;
  const { context } = audio;
  const start = context.currentTime + 0.25;
  const volume = context.createGain();
  volume.gain.setValueAtTime(0.0001, context.currentTime);
  volume.gain.linearRampToValueAtTime((settings.volume / 100) * LEVEL * level, start);
  volume.connect(audio.output);
  // What a cassette and foam headphones leave of a song.
  const input = filtered('highpass', 60, filtered('lowpass', 7600, volume));
  const speed = context.createConstantSource();
  speed.offset.value = 0;
  speed.start();
  deck = { input, volume, speed, echo: createEcho(input, 0.36) };
  // The motor is not perfectly steady.
  const flutter = context.createOscillator();
  const depth = context.createGain();
  flutter.frequency.value = 0.7;
  depth.gain.value = 7;
  flutter.connect(depth);
  depth.connect(speed.offset);
  flutter.start();
  const breath = context.createBufferSource();
  const hissLevel = context.createGain();
  breath.buffer = audio.noise;
  breath.loop = true;
  hissLevel.gain.value = 0.009;
  breath.connect(hissLevel);
  hissLevel.connect(input);
  breath.start();
  deck.endless = [speed, flutter, breath];
  for (const note of notes) VOICES[note.voice](note, start + note.at);
  coverEars(true);
}

/** The batteries are going: the song slows down and sinks. */
export function sinkTape(seconds) {
  if (!deck) return;
  const now = audio.context.currentTime;
  deck.speed.offset.setValueAtTime(0, now);
  deck.speed.offset.linearRampToValueAtTime(DYING, now + seconds);
}

export function stopTape() {
  if (!deck) return;
  const { volume, endless } = deck;
  const now = audio.context.currentTime;
  volume.gain.setTargetAtTime(0, now, 0.05);
  endless.forEach((source) => source.stop(now + 0.4));
  endless[0].onended = () => volume.disconnect();
  deck = null;
  coverEars(false);
}
