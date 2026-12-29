/** Finite state machine for the screen the player is on. */

export const Mode = Object.freeze({
  HOME: 'home',
  PLAY: 'play',
  /** An animation has control: the world moves, the player does not. */
  HELD: 'held',
  CALL: 'call',
  /** A piece of evidence is being read. */
  READ: 'doc',
  /** Sitting in the booth: can look, cannot walk. */
  SEAT: 'seat',
  MENU: 'menu',
  END: 'end',
});

const { HOME, PLAY, HELD, CALL, READ, SEAT, MENU, END } = Mode;

/** A dialogue always gives control back, so whatever follows it starts from PLAY. */
const TRANSITIONS = {
  [HOME]: [HOME, PLAY, CALL, MENU],
  [PLAY]: [PLAY, HELD, CALL, READ, SEAT, MENU, END],
  [HELD]: [HELD, PLAY, CALL, SEAT],
  [CALL]: [PLAY],
  [READ]: [PLAY],
  [SEAT]: [CALL, MENU],
  [MENU]: [PLAY, SEAT, HOME],
  [END]: [HOME, CALL],
};

export class ModeMachine {
  #current = HOME;
  #onIllegal;

  /** @param {(from: string, to: string) => void} [onIllegal] may throw to forbid the change; the mode changes otherwise */
  constructor(
    onIllegal = (from, to) => {
      throw new Error(`Illegal mode change: ${from} -> ${to}`);
    },
  ) {
    this.#onIllegal = onIllegal;
  }

  get current() {
    return this.#current;
  }

  canChangeTo(mode) {
    return TRANSITIONS[this.#current].includes(mode);
  }

  changeTo(mode) {
    if (!this.canChangeTo(mode)) this.#onIllegal(this.#current, mode);
    this.#current = mode;
  }

  is(...modes) {
    return modes.includes(this.#current);
  }
}
