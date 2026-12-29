/** What the caretaker carries against anxiety. */
import { playerBody } from '../actors/human.js';
import { clack } from '../audio/sounds.js';
import { coverEars, hiss, tone } from '../audio/synth.js';
import { sinkTape, startTape, stopTape } from '../audio/tape.js';
import { random } from '../core/random.js';
import { game, isMode, player, worry } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { Equipment, LOW_BATTERY_SECONDS, TAPE_SECONDS } from '../domain/equipment.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { ShuffleBag } from '../domain/shuffle-bag.js';
import { SONGS, composeTape } from '../domain/tape-music.js';
import { drinkFromCup, isHandBusy, putHeadphonesOn, takeHeadphonesOff } from '../hands/first-person.js';
import { msg } from '../i18n/translator.js';
import { say } from '../ui/messages.js';

const SIPS_IN_A_CUP = 2;
/** Scenes that take control away make the tape last longer than its batteries. */
const ROOM_TO_SPARE = 14;

/** Every song once before any of them comes back. */
const mixtape = new ShuffleBag(SONGS, { random });

export const equipment = new Equipment();

const canUse = () =>
  isMode('play') && game.phase === 'walk' && game.round < LAST_ROUND && !isHandBusy() && !game.isPinned;

const USES = {
  thermos() {
    if (!equipment.sips) {
      say('kit.empty', 2, false);
      return;
    }
    const relief = equipment.sip() / SIPS_IN_A_CUP;
    hiss(1400, 1.5, 0.7, 0.12, 0.2, 0.2);
    drinkFromCup(
      () => {
        worry(-relief);
        hiss(2600, 1.4, 0.32, 0.12, 0, 0.1, 0, 0.12, 3600);
        tone(210, 120, 0.12, 0.2, 'sine', 0, 0.1, 0.34);
      },
      () => {
        hiss(900, 0.6, 0.9, 0.13, 0, 0.2, 0.25, 0.15, 480);
        say(player.room === ROOM.LOBBY ? 'kit.sipLobby' : 'kit.sip', 2, false);
      },
    );
  },
  walkman() {
    if (equipment.isPlaying) return;
    if (equipment.battery < 1) {
      say('kit.batteryLow', 2, false);
      return;
    }
    hiss(700, 0.8, 0.5, 0.14, 0, 0.2, 0.5);
    putHeadphonesOn(
      () => coverEars(true),
      () => {
        clack(0.45, 0.2);
        equipment.play();
        game.isSheltered = playerBody.headphones.isWorn = true;
        const song = composeTape(TAPE_SECONDS + ROOM_TO_SPARE, random, mixtape.draw());
        startTape(song);
        say(msg('kit.tape', { song: msg(`kit.song.${song.id}`) }), 4, false);
      },
    );
  },
};

let isSinking = false;

/** @returns {number} how much anxiety the music takes away in this time */
export function listen(dt) {
  const relief = equipment.update(dt);
  if (!game.isSheltered) return relief;
  if (equipment.isPlaying && equipment.secondsLeft < LOW_BATTERY_SECONDS && !isSinking) {
    isSinking = true;
    sinkTape(LOW_BATTERY_SECONDS);
  }
  if (!equipment.isPlaying) {
    stopListening();
    takeHeadphonesOff();
    say('kit.tapeOver', 2, false);
  }
  return relief;
}

/** The building comes back, wherever the song was. */
export function stopListening() {
  equipment.stop();
  isSinking = false;
  game.isSheltered = playerBody.headphones.isWorn = false;
  stopTape();
  coverEars(false);
}

export const ITEMS = Object.keys(USES);
export const useItem = (id) => canUse() && USES[id]?.();
