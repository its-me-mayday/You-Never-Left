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

const VOICES = {
  pad({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 2200, envelope(at, 0.25, seconds, 0.085 * loudness));
    for (const spread of [0.997, 1.003])
      oscillator('sawtooth', frequencyOf(note) * spread, at, seconds, output);
  },
  bass({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 700, envelope(at, 0.012, seconds, 0.15 * loudness));
    oscillator('sawtooth', frequencyOf(note), at, seconds, output);
    oscillator('sine', frequencyOf(note), at, seconds, output);
  },
  lead({ note, seconds, loudness }, at) {
    const output = filtered('lowpass', 3400, envelope(at, 0.03, seconds + 0.12, 0.24 * loudness));
    oscillator('square', frequencyOf(note), at, seconds + 0.12, output);
    oscillator('triangle', frequencyOf(note) * 2, at, seconds + 0.12, output);
  },
  kick({ loudness }, at) {
    const osc = oscillator('sine', 130, at, 0.22, envelope(at, 0.003, 0.22, 0.36 * loudness));
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.14);
  },
  snare({ loudness }, at) {
    noise(at, 0.17, 'bandpass', 1900, 0.42 * loudness);
  },
  hat({ loudness }, at) {
    noise(at, 0.05, 'highpass', 7500, 0.09 * loudness);
  },
};

/** @param {import('../domain/tape-music.js').TapeNote[]} notes */
export function startTape(notes) {
  if (!audio.context || deck) return;
  const { context } = audio;
  const start = context.currentTime + 0.25;
  const volume = context.createGain();
  volume.gain.setValueAtTime(0.0001, context.currentTime);
  volume.gain.linearRampToValueAtTime((settings.volume / 100) * LEVEL, start);
  volume.connect(audio.output);
  // What a cassette and foam headphones leave of a song.
  const input = filtered('highpass', 130, filtered('lowpass', 6800, volume));
  const speed = context.createConstantSource();
  speed.offset.value = 0;
  speed.start();
  deck = { input, volume, speed };
  // The motor is not perfectly steady.
  const flutter = context.createOscillator();
  const depth = context.createGain();
  flutter.frequency.value = 0.7;
  depth.gain.value = 9;
  flutter.connect(depth);
  depth.connect(speed.offset);
  flutter.start();
  const breath = context.createBufferSource();
  const level = context.createGain();
  breath.buffer = audio.noise;
  breath.loop = true;
  level.gain.value = 0.012;
  breath.connect(level);
  level.connect(input);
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
