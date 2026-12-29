/** The first minutes: someone welds the door while the caretaker is still inside. */
import { slam } from '../audio/sounds.js';
import { setMood, startAudio } from '../audio/synth.js';
import { $, isTouch } from '../core/dom.js';
import { after, game, player } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { HIDING_PLACES } from '../domain/hiding-places.js';
import { roundCard } from '../domain/rounds.js';
import { favouriteKind } from '../domain/search-habits.js';
import { effects } from '../render/post.js';
import { hideCard, showCard } from '../ui/card.js';
import { startDialogue } from '../ui/dialogue.js';
import { fadeToBlack, say } from '../ui/messages.js';
import { enterFullscreen, lockPointer } from '../ui/pointer.js';
import { goToTitle } from '../ui/title.js';
import { rooms } from '../world/building.js';
import { nightName } from './night-name.js';
import {
  evidenceBook,
  hiding,
  loadNight,
  saveEvidence,
  saveNight,
  searches,
  setTonight,
  tonight,
} from './progress.js';
import { beginRound } from './rounds.js';

const INTRO = ['intro.lastNight', 'intro.lastRound'];
const STUCK = ['intro.stuck', 'intro.shout', 'intro.nobodyKnows', 'intro.anotherWay'];
const START = { x: -1.5, y: 0, yaw: 0, pitch: 0, room: ROOM.LOBBY };

/** @param {ReturnType<typeof loadNight>} night a saved night, or null for one that begins now */
function startGame(night) {
  startAudio();
  if (!isTouch) enterFullscreen();
  lockPointer();
  $('home').hidden = $('end').hidden = $('nights').hidden = true;
  $('menuB').hidden = $('dot').hidden = false;
  Object.assign(player, START, { z: 5.8 });
  Object.assign(game, {
    phase: 'walk',
    totals: night?.totals ?? null,
    recordings: night?.recordings ?? {},
    repeats: night?.repeats ?? 0,
  });
  game.anxiety = 0;
  fadeToBlack(1);
  setMood(1);
  if (night) resumeNight(night);
  else {
    evidenceBook.reset();
    searches.beginNight();
    hiding.renew();
    saveEvidence();
    saveNight(null);
    if (tonight.plan) beginAnotherNight();
    else startDialogue(INTRO, beginAtSealedDoor);
  }
}

function startStory() {
  setTonight('story');
  startGame(null);
}

/** @param {'next' | 'daily' | 'friend'} kind */
export function startNight(kind, seed) {
  setTonight(kind, seed);
  startGame(null);
}

/** Nobody welds the door again: it has been shut for years. */
function beginAnotherNight() {
  const { rule, order } = tonight.plan;
  const habit = tonight.kind === 'next' && favouriteKind(searches.weights, HIDING_PLACES);
  const learned = habit ? [`night.learned.${habit}`] : [];
  startDialogue([nightName(), 'night.someone', `night.rule.${rule}`, ...learned], () => {
    game.mode = 'held';
    rooms[0].weld.visible = true;
    showCard({ title: 'round.title1', text: `night.card${order[0]}` });
    after(3.6, () => {
      hideCard();
      beginRound(1);
      fadeToBlack(0, 900);
      game.mode = 'play';
      lockPointer();
    });
  });
}

function resumeNight({ round }) {
  game.mode = 'play';
  rooms[0].weld.visible = true;
  beginRound(round);
  fadeToBlack(0, 1800);
}

function beginAtSealedDoor() {
  beginRound(1, true);
  game.timers.clear();
  game.phase = 'sealed';
  game.sealedTime = 0;
  player.yaw = 0;
  player.z = 4.3;
  after(2.2, () => say('intro.noise', 3, false));
  after(9.4, () => say('intro.welded', 4, false));
  fadeToBlack(0, 1800);
  lockPointer();
}

export function tryLockedDoor() {
  game.phase = 'walk';
  for (const seconds of [0, 0.28, 0.62]) {
    after(seconds, () => {
      slam(0.8);
      effects.warp = 0.25;
    });
  }
  game.mode = 'held';
  after(1.3, () => startDialogue(STUCK, beginFirstRound));
}

function beginFirstRound() {
  game.mode = 'held';
  fadeToBlack(1, 500);
  after(0.6, () => showCard(roundCard(1)));
  after(4.4, () => {
    hideCard();
    Object.assign(player, START, { z: 5.4 });
    beginRound(1, true);
    fadeToBlack(0, 900);
    game.mode = 'play';
  });
}

$('start').onclick = startStory;
$('again').onclick = startStory;
$('resume').onclick = () => {
  const night = loadNight();
  setTonight(night.kind ?? 'story', night.seed);
  startGame(night);
};
$('titolo').onclick = goToTitle;
