/**
 * Writes the music on the tape: a slow, warm song that is never the same twice. Notes are MIDI
 * numbers, times are in seconds.
 * @typedef {{ voice: string, at: number, seconds: number, note: number, loudness: number }} TapeNote
 */

/** Four chords each, as [bass, ...upper notes], in C; they all come back to where they start. */
const PROGRESSIONS = [
  [
    [41, 57, 60, 64, 67],
    [40, 55, 59, 62, 67],
    [38, 57, 60, 65, 69],
    [36, 55, 59, 64, 67],
  ],
  [
    [38, 57, 60, 65, 69],
    [43, 55, 59, 65, 69],
    [36, 55, 59, 64, 67],
    [45, 55, 60, 64, 67],
  ],
  [
    [45, 57, 60, 64, 67],
    [41, 57, 60, 64, 69],
    [36, 55, 60, 64, 67],
    [43, 55, 59, 62, 67],
  ],
  [
    [36, 55, 59, 64, 67],
    [45, 55, 60, 64, 67],
    [38, 57, 60, 65, 69],
    [43, 57, 59, 65, 67],
  ],
];
/** When the melody sings within a bar, in eighths. */
const RHYTHMS = [
  [0, 3, 4, 6],
  [1, 2, 4],
  [0, 2, 3, 6],
  [2, 4, 5, 7],
  [0, 4],
];
const SCALE = [0, 2, 4, 7, 9];
const EIGHTHS = 8;

const pick = (list, random) => list[Math.floor(random() * list.length)];

/** Notes of the pentatonic scale around the top of a chord, so that nothing sounds wrong. */
const singable = Array.from({ length: 20 }, (_, i) => 67 + i).filter((note) => SCALE.includes(note % 12));

/**
 * @param {number} seconds at least this long
 * @param {() => number} random
 * @returns {TapeNote[]}
 */
export function composeTape(seconds, random) {
  const eighth = 60 / (84 + random() * 20) / 2;
  const key = Math.floor(random() * 6) - 3;
  const chords = pick(PROGRESSIONS, random);
  // One idea, repeated with small changes: that is what makes it a song.
  const rhythms = [pick(RHYTHMS, random), pick(RHYTHMS, random)];
  const notes = [];
  const add = (voice, bar, step, length, note, loudness) =>
    notes.push({
      voice,
      at: (bar * EIGHTHS + step) * eighth,
      seconds: length * eighth,
      note: note + key,
      loudness,
    });
  let place = Math.floor(singable.length / 2);
  const bars = Math.ceil(seconds / (EIGHTHS * eighth));
  for (let bar = 0; bar < bars; bar++) {
    const [bass, ...upper] = chords[bar % chords.length];
    upper.forEach((note) => add('pad', bar, 0, EIGHTHS + 0.6, note, 1));
    [0, 3, 4, 7].forEach((step, i) => add('bass', bar, step, i % 2 ? 0.9 : 2.4, bass + (i === 3 ? 7 : 0), 1));
    for (let step = 0; step < EIGHTHS; step++) add('hat', bar, step, 0.3, 60, step % 2 ? 1 : 0.5);
    [0, 5].forEach((step) => add('kick', bar, step, 0.8, 36, 1));
    [2, 6].forEach((step) => add('snare', bar, step, 0.8, 60, 1));
    const rhythm = rhythms[bar % 2];
    rhythm.forEach((step, i) => {
      const leap = Math.floor(random() * 5) - 2;
      place = Math.min(singable.length - 1, Math.max(0, place + leap));
      const next = rhythm[i + 1] ?? EIGHTHS;
      add('lead', bar, step, (next - step) * 0.95, singable[place], step ? 0.8 : 1);
    });
  }
  return notes;
}
