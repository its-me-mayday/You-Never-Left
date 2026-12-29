/** What the caretaker carries against anxiety. */
import { clack } from '../audio/sounds.js';
import { hiss, tone } from '../audio/synth.js';
import { game, isMode, player, worry } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { Equipment } from '../domain/equipment.js';
import { LAST_ROUND } from '../domain/rounds.js';
import { drinkFromCup, isHandBusy, pressPlay } from '../hands/first-person.js';
import { say } from '../ui/messages.js';

export const equipment = new Equipment();

const canUse = () =>
  isMode('play') && game.phase === 'walk' && game.round < LAST_ROUND && !isHandBusy() && !game.isPinned;

const USES = {
  thermos() {
    if (!equipment.sips) {
      say('kit.empty', 2, false);
      return;
    }
    hiss(1400, 1.5, 0.7, 0.12, 0.2, 0.2);
    drinkFromCup(() => {
      worry(-equipment.sip());
      tone(210, 120, 0.12, 0.22, 'sine', 0, 0.1);
      tone(190, 110, 0.12, 0.2, 'sine', 0, 0.1, 0.3);
      say(player.room === ROOM.LOBBY ? 'kit.sipLobby' : 'kit.sip', 2, false);
    });
  },
  walkman() {
    if (equipment.isPlaying) return;
    if (equipment.battery < 1) {
      say('kit.batteryLow', 2, false);
      return;
    }
    pressPlay(() => {
      equipment.play();
      clack(0.45, 0.2);
      say('kit.tape', 2.5, false);
    });
  },
};

export const ITEMS = Object.keys(USES);
export const useItem = (id) => canUse() && USES[id]?.();
