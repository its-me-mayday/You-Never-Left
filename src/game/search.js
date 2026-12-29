/** Looking for evidence: opening things, and what is found inside when there is nothing. */
import { clack, creak, spatial, sting } from '../audio/sounds.js';
import { hiss } from '../audio/synth.js';
import { random } from '../core/random.js';
import { game, player, view, worry } from '../core/state.js';
import { SHOCK, SURREAL_LEVEL } from '../domain/anxiety.js';
import { ROOM } from '../domain/building.js';
import { EVIDENCE } from '../domain/evidence.js';
import { gazeAlignment } from '../domain/gaze.js';
import { HIDING_PLACES } from '../domain/hiding-places.js';
import { DRAINED_ROUND, LAST_ROUND } from '../domain/rounds.js';
import { ShuffleBag } from '../domain/shuffle-bag.js';
import { isReacting } from '../interactions/kit.js';
import { startleFrom } from '../interactions/startle.js';
import { say } from '../ui/messages.js';
import { stashes } from '../world/stashes.js';
import { evidenceBook, hiding, searches } from './progress.js';
import { distanceTo } from './situation.js';

const REACH = 1.75;
const TOLERANCE = 0.86;
const LABELS = {
  locker: 'openLocker',
  chest: 'openChest',
  cabinet: 'openCabinet',
  drain: 'liftGrate',
  towel: 'moveTowel',
};
const STARTLE_CHANCE = 0.45;

const nothing = new ShuffleBag([1, 2, 3, 4, 5, 6], { random });

const isPoolDrained = () => game.round === DRAINED_ROUND && game.lightsDone < ROOM.POOL;

/** Where a piece of evidence is right now, as an index into HIDING_PLACES. */
export const placeOf = (evidence) =>
  (isPoolDrained() ? hiding.current.basin[evidence] : null) ?? hiding.current.dry[evidence];

export const evidenceAt = (evidence) => HIDING_PLACES[placeOf(evidence)].at;

/** It can be seen only once what hides it is open. */
export function isUncovered(evidence) {
  // While the water comes back, what was on the bottom is on its way to the edge.
  if (evidenceBook.layout[evidence].sinks && view.underwater) return false;
  return stashes[placeOf(evidence)].isOpen();
}

const isWithinReach = ({ room, isInBasin, at: [x, , z] }) =>
  room === player.room && Boolean(isInBasin) === player.y < -1.5 && distanceTo(x, z) < REACH;

/** What the player is looking at that can still be opened. */
export function findStash() {
  if (game.round >= LAST_ROUND) return null;
  let best = null;
  let bestAlignment = TOLERANCE;
  HIDING_PLACES.forEach((place, index) => {
    if (!isWithinReach(place) || stashes[index].isTouched()) return;
    const [x, y, z] = place.at;
    const height = place.kind === 'locker' ? y + 0.75 : y;
    const alignment = gazeAlignment(player, x, height, z);
    if (alignment <= bestAlignment) return;
    bestAlignment = alignment;
    best = { index, label: LABELS[place.kind] };
  });
  return best;
}

export function openStash(index) {
  const place = HIDING_PLACES[index];
  const [x, , z] = place.at;
  searches.add(index);
  stashes[index].open();
  if (place.kind === 'towel') hiss(900, 0.8, 0.25, 0.2, 0, 0.3);
  else {
    clack(0.4);
    creak(spatial(x, z).pan);
  }
  const isHere = EVIDENCE.some((_, i) => evidenceBook.isLyingAround(i, game.step) && placeOf(i) === index);
  if (isHere) return;
  worry(SHOCK.empty);
  if (!game.isSheltered && game.anxiety > SURREAL_LEVEL && random() < STARTLE_CHANCE && !isReacting()) {
    startleFrom(place);
    sting(0.4);
    worry(SHOCK.touched);
    say('search.someone', 3);
  } else say(`search.nothing${nothing.draw()}`, 2, false);
}
