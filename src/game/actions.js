/**
 * What the action button offers. Each rule looks at the scene and returns a label and a
 * function, or null; the first one that has something to offer wins.
 */
import { hideDouble } from '../actors/double.js';
import { clack } from '../audio/sounds.js';
import { random } from '../core/random.js';
import { game, player, worry } from '../core/state.js';
import { SHOCK } from '../domain/anxiety.js';
import { ROOM } from '../domain/building.js';
import { HIDING_PLACES } from '../domain/hiding-places.js';
import { nightCall } from '../domain/night-calls.js';
import { phoneDialogue } from '../domain/phone-dialogue.js';
import { DARK_ROUND, DRAINED_ROUND, LAST_ROUND } from '../domain/rounds.js';
import { reachFor } from '../hands/first-person.js';
import { isReacting } from '../interactions/kit.js';
import { answerFromInside, knockOnGlass } from '../interactions/knock.js';
import { pullSwitch } from '../interactions/pull-switch.js';
import { REACTIONS } from '../interactions/reactions.js';
import { answerPhone } from '../phone/phone-call.js';
import { say } from '../ui/messages.js';
import { buyDrink } from '../vending/machine.js';
import { switches } from '../world/switches.js';
import { leaveBuilding, sitInBooth } from './endings.js';
import { collectEvidence, isEvidenceVisible } from './evidence-search.js';
import { findExaminable } from './examinables.js';
import { tryLockedDoor } from './opening.js';
import { evidenceBook, lostSelves, memory, tonight } from './progress.js';
import { endRound } from './rounds.js';
import { evidenceAt, findStash, openStash } from './search.js';
import { canSee, distanceTo, isDoubleAhead } from './situation.js';

const offer = (label, run) => ({ label: `action.${label}`, run });

function pickUpEvidence() {
  const index = evidenceBook.layout.findIndex((item, i) => {
    if (item.room !== player.room || !isEvidenceVisible(i)) return false;
    const [x, y, z] = evidenceAt(i);
    return distanceTo(x, z) < 1.75 && Math.abs(y - player.y) < 2.1 && canSee(x, y, z, 0.6);
  });
  return index < 0 ? null : offer('pickUp', () => collectEvidence(index));
}

const tryStreetDoor = () =>
  game.phase === 'sealed' &&
  game.sealedTime > 4 &&
  distanceTo(-1.5, 6.8) < 1.6 &&
  canSee(-1.5, 1.3, 6.8, 0.5) &&
  offer('tryDoor', tryLockedDoor);

const unlockStreetDoor = () =>
  game.phase === 'booth' && distanceTo(-1.5, 6.8) < 1.5 && offer('useKey', leaveBuilding);

const answer = () =>
  game.phase === 'ring' &&
  player.room === ROOM.LOBBY &&
  distanceTo(-1.6, 0.2) < 1.9 &&
  offer('answer', () => {
    const { habits, step } = game;
    const call = tonight.plan
      ? nightCall(step, { person: tonight.plan.person, habits, random })
      : phoneDialogue(step, { habits, greeting: memory.greeting, lostSelves: lostSelves.count });
    answerPhone(call, endRound);
  });

const stayInBooth = () =>
  game.phase === 'booth' && !tonight.plan && distanceTo(3.2, 2.9) < 1.7 && offer('stayInBooth', sitInBooth);

function useSwitch() {
  const { room } = player;
  if (room === ROOM.LOBBY || room !== game.lightsDone + 1 || isDoubleAhead()) return null;
  const { x, y, z } = switches[room].g.position;
  const isOutOfReach = room === ROOM.POOL && game.round === DRAINED_ROUND && player.y >= -1.5;
  if (distanceTo(x, z) >= 1.6 || isOutOfReach || !canSee(x, y, z, 0.8)) return null;
  return offer(game.round === DARK_ROUND ? 'lightOn' : 'lightOff', () => {
    hideDouble();
    pullSwitch(room);
  });
}

function search() {
  if (game.isPinned) return null;
  const found = findStash();
  if (!found) return null;
  return offer(found.label, () => {
    reachFor(HIDING_PLACES[found.index].at);
    openStash(found.index);
  });
}

const getDrink = () =>
  game.phase === 'walk' &&
  game.round < LAST_ROUND &&
  player.room === ROOM.LOBBY &&
  game.time > 1.6 &&
  distanceTo(-2.7, 2.02) < 1.1 &&
  canSee(-3.12, 1.1, 2.02, 0.72) &&
  offer('buyDrink', buyDrink);

function examine() {
  if (game.sayLeft >= 1.2 || game.isPinned) return null;
  const found = findExaminable();
  if (!found) return null;
  return offer(found.label, () => {
    clack(0.12);
    say(found.text, 4, false);
    if (found.label === 'knock' && !isReacting()) {
      if (found.reaction) worry(SHOCK.touched);
      knockOnGlass(found.reaction ? answerFromInside : () => {});
      return;
    }
    reachFor(found.at);
    if (!found.reaction || isReacting()) return;
    worry(SHOCK.touched);
    REACTIONS[found.reaction]();
  });
}

const RULES = [
  pickUpEvidence,
  tryStreetDoor,
  unlockStreetDoor,
  answer,
  stayInBooth,
  useSwitch,
  search,
  getDrink,
  examine,
];

export function findAction() {
  for (const rule of RULES) {
    const action = rule();
    if (action) return action;
  }
  return null;
}
