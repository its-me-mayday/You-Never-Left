import { shuffle } from './rng.js';

/**
 * Draws every item once, in random order, before any item can come back.
 * `remaining` can be saved and restored, so the promise survives a page reload.
 */
export class ShuffleBag {
  #items;
  #random;
  #remaining;

  constructor(items, { random = Math.random, remaining = [] } = {}) {
    if (!items.length) throw new RangeError('A shuffle bag needs at least one item');
    this.#items = items.slice();
    this.#random = random;
    this.#remaining = remaining.filter((item) => items.includes(item));
  }

  get remaining() {
    return this.#remaining.slice();
  }

  /** @param {(item: any) => boolean} [accept] skips items that cannot happen right now */
  draw(accept = () => true) {
    if (!this.#remaining.some(accept)) this.#remaining = shuffle(this.#items, this.#random);
    const index = this.#remaining.findLastIndex(accept);
    if (index < 0) return undefined;
    return this.#remaining.splice(index, 1)[0];
  }
}
