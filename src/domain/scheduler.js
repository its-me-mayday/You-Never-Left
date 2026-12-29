/**
 * Game-time timers. They advance only when the game does, so pausing needs no bookkeeping.
 * A callback may schedule more work or clear everything, including timers due in the same step.
 */
export class Scheduler {
  #timers = [];

  get size() {
    return this.#timers.length;
  }

  after(seconds, callback) {
    this.#timers.push({ left: seconds, callback });
  }

  clear() {
    this.#timers = [];
  }

  update(dt) {
    for (const timer of this.#timers) timer.left -= dt;
    // What a callback schedules waits for the next step.
    for (const timer of this.#timers.filter(({ left }) => left <= 0)) {
      const index = this.#timers.indexOf(timer);
      if (index < 0) continue;
      this.#timers.splice(index, 1);
      timer.callback();
    }
  }
}
