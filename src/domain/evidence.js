/** The eight pieces of evidence. Their texts are in the catalogue, under `evidence.<id>`. */

/** What `sinks` is at the bottom of the basin when the water is gone. See `hiding-places.js`. */
export const EVIDENCE = Object.freeze([
  {
    id: 'timecard',
    round: 1,
    room: 1,
  },
  {
    id: 'polaroid',
    round: 1,
    room: 2,
  },
  {
    id: 'ordinance',
    round: 2,
    room: 3,
  },
  {
    id: 'tape',
    round: 2,
    room: 4,
  },
  {
    id: 'nametag',
    round: 3,
    room: 1,
  },
  {
    id: 'watch',
    round: 3,
    room: 3,
    sinks: true,
  },
  {
    id: 'notice',
    round: 4,
    room: 2,
  },
  {
    id: 'key',
    round: 4,
    room: 4,
  },
]);

export class EvidenceBook {
  #found;
  /** Room and round of each piece tonight. */
  layout = EVIDENCE;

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
    return this.layout.some((item, i) => item.room === room && item.round <= round && !this.has(i));
  }

  isLyingAround(index, round) {
    return this.layout[index].round <= round && !this.has(index);
  }
}
