/** With `?debug` in the address, tests and curious people can drive the game by hand. */
import { playback } from './actors/double.js';
import { double, playerBody } from './actors/human.js';
import { caretaker, figures } from './actors/statues.js';
import { settings } from './core/settings.js';
import { game, input, player, view } from './core/state.js';
import { DISTURBANCES } from './disturbances/catalogue.js';
import { runDisturbance } from './disturbances/director.js';
import { ROOM_PATHS } from './domain/building.js';
import { EVIDENCE } from './domain/evidence.js';
import { HIDING_PLACES } from './domain/hiding-places.js';
import { findAction } from './game/actions.js';
import { breathing } from './game/breath.js';
import { equipment, useItem } from './game/calm.js';
import { closeDocument, collectEvidence } from './game/evidence-search.js';
import { canStandAt, keys } from './game/movement.js';
import { evidenceBook, hiding, lostSelves, memory, tonight } from './game/progress.js';
import { beginRound, enterRoom } from './game/rounds.js';
import { evidenceAt, placeOf } from './game/search.js';
import { handLooksBack, handsInView, hideFromMirrors } from './hands/first-person.js';
import { translator } from './i18n/index.js';
import { isReacting } from './interactions/kit.js';
import { TWISTS, forceTwist, pullSwitch } from './interactions/pull-switch.js';
import { REACTIONS } from './interactions/reactions.js';
import { phoneCall } from './phone/phone-call.js';
import { drawFrame } from './render/draw.js';
import { effects } from './render/post.js';
import { camera, scene } from './render/renderer.js';
import { SURREAL } from './surreal/director.js';
import { movedDoorPlace } from './surreal/doors.js';
import { pendingQuestion, pickOption, skipLine } from './ui/dialogue.js';
import { forceOutcome } from './vending/machine.js';
import { OUTCOME_IDS } from './vending/outcomes.js';
import { vending } from './vending/steps.js';
import { doors, rooms } from './world/building.js';
import { flipSwitch } from './world/controls.js';
import { stashes } from './world/stashes.js';
import { switches } from './world/switches.js';

export const debug = { isPaused: false };

export function exposeDebug(tick) {
  if (!new URLSearchParams(location.search).has('debug')) return;
  Object.assign(globalThis, {
    neverLeft: {
      debug,
      tick,
      drawFrame,
      game,
      player,
      view,
      input,
      keys,
      doors,
      switches,
      rooms,
      figures,
      double,
      playback,
      vending,
      phoneCall,
      effects,
      evidenceBook,
      lostSelves,
      memory,
      translator,
      findAction,
      canStandAt,
      enterRoom,
      beginRound,
      flipSwitch,
      collectEvidence,
      closeDocument,
      pendingQuestion,
      pickOption,
      skipLine,
      forceOutcome,
      runDisturbance,
      REACTIONS,
      isReacting,
      caretaker,
      TWISTS,
      forceTwist,
      pullSwitch,
      settings,
      stashes,
      placeOf,
      hiding,
      tonight,
      HIDING_PLACES,
      equipment,
      breathing,
      playerBody,
      hideFromMirrors,
      handsInView,
      useItem,
      SURREAL,
      movedDoorPlace,
      handLooksBack,
      evidenceAt,
      camera,
      scene,
      DISTURBANCES,
      OUTCOME_IDS,
      ROOM_PATHS,
      EVIDENCE,
    },
  });
}
