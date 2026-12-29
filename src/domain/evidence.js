/** The eight pieces of evidence. Their texts are in the catalogue, under `evidence.<id>`. */

/** `drainedAt` items lie in the empty basin; elsewhere in time they are found at `at`. */
export const EVIDENCE = Object.freeze([
  {
    id: 'timecard',
    round: 1,
    room: 1,
    at: [-8.5, 0.5, 5.4],
  },
  {
    id: 'polaroid',
    round: 1,
    room: 2,
    at: [-8.8, 0.47, -3.1],
  },
  {
    id: 'ordinance',
    round: 2,
    room: 3,
    at: [-5.6, 1.78, -12.2],
  },
  {
    id: 'tape',
    round: 2,
    room: 4,
    at: [6.6, 1.73, 0.42],
  },
  {
    id: 'nametag',
    round: 3,
    room: 1,
    at: [-7, 0.02, 1.3],
  },
  {
    id: 'watch',
    round: 3,
    room: 3,
    at: [12.3, 0.02, -9],
    drainedAt: [9.2, -2.18, -12.6],
  },
  {
    id: 'notice',
    round: 4,
    room: 2,
    at: [-8.7, 0.02, -8.4],
  },
  {
    id: 'key',
    round: 4,
    room: 4,
    at: [11.8, 0.27, 5.64],
  },
]);

export class EvidenceBook {
  #found;

  /** @param {Iterable<number>} [found] indexes into EVIDENCE */
  constructor(found = []) {
    this.#found = new Set(found);
  }

  get count() {
    return this.#found.size;
  }

  get missing() {
    return EVIDENCE.length - this.#found.size;
  }

  get isComplete() {
    return this.missing === 0;
  }

  has(index) {
    return this.#found.has(index);
  }

  collect(index) {
    if (!EVIDENCE[index]) throw new RangeError(`Unknown evidence: ${index}`);
    this.#found.add(index);
  }

  reset() {
    this.#found.clear();
  }

  toJSON() {
    return [...this.#found];
  }

  /** Something that can already be found in `room` is still there. */
  isMissingIn(room, round) {
    return EVIDENCE.some((item, i) => item.room === room && item.round <= round && !this.has(i));
  }

  isLyingAround(index, round) {
    return EVIDENCE[index].round <= round && !this.has(index);
  }
}

/** Where an item lies right now: in the drained basin, or where the water left it. */
export const evidencePosition = (item, isDrained) => (isDrained && item.drainedAt) || item.at;
