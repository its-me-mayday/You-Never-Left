/** Plays the game the way a person does: walks, looks, presses the button, answers. */
import { ROOM_PATHS, ROOM } from '../../src/domain/building.js';
import { EVIDENCE } from '../../src/domain/evidence.js';

const STEP = 1 / 30;
const IN_CHANGING = [-9, 4.1];
/** Ways around the furniture, from one place to the next. */
const DOORWAYS = {
  [ROOM.CHANGING]: [
    [-1.5, 2.2],
    [-3.4, 4],
    [-5.6, 4],
  ],
  [ROOM.SHOWERS]: [
    [-12, 0.9],
    [-12, -1],
  ],
  [ROOM.POOL]: [
    [-9.3, -7],
    [-6.6, -7],
  ],
  [ROOM.PUMPS]: [
    [11.6, -0.8],
    [11.6, 0.8],
  ],
  [ROOM.LOBBY]: [
    [4.9, 5.2],
    [3.2, 5.2],
  ],
};

/** The room without the player: anxiety stays where the test wants it. */
export class Player {
  /** While true, nothing happens because of anxiety. */
  isCalm = true;

  constructor(game, document) {
    this.n = game;
    this.document = document;
  }

  $(id) {
    return this.document.getElementById(id);
  }

  tick() {
    if (this.isCalm) this.n.game.anxiety = 0;
    this.n.tick(STEP);
  }

  wait(seconds) {
    for (let t = 0; t < seconds; t += STEP) this.tick();
  }

  waitUntil(isDone, limit = 120, what = isDone) {
    for (let t = 0; t < limit; t += STEP) {
      if (isDone()) return;
      this.tick();
    }
    throw new Error(`Never happened: ${what} (mode ${this.n.game.mode}, phase ${this.n.game.phase})`);
  }

  lookAt(x, y, z) {
    const { player } = this.n;
    const dx = x - player.x;
    const dz = z - player.z;
    player.yaw = Math.atan2(-dx, -dz);
    player.pitch = Math.atan2(y - player.y - 1.62, Math.hypot(dx, dz));
  }

  walkTo(x, z, reach = 0.25, limit = 40) {
    const { player, keys, game } = this.n;
    for (let t = 0; t < limit; t += STEP) {
      if (game.mode !== 'play' || Math.hypot(player.x - x, player.z - z) <= reach) break;
      this.lookAt(x, player.y + 1.5, z);
      keys.KeyW = true;
      this.tick();
    }
    keys.KeyW = false;
    return Math.hypot(player.x - x, player.z - z) <= reach;
  }

  follow(path, reach) {
    return path.every(([x, z]) => this.walkTo(x, z, reach));
  }

  press() {
    this.$('act').click();
  }

  /** Waits for a label on the button, then presses it. */
  act(label) {
    this.waitUntil(() => this.n.game.actionLabel === `action.${label}`, 10, `action ${label}`);
    this.press();
  }

  /** Listens to a whole phone call, choosing the given option at each question. */
  listen(option = 0) {
    const { game } = this.n;
    this.waitUntil(() => game.mode === 'call', 20, 'call');
    for (let t = 0; t < 300 && game.mode === 'call'; t += STEP) {
      if (this.n.pendingQuestion() && game.lineMinimum <= 0) this.n.pickOption(option);
      this.tick();
    }
  }

  readDocument() {
    this.wait(0.6);
    this.$('doc').click();
  }

  enter(room) {
    const isOpen = () => this.n.doors[(room + 4) % 5].o > 0.9;
    this.waitUntil(isOpen, 30, `door to room ${room}`);
    const moved = this.n.movedDoorPlace();
    if (moved) return this.enterMovedDoor(moved, room);
    const [first, ...rest] = DOORWAYS[room];
    this.approach(...first, 0.2);
    return this.follow(rest);
  }

  /** The door is not where it was: it is found by looking around. */
  enterMovedDoor({ x, z, turn }, room) {
    this.approach(x + Math.sin(turn) * 0.9, z + Math.cos(turn) * 0.9, 0.3);
    this.walkTo(x, z, 0.1, 4);
    return this.n.player.room === room;
  }

  evidenceHere() {
    const { game, evidenceBook, player } = this.n;
    return EVIDENCE.map((_, i) => i).filter(
      (i) => evidenceBook.layout[i].room === player.room && evidenceBook.isLyingAround(i, game.step),
    );
  }

  takeEvidence() {
    for (const index of this.evidenceHere()) {
      this.uncover(this.n.placeOf(index));
      this.act('pickUp');
      this.readDocument();
    }
  }

  /** Goes to a hiding place and opens it, if nobody has done it already. */
  uncover(place) {
    const { at, kind, room } = this.n.HIDING_PLACES[place];
    const stash = this.n.stashes[place];
    const look = () => this.lookAt(at[0], at[1] + (kind === 'locker' ? 0.75 : 0), at[2]);
    this.approach(at[0], at[2], room === ROOM.CHANGING ? 1.2 : 1.45);
    look();
    // The button still says what was in front of the player before.
    this.wait(0.1);
    if (!stash.isTouched()) {
      this.waitUntil(() => /open|lift|move/.test(this.n.game.actionLabel), 10, `something to open: ${place}`);
      this.press();
    }
    this.waitUntil(() => stash.isOpen(), 5, `opening ${place}`);
    this.lookAt(...at);
  }

  /** Finds a way in small steps, as walls and furniture are in between. */
  approach(targetX, targetZ, reach) {
    const { player, canStandAt } = this.n;
    const size = 0.25;
    const key = (x, z) => `${x},${z}`;
    const start = [0, 0];
    const at = ([i, j]) => [player.x + i * size, player.z + j * size];
    const from = new Map([[key(...start), null]]);
    const queue = [start];
    while (queue.length) {
      const cell = queue.shift();
      const [x, z] = at(cell);
      if (Math.hypot(x - targetX, z - targetZ) < reach) {
        const path = [];
        for (let c = cell; c; c = from.get(key(...c))) path.unshift(at(c));
        this.follow(path, 0.12);
        return;
      }
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = [cell[0] + di, cell[1] + dj];
        if (from.has(key(...next)) || Math.abs(next[0]) > 120 || Math.abs(next[1]) > 120) continue;
        if (!canStandAt(...at(next))) continue;
        from.set(key(...next), cell);
        queue.push(next);
      }
    }
    throw new Error(`No way to ${targetX}, ${targetZ} in room ${player.room}`);
  }

  dealWithLight() {
    const { game, player, switches } = this.n;
    const { room } = player;
    const isDone = () => game.lightsDone >= room;
    // In the second round someone else turns some of the lights off.
    const isLeftToTheDouble = game.round === 2 && room !== ROOM.SHOWERS;
    if (isLeftToTheDouble && room !== ROOM.PUMPS) this.waitUntil(isDone, 60, 'the double at the switch');
    else {
      const { position } = switches[room].g;
      // It may be somewhere else by the time one gets there.
      for (
        let tries = 0;
        tries < 9 && !(Math.hypot(player.x - position.x, player.z - position.z) < 1.5);
        tries++
      ) {
        this.approach(position.x, position.z, 1.4);
      }
      this.lookAt(position.x, position.y, position.z);
      if (!isDone()) this.act(game.round === 4 ? 'lightOn' : 'lightOff');
    }
    this.waitUntil(() => isDone() && game.mode === 'play' && !game.isPinned, 60, 'the light');
  }

  playRoom(room) {
    this.enter(room);
    this.waitUntil(() => this.n.player.room === room, 5, `room ${room}`);
    this.takeEvidence();
    this.dealWithLight();
    this.takeEvidence();
  }

  playRound(option = 0) {
    const { game } = this.n;
    const { step } = game;
    for (const room of [ROOM.CHANGING, ROOM.SHOWERS, ROOM.POOL, ROOM.PUMPS]) this.playRoom(room);
    this.enter(ROOM.LOBBY);
    this.approach(-1.6, 0.2, 1.7);
    this.act('answer');
    this.listen(option);
    this.waitUntil(() => game.step === step + 1 && game.mode === 'play', 30, `round ${step + 1}`);
  }

  /** From the title screen to the first round. */
  begin() {
    const { game } = this.n;
    this.$('start').click();
    this.listen();
    this.wait(5);
    this.walkTo(-1.5, 6.1);
    this.lookAt(-1.5, 1.3, 6.8);
    this.act('tryDoor');
    this.listen();
    this.waitUntil(() => game.phase === 'walk' && game.mode === 'play', 20, 'the first round');
  }
}

export { IN_CHANGING, ROOM_PATHS };
