/** Watches how the player behaves, so that the voice on the phone can tell them. */
const STOP_AFTER = 2.2;
const GLANCE_WINDOW = 1.4;
const TURN_AROUND = 2.3;
const TURN_COOLDOWN = 2.5;
const MAX_STOPS = 60;

/** A stop is [x, z, room, seconds]. */
export class Habits {
  duration = 0;
  still = 0;
  lookBacks = 0;
  watching = 0;
  stops = [];
  #standing = 0;
  #stop = null;
  #headings = [];
  #cooldown = 0;

  get standingFor() {
    return this.#standing;
  }

  observe(dt, { time, x, z, yaw, room, moved, isWatchingSomeone }) {
    if (moved < 0.002) this.#stand(dt, x, z, room);
    else this.#walk();
    this.#look(dt, time, yaw);
    if (isWatchingSomeone) this.watching += dt;
  }

  #stand(dt, x, z, room) {
    this.#standing += dt;
    this.still += dt;
    if (this.#standing <= STOP_AFTER) return;
    if (!this.#stop) {
      this.#stop = [x, z, room, 0];
      this.stops.push(this.#stop);
    }
    this.#stop[3] = this.#standing;
  }

  #walk() {
    this.#standing = 0;
    this.#stop = null;
  }

  #look(dt, time, yaw) {
    this.#headings.push([time, yaw]);
    while (this.#headings[0][0] < time - GLANCE_WINDOW) this.#headings.shift();
    this.#cooldown -= dt;
    if (this.#cooldown < 0 && Math.abs(yaw - this.#headings[0][1]) > TURN_AROUND) {
      this.lookBacks++;
      this.#cooldown = TURN_COOLDOWN;
    }
  }
}

export const emptyTotals = () => ({ duration: 0, still: 0, lookBacks: 0, watching: 0, stops: [] });

/** Adds one round to the totals of the night. */
export function addToTotals(totals, round) {
  return {
    duration: totals.duration + round.duration,
    still: totals.still + round.still,
    lookBacks: totals.lookBacks + round.lookBacks,
    watching: totals.watching + round.watching,
    stops: [...totals.stops, ...round.stops].slice(-MAX_STOPS),
  };
}

export const longestStop = (stops) =>
  stops.reduce((best, stop) => (!best || stop[3] > best[3] ? stop : best), null);

export const longestStopsIn = (stops, room) =>
  stops.filter((stop) => stop[2] === room).sort((a, b) => b[3] - a[3]);
