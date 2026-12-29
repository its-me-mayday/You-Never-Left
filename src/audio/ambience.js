/** Sounds that nobody makes: the music box, drops, the heartbeat, someone breathing. */
import { random } from '../core/random.js';
import { game, isMode, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { DRAINED_ROUND, LAST_ROUND } from '../domain/rounds.js';
import { breath, drip, shepard, thump } from './sounds.js';
import { audio, setNeonHum, tone } from './synth.js';

/** The music box tune, as MIDI notes; 0 is a rest. */
const TUNE = [
  69, 0, 72, 71, 0, 64, 0, 0, 65, 0, 69, 68, 0, 64, 0, 0, 62, 0, 65, 64, 0, 60, 59, 0, 57, 0, 0, 0, 63, 0, 0,
  0,
];

export function playAmbience(dt) {
  if (audio.context?.state !== 'running') return;
  const isInLobby =
    player.room === ROOM.LOBBY && isMode('play') && game.round < LAST_ROUND && !game.isSheltered;
  if (isMode('home', 'end') || isInLobby) playMusicBox(dt, isInLobby);
  setNeonHum(0.35 * game.glow[player.room] * view.flicker * (game.round === LAST_ROUND ? 0 : 1));
  playDrops(dt);
  playHeart(dt);
  playEndlessFall(dt);
  const isHaunted = isMode('play') && game.round > 1 && game.round < LAST_ROUND && !game.isSheltered;
  if (isHaunted && random() < dt * 0.045) breath(0.09, random() < 0.5 ? -1 : 1);
}

/** In the lobby it slows down and goes flat, round after round. */
function playMusicBox(dt, isInLobby) {
  view.noteIn -= dt;
  if (view.noteIn >= 0) return;
  const note = TUNE[view.noteIndex++ % TUNE.length];
  view.noteIn = 0.42 + (isInLobby ? game.round * 0.05 : 0);
  if (!note) return;
  const flat = isInLobby ? (game.round - 1) * 0.35 : 0;
  const frequency = 440 * 2 ** ((note - 69 - flat) / 12) * (1 + (random() - 0.5) * 0.009);
  const volume = isInLobby ? 0.028 : 0.075;
  tone(frequency, frequency * 0.998, 2.2, volume, 'triangle', 0.15, 1.4);
  tone(frequency * 2.76, frequency * 2.76, 0.35, volume * 0.25, 'sine', 0.15, 1);
  if (view.noteIndex % 8 === 1) tone(frequency / 4, frequency / 4, 3, volume * 1.1, 'triangle', -0.2, 1);
}

function playDrops(dt) {
  view.dripIn -= dt;
  if (view.dripIn >= 0) return;
  const isWetRoom = player.room === ROOM.POOL || player.room === ROOM.SHOWERS;
  view.dripIn = 1 + random() * (isWetRoom ? 3 : 7);
  if (game.round < LAST_ROUND) drip();
}

function playHeart(dt) {
  view.heartIn -= dt;
  if (view.heartIn >= 0) return;
  view.heartIn = 1.15 - game.fear * 0.5;
  if (game.fear > 0.28) thump(game.fear * 0.6);
}

function playEndlessFall(dt) {
  view.shepardIn -= dt;
  if (view.shepardIn >= 0) return;
  view.shepardIn = 3;
  if ((game.round === DRAINED_ROUND || game.turning) && !isMode('home')) shepard();
}
