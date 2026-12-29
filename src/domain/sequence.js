/**
 * Plays a list of steps one after the other. A step is
 * [seconds, onEnter(), onUpdate(elapsed, dt)]; the last one is followed by `onEnd`.
 */
export class Sequence {
  #steps;
  #onStep;
  #onEnd;
  #index = -1;
  #elapsed = 0;

  constructor(steps, { onStep = () => {}, onEnd = () => {} } = {}) {
    this.#steps = steps;
    this.#onStep = onStep;
    this.#onEnd = onEnd;
  }

  get index() {
    return this.#index;
  }

  get elapsed() {
    return this.#elapsed;
  }

  get isRunning() {
    return this.#index >= 0 && this.#index < this.#steps.length;
  }

  start() {
    this.#advance();
  }

  update(dt) {
    if (!this.isRunning) return;
    this.#elapsed += dt;
    const [duration, , onUpdate] = this.#steps[this.#index];
    onUpdate(this.#elapsed, dt);
    if (this.#elapsed >= duration) this.#advance();
  }

  #advance() {
    this.#index++;
    this.#elapsed = 0;
    if (!this.isRunning) {
      this.#onEnd();
      return;
    }
    this.#onStep(this.#index);
    this.#steps[this.#index][1]();
  }
}
