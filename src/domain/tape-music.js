/**
 * Writes the music on the mixtape. Each side has its own style, and within a style no two songs
 * are the same. Notes are MIDI numbers, times are in seconds.
 * @typedef {{ voice: string, at: number, seconds: number, note: number, loudness: number }} TapeNote
 * @typedef {{ id: string, level: number, notes: TapeNote[] }} Song
 */

/** Chords as [bass, ...upper notes], in C, written so that each voice moves as little as it can. */
const CHORDS = {
  Fmaj9: [41, 57, 60, 64, 67],
  Em7: [40, 55, 59, 62, 64],
  Dm9: [38, 53, 57, 60, 64],
  Cmaj7: [36, 55, 59, 60, 64],
  Am9: [45, 55, 59, 60, 64],
  G13: [43, 53, 57, 59, 64],
  Am: [45, 57, 60, 64],
  F: [41, 57, 60, 65],
  C: [36, 55, 60, 64],
  G: [43, 55, 59, 62],
  Em: [40, 55, 59, 64],
  Dm: [38, 57, 62, 65],
  Fadd9: [41, 55, 57, 60],
  Csus: [36, 55, 62, 64],
};

/**
 * `beats` to a bar, each split in four steps; `swing` is how late every other half beat comes;
 * `arrange` plays one bar; `level` makes all the styles equally loud.
 */
const STYLES = {
  /** An electric piano late at night. */
  midnight: {
    level: 1.7,
    tempo: [72, 80],
    beats: 4,
    swing: 0.18,
    songs: [
      ['Fmaj9', 'Em7', 'Dm9', 'Cmaj7'],
      ['Dm9', 'G13', 'Cmaj7', 'Am9'],
      ['Am9', 'Dm9', 'Fmaj9', 'G13'],
    ],
    melody: {
      voice: 'keys',
      rhythms: [
        [0, 6, 8, 14],
        [2, 4, 10],
        [0, 3, 6, 12],
        [4, 8, 10, 14],
      ],
      loudness: 0.95,
      low: 69,
    },
    arrange({ play, bass, upper, bar }) {
      upper.forEach((note, i) => {
        play('keys', 0.12 * i, 6, note, 0.55);
        play('keys', 10 + 0.12 * i, 5, note, 0.4);
      });
      play('sub', 0, 7, bass, 0.7);
      play('sub', bar % 2 ? 10 : 11, 4, bar % 4 === 3 ? bass + 7 : bass, 0.55);
      [0, 7, 10].forEach((step, i) => play('kick', step, 1, 36, i === 1 ? 0.35 : 0.6));
      [4, 12].forEach((step) => play('rim', step, 1, 60, 0.9));
      for (let step = 0; step < 16; step += 2) play('hat', step, 0.4, 60, step % 4 ? 0.8 : 0.4);
    },
  },
  /** The seaside in the summer of 1985. */
  seaside: {
    level: 0.68,
    tempo: [108, 116],
    beats: 4,
    swing: 0,
    songs: [
      ['Am', 'F', 'C', 'G'],
      ['F', 'G', 'Em', 'Am'],
      ['Dm', 'Am', 'F', 'G'],
    ],
    melody: {
      voice: 'glass',
      rhythms: [
        [0, 6, 12],
        [0, 4, 6, 8, 12],
        [2, 6, 8, 14],
        [0, 8],
      ],
      loudness: 0.8,
      low: 72,
    },
    arrange({ play, bass, upper }) {
      const climb = [...upper, upper[0] + 12, ...upper.slice(1).reverse()];
      for (let step = 0; step < 16; step++) {
        play('pluck', step, 1.4, climb[step % climb.length] + 12, step % 4 ? 0.5 : 0.8);
        if (step % 2 === 0) play('pulse', step, 1.5, bass + (step % 4 ? 12 : 0), 0.85);
        if (step % 4 === 2) play('hat', step, 0.6, 60, 1);
      }
      upper.forEach((note) => play('strings', 0, 16.5, note, 0.7));
      [0, 4, 8, 12].forEach((step) => play('kick', step, 1, 36, 1));
      [4, 12].forEach((step) => play('clap', step, 1, 60, 1));
    },
  },
  /** A music box that somebody has just wound up. */
  lullaby: {
    level: 0.95,
    tempo: [84, 94],
    beats: 3,
    swing: 0,
    songs: [
      ['C', 'Em', 'F', 'G'],
      ['Am', 'Em', 'F', 'C'],
      ['F', 'C', 'Dm', 'G'],
    ],
    melody: { voice: 'box', rhythms: [[0, 8], [0, 4, 8], [0, 4, 6, 8], [0]], loudness: 1, low: 76 },
    arrange({ play, bass, upper }) {
      play('sub', 0, 11, bass, 0.7);
      [upper[0], upper[1], upper[2]].forEach((note, i) => play('box', i * 4, 6, note + 12, i ? 0.42 : 0.55));
      upper.forEach((note) => play('strings', 0, 12.5, note, 0.9));
    },
  },
  /** Hardly a song at all: something that breathes. */
  drift: {
    level: 0.8,
    tempo: [58, 64],
    beats: 4,
    swing: 0,
    songs: [
      ['Fadd9', 'Am9', 'Csus', 'G'],
      ['Csus', 'Fadd9', 'Am9', 'Em7'],
    ],
    melody: { voice: 'glass', rhythms: [[2, 10], [6], [0, 6, 12], [4, 8]], loudness: 0.6, low: 72 },
    arrange({ play, bass, upper }) {
      play('sub', 0, 16, bass, 0.9);
      upper.forEach((note, i) => {
        play('strings', i, 18 - i, note, 1.3);
        play('keys', 4 + i * 2, 9, note + 12, 0.35);
      });
    },
  },
};
export const SONGS = Object.freeze(Object.keys(STYLES));

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const STEPS_IN_A_BEAT = 4;

const pick = (list, random) => list[Math.floor(random() * list.length)];
const closest = (notes, place) =>
  notes.reduce((best, note) => (Math.abs(note - place) < Math.abs(best - place) ? note : best));

/** Notes that can be sung from `low` up, all of them or only those of a chord. */
const singable = (low, isAllowed) =>
  Array.from({ length: 15 }, (_, i) => low + i).filter((note) => isAllowed(note % 12));

/**
 * One idea of two bars, sung again and again over the chords: on the beat it rests on a note of
 * the chord, in between it walks along the scale.
 */
function inventMelody({ rhythms, low }, random) {
  const idea = [pick(rhythms, random), pick(rhythms, random)].map((rhythm) =>
    rhythm.map((step) => ({ step, height: random() * 14 })),
  );
  const ending = pick(rhythms, random).map((step) => ({ step, height: random() * 9 }));
  return (bar, upper) => {
    const shape = bar % 4 === 3 ? ending : idea[bar % 2];
    const resting = singable(low, (tone) => upper.some((note) => note % 12 === tone));
    const passing = singable(low, (tone) => SCALE.includes(tone));
    return shape.map(({ step, height }) => ({
      step,
      note: closest(step % 4 ? passing : resting, low + height),
    }));
  };
}

/**
 * @param {number} seconds at least this long
 * @param {() => number} random
 * @param {string} [id] style of the song, one of SONGS
 * @returns {Song}
 */
export function composeTape(seconds, random, id = pick(SONGS, random)) {
  const { level, tempo, beats, swing, songs, melody, arrange } = STYLES[id];
  const step = 60 / (tempo[0] + random() * (tempo[1] - tempo[0])) / STEPS_IN_A_BEAT;
  const steps = beats * STEPS_IN_A_BEAT;
  const key = Math.floor(random() * 6) - 3;
  const chords = pick(songs, random);
  const sing = inventMelody(melody, random);
  const bars = Math.ceil(seconds / (steps * step));
  const notes = [];
  for (let bar = 0; bar < bars; bar++) {
    const [bass, ...upper] = CHORDS[chords[bar % chords.length]];
    const play = (voice, at, length, note, loudness) => {
      const isLate = Math.floor(at) % 4 === 2;
      notes.push({
        voice,
        at: (bar * steps + at + (isLate ? swing * STEPS_IN_A_BEAT : 0)) * step,
        seconds: length * step,
        note: note + key,
        loudness: loudness * (0.92 + random() * 0.16),
      });
    };
    arrange({ play, bass, upper, bar });
    // The song has to begin before somebody sings on it.
    if (!bar) continue;
    const sung = sing(bar, upper);
    sung.forEach(({ step: at, note }, i) =>
      play(melody.voice, at, Math.max(1.5, (sung[i + 1]?.step ?? steps) - at), note, melody.loudness),
    );
  }
  return { id, level, notes };
}
