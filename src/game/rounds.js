/** The five rounds: how one begins, how a room begins or starts over, how a round ends. */
import { hideDouble } from '../actors/double.js';
import { shadow } from '../actors/human.js';
import { applyPose, caretaker, clearFigures, placeFigure } from '../actors/statues.js';
import { clack, slam, sting } from '../audio/sounds.js';
import { setMood, setShowerNoise, tone } from '../audio/synth.js';
import { PI } from '../core/random.js';
import { after, game, player, view, worry } from '../core/state.js';
import { scheduleDisturbances } from '../disturbances/director.js';
import { stopDisturbances } from '../disturbances/kit.js';
import { SHOCK } from '../domain/anxiety.js';
import { ENTRANCE_HEADINGS, ROOM, ROOM_PATHS } from '../domain/building.js';
import { SIPS } from '../domain/equipment.js';
import { Habits, addToTotals, emptyTotals } from '../domain/habits.js';
import { headingTo } from '../domain/math.js';
import { themeOf } from '../domain/night-plan.js';
import { Recorder } from '../domain/replay.js';
import { Crossing, repeatLine, resolveCrossing } from '../domain/room-rules.js';
import {
  DARK_ROUND,
  DRAINED_ROUND,
  LAST_ROUND,
  isLightOnAtStart,
  reflectionLag,
  roundCard,
} from '../domain/rounds.js';
import { repaintForRound } from '../graphics/print.js';
import { resetHands } from '../hands/first-person.js';
import { msg } from '../i18n/translator.js';
import { stopKnocking } from '../interactions/knock.js';
import { releaseSwitch } from '../interactions/pull-switch.js';
import { hangUpAtOnce } from '../phone/phone-call.js';
import { effects } from '../render/post.js';
import { returnDoor } from '../surreal/doors.js';
import { clearCopies, returnSwitches } from '../surreal/switches.js';
import { straighten } from '../surreal/tilt.js';
import { hideCard, showCard } from '../ui/card.js';
import { fadeToBlack, glitch, say, setWhiteRound } from '../ui/messages.js';
import { lockPointer } from '../ui/pointer.js';
import { leaveMachine } from '../vending/machine.js';
import { doors, rooms } from '../world/building.js';
import { resetLockers, resetSwitch, setDoor, setWaterLevel, shutDoor } from '../world/controls.js';
import { setPoolSign } from '../world/pool.js';
import { resetStashes } from '../world/stashes.js';
import { switches } from '../world/switches.js';
import { drops, hideFootprints } from '../world/traces.js';
import { equipment, stopListening } from './calm.js';
import { placeLostSelves } from './lost-selves.js';
import { applyRule, hasRule } from './night-rules.js';
import { evidenceBook, lostSelves, memory, saveNight, tonight } from './progress.js';
import { createRoomScene } from './round-scenes.js';
import { resetUnease } from './unease.js';

/** Those who gather in the corners when a room starts over. */
const CORNERS = [
  [],
  [
    [-13.2, 1.2],
    [-5, 1.3],
    [-4.9, 6.2],
  ],
  [
    [-8.7, -0.7],
    [-13.1, -0.8],
    [-8.6, -4.6],
  ],
  [
    [13.2, -8.2],
    [-5, -17.4],
    [12.6, -15.6],
  ],
  [
    [13.4, 4.6],
    [8, 1],
    [4.8, 1.2],
  ],
];
const CORNER_POSES = [1, 2, 4];

/** Where the caretaker in the booth sits, then stands, closer and closer. */
const CARETAKER = [
  { at: [2.32, 0.72], pose: 5 },
  { at: [2.32, 0.72], pose: 5 },
  { at: [1.9, 1.4], pose: 5 },
  { at: [1.5, 1.9], pose: 1 },
  { at: [1.35, 2.2], pose: 0 },
  { at: [2, 1], pose: 0 },
];
/** From the second night on he is already waiting at the window. */
const CARETAKER_WAITING = { at: [1.35, 1.6], pose: 0 };

const isDark = () => game.round === DARK_ROUND;

/** Called when the player walks through a door. */
export function enterRoom(room) {
  const crossing = resolveCrossing({
    to: room,
    lightsDone: game.lightsDone,
    hasLeftEvidence: evidenceBook.isMissingIn(game.lightsDone, game.step),
  });
  if (crossing === Crossing.REPEAT) {
    repeatRoom(game.lightsDone);
    return;
  }
  player.room = room;
  game.roomTime = 0;
  if (crossing === Crossing.NOTHING) return;
  game.roomRepeats = 0;
  clearRoomEvents();
  if (crossing === Crossing.PHONE) ringLobbyPhone();
  else beginRoom(room);
}

function clearRoomEvents() {
  stopDisturbances();
  straighten();
  clearCopies();
  game.timers.clear();
  game.scene = null;
  hideDouble();
  clearFigures();
  drops.on = 0;
  setShowerNoise(0, 0.2);
  view.mirrorTurnsBack = false;
  view.noReflection = false;
}

function ringLobbyPhone() {
  game.phase = 'ring';
  game.ringIn = 1.2;
  game.habits.duration = game.time;
}

function beginRoom(room) {
  game.scene = createRoomScene(game.round, room);
  game.scene.enter?.();
  if (room === ROOM.POOL) placeLostSelves();
  applyRule(room);
  scheduleDisturbances(room, game.roomRepeats);
}

/** The door led back into the same room, because something was left behind. */
function repeatRoom(room) {
  lostSelves.add();
  game.repeats++;
  game.roomRepeats++;
  game.lightsDone = room - 1;
  resetSwitch(room);
  returnSwitches();
  returnDoor();
  game.lit[room] = game.glow[room] = Number(isLightOnAtStart(game.round, room));
  shutDoor(room);
  shutDoor(room - 1);
  const [x, z] = ROOM_PATHS[room][0];
  Object.assign(player, { x, z, y: 0, yaw: ENTRANCE_HEADINGS[room], pitch: 0, room, lastDoor: -1 });
  resetReflections();
  setWaterLevel(game.round);
  fadeToBlack(1);
  slam(1);
  tone(41, 30, 2.4, 0.5, 'sine', 0, 0.8);
  effects.ca = 2.2;
  effects.warp = 1;
  worry(SHOCK.repeat);
  view.keyLevel = 0;
  view.keyRoom = room;
  game.mode = 'held';
  game.roomTime = 0;
  clearRoomEvents();
  beginRoom(room);
  gatherInCorners(room);
  after(0.55, () => {
    fadeToBlack(0, 250);
    game.mode = 'play';
    glitch(0.5, 0.8);
    sting(0.2);
  });
  after(1.5, () => say(repeatLine(game.roomRepeats), 4.5));
}

function gatherInCorners(room) {
  const isCrowded = isDark() || (room === ROOM.POOL && game.round === DRAINED_ROUND);
  if (isCrowded) return;
  CORNERS[room].slice(0, game.roomRepeats).forEach(([x, z], i) => {
    placeFigure(8 + i, x, z, headingTo(x, z, player.x, player.z), 0, 0, CORNER_POSES[i]);
  });
}

function resetReflections() {
  game.trail = [];
  game.isPinned = false;
  shadow.on = 0;
  view.underwater = 0;
  view.watchersOnShore = false;
  view.reflectionIsFree = false;
  view.noReflection = false;
  view.mirrorTurnsBack = false;
}

/** @param {number} step of the night, from 1 to 5 */
export function beginRound(step, isFirst = false) {
  const round = themeOf(tonight.plan, step);
  clearRoomEvents();
  leaveMachine();
  releaseSwitch();
  stopKnocking();
  resetHands();
  resetUnease();
  equipment.refill(hasRule('tea') ? 1 : SIPS);
  stopListening();
  hangUpAtOnce();
  resetReflections();
  Object.assign(game, {
    step,
    round,
    phase: 'walk',
    lightsDone: 0,
    roomRepeats: 0,
    time: 0,
    roomTime: 0,
    habits: new Habits(),
    recorder: new Recorder(),
  });
  player.lastDoor = -1;
  setWhiteRound(round === LAST_ROUND);
  arrangeBuilding(round);
  placeCaretaker(round);
  view.reflectionLag = reflectionLag(round);
  view.torch = 1;
  view.keyRoom = player.room;
  view.keyLevel = 0;
  setMood(round);
  saveNight({ round: step, repeats: game.repeats, recordings: game.recordings, totals: game.totals });
  if (round === LAST_ROUND) beginLastRound();
  else {
    after(1.4, () => setDoor(0, 1));
    after(isFirst ? 1.6 : 0.8, () => say(`round.voice${round}`, 6));
  }
}

function arrangeBuilding(round) {
  repaintForRound(round);
  hideFootprints();
  drops.dir = -1;
  game.lit.forEach((_, room) => {
    game.lit[room] = game.glow[room] = Number(isLightOnAtStart(round, room));
  });
  doors.forEach((_, index) => shutDoor(index));
  resetLockers();
  resetStashes();
  switches.forEach((_, room) => resetSwitch(room));
  returnSwitches();
  returnDoor();
  setWaterLevel(round);
  setPoolSign(round === LAST_ROUND ? null : `sign.pool${round}`);
}

function placeCaretaker(round) {
  const { at, pose } = round === 1 && memory.nights ? CARETAKER_WAITING : CARETAKER[round];
  caretaker.visible = round !== LAST_ROUND;
  caretaker.position.set(at[0], 0, at[1]);
  caretaker.rotation.y = headingTo(...at, -1.5, 4);
  caretaker.head.rotation.y = 0;
  applyPose(caretaker, pose);
  rooms[0].boothDoor.rotation.y = round === LAST_ROUND ? 1.8 : 0;
}

/** The doors open only onto rooms that are finished, so all the evidence has been found. */
function beginLastRound() {
  game.fear = 0;
  game.anxiety = 0;
  game.phase = 'booth';
  rooms[0].weld.visible = false;
  if (tonight.plan) {
    // Whoever was still inside is waiting at the door, and does not turn around.
    placeFigure(0, -0.75, 6.1, PI);
    say(msg('night.atTheDoor', { first: tonight.plan.person.first }), 6);
  } else say('round.doorIsFree', 6);
}

/** @param {number} step */
function cardFor(step) {
  if (!tonight.plan) return roundCard(step);
  const { person } = tonight.plan;
  return step === LAST_ROUND
    ? { title: 'night.lastTitle', text: msg('night.lastCard', { first: person.first }) }
    : { title: `round.title${step}`, text: `night.card${themeOf(tonight.plan, step)}` };
}

/** @param {number} step */
export function goToRound(step) {
  game.mode = 'held';
  fadeToBlack(1);
  slam(0.9);
  after(0.9, () => showCard(cardFor(step)));
  after(4.6, () => {
    hideCard();
    beginRound(step);
    fadeToBlack(0, 500);
    clack(0.8);
    game.mode = 'play';
    glitch(0.6, 0.7);
    lockPointer();
  });
}

export function endRound() {
  game.totals = addToTotals(game.totals ?? emptyTotals(), game.habits);
  game.recordings[game.step] = game.recorder.samples;
  goToRound(game.step + 1);
}
