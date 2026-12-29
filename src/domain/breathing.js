/**
 * Breathing to calm down: hold to breathe in, let go to breathe out. It costs nothing, but it
 * takes time, and one has to stand still.
 */

const SECONDS_IN = 3.2;
const SECONDS_OUT = 4.2;
/** Holding a full breath for longer than this ends in a cough. */
const SECONDS_HELD = 3;
export const BREATH_RELIEF = 0.15;
/** Less air than this is not a breath. */
const SHALLOW = 0.35;

export const Phase = Object.freeze({ REST: 'rest', IN: 'in', FULL: 'full', OUT: 'out' });

export class Breathing {
  /** @type {'rest' | 'in' | 'full' | 'out'} */
  phase = Phase.REST;
  /** Air in the lungs, from 0 to 1. */
  air = 0;
  /** Good breaths in a row. */
  streak = 0;
  #heldFor = 0;
  #depth = 0;

  get isActive() {
    return this.phase !== Phase.REST;
  }

  stop() {
    this.phase = Phase.REST;
    this.air = 0;
    this.streak = 0;
    this.#heldFor = 0;
  }

  /**
   * @param {number} dt
   * @param {boolean} isHeld whether the player is asking to breathe in
   * @returns {{ relief: number, event: string | null }} the event is 'in', 'out', 'done' or 'cough'
   */
  update(dt, isHeld) {
    if (this.phase === Phase.REST) return isHeld ? this.#begin() : { relief: 0, event: null };
    if (this.phase === Phase.OUT) return this.#breatheOut(dt, isHeld);
    return isHeld ? this.#breatheIn(dt) : this.#letGo();
  }

  #begin() {
    this.phase = Phase.IN;
    this.#heldFor = 0;
    return { relief: 0, event: 'in' };
  }

  #breatheIn(dt) {
    this.air = Math.min(1, this.air + dt / SECONDS_IN);
    if (this.air < 1) return { relief: 0, event: null };
    this.phase = Phase.FULL;
    this.#heldFor += dt;
    if (this.#heldFor < SECONDS_HELD) return { relief: 0, event: null };
    this.stop();
    return { relief: 0, event: 'cough' };
  }

  #letGo() {
    this.phase = Phase.OUT;
    this.#depth = this.air;
    return { relief: 0, event: 'out' };
  }

  #breatheOut(dt, isHeld) {
    this.air = Math.max(0, this.air - dt / SECONDS_OUT);
    const relief =
      this.#depth < SHALLOW ? 0 : (BREATH_RELIEF * this.#depth ** 2 * dt) / (SECONDS_OUT * this.#depth);
    if (this.air > 0) return { relief, event: null };
    const isGood = this.#depth > 0.9;
    if (isGood) this.streak++;
    else this.streak = 0;
    this.phase = Phase.REST;
    // Already asking for the next one: no pause in between.
    if (isHeld) this.#begin();
    return { relief, event: isGood ? 'done' : null };
  }
}
