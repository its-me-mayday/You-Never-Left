/**
 * The state that more than one module changes. Rules live in `domain/`; what a single module
 * owns stays in that module.
 */
import { changeAnxiety } from '../domain/anxiety.js';
import { Habits } from '../domain/habits.js';
import { ModeMachine } from '../domain/mode-machine.js';
import { Recorder } from '../domain/replay.js';
import { Scheduler } from '../domain/scheduler.js';

const modes = new ModeMachine((from, to) => {
  const message = `Unexpected mode change: ${from} -> ${to}`;
  if (globalThis.__STRICT__) throw new Error(message);
  console.warn(message);
});

/** The night. */
export const game = {
  get mode() {
    return modes.current;
  },
  set mode(mode) {
    modes.changeTo(mode);
  },
  /** What is going on: 'walk', 'sealed', 'ring', 'booth', 'seat', 'ringForDouble', 'dial' or ''. */
  phase: '',
  /** How far the night is, from 1 to 5. */
  step: 1,
  /** What this round is like, see `domain/rounds.js`. In the first night it is the same as `step`. */
  round: 1,
  /** Lights dealt with in this round; also the number of the last finished room. */
  lightsDone: 0,
  time: 0,
  roomTime: 0,
  timers: new Scheduler(),
  /** Script of the current room, see `round-scenes.js`. */
  scene: null,
  /** Wanted light of each room, 0 or 1, and how bright it is right now. */
  lit: [1, 1, 1, 1, 1],
  glow: [1, 1, 1, 1, 1],
  /** From 0 to 1, see `domain/anxiety.js`. */
  anxiety: 0,
  /** With the headphones on: nothing moves, nobody comes closer. */
  isSheltered: false,
  roomRepeats: 0,
  repeats: 0,
  fear: 0,
  fearTarget: 0,
  recorder: new Recorder(),
  recordings: {},
  habits: new Habits(),
  totals: null,
  /** Where the player has been in the last seconds; reflections and shadows can lag behind. */
  trail: [],
  stepDistance: 0,
  echoSteps: 0,
  ringIn: 0,
  /** Seconds since the door started being welded. */
  sealedTime: 0,
  /** Underwater, the player can look but not move. */
  isPinned: false,
  turning: null,
  /** What the action button does now. */
  action: null,
  actionLabel: '',
  sayLeft: 0,
  lineLeft: 0,
  lineMinimum: 0,
  openEvidence: -1,
  readDelay: 0,
  /** Round shown by the posters that change. */
  paintedRound: 1,
};

/** @param {number} seconds of game time */
export const after = (seconds, callback) => game.timers.after(seconds, callback);

/** Adds to the anxiety of the player, or takes away from it. */
export const worry = (change) => (game.anxiety = changeAnxiety(game.anxiety, change));

export const player = {
  x: -1.5,
  y: 0,
  z: 5.8,
  yaw: 0,
  pitch: 0,
  speed: 0,
  bob: 0,
  /** Metres per second along x and z. */
  velocity: [0, 0],
  room: 0,
  lastDoor: -1,
};

/** What the player is asking for with the on-screen stick. */
export const input = { stickId: null, moveX: 0, moveY: 0 };

/** What the picture and the sound need to know. */
export const view = {
  clock: 0,
  keyRoom: 0,
  keyLevel: 1,
  flicker: 1,
  flickerLeft: 0,
  brightness: 0,
  /** How much the room leans, in radians. */
  tilt: 0,
  underwater: 0,
  /** How much is left in the torch. */
  torch: 1,
  reflectionLag: 0,
  watchersOnShore: false,
  mirrorTurnsBack: false,
  noReflection: false,
  reflectionIsFree: false,
  blinkIn: 2,
  noteIn: 1,
  noteIndex: 0,
  dripIn: 2,
  heartIn: 0,
  shepardIn: 0,
};

export const isMode = (...wanted) => modes.is(...wanted);
