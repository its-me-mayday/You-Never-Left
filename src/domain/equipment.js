/** What the caretaker carries, and how much of it is left. */

export const SIPS = 3;
export const SIP_RELIEF = 0.38;
/** The tape plays for a while, then the batteries have to rest. */
export const TAPE_SECONDS = 14;
export const TAPE_RELIEF = 0.32;
const RECHARGE_SECONDS = 75;

export class Equipment {
  /** @param {number} [sips] */
  constructor(sips = SIPS) {
    this.sips = sips;
    this.battery = 1;
    this.isPlaying = false;
  }

  refill() {
    this.sips = SIPS;
  }

  /** @returns {number} how much anxiety goes away */
  sip() {
    if (!this.sips) return 0;
    this.sips--;
    return SIP_RELIEF;
  }

  /** @returns {boolean} whether the tape has started */
  play() {
    if (this.isPlaying || this.battery < 1) return false;
    this.isPlaying = true;
    return true;
  }

  stop() {
    this.isPlaying = false;
  }

  /** @returns {number} how much anxiety goes away in this time */
  update(dt) {
    if (!this.isPlaying) {
      this.battery = Math.min(1, this.battery + dt / RECHARGE_SECONDS);
      return 0;
    }
    this.battery = Math.max(0, this.battery - dt / TAPE_SECONDS);
    if (!this.battery) this.stop();
    return (TAPE_RELIEF * dt) / TAPE_SECONDS;
  }
}
