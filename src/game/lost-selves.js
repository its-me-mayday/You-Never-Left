/** Those who had to start a room over stay in the pool, and are there in every round. */
import { placeFigure } from '../actors/statues.js';
import { game, player } from '../core/state.js';
import { headingTo } from '../domain/math.js';
import { MAX_LOST_SELVES } from '../domain/phone-dialogue.js';
import { DRAINED_ROUND } from '../domain/rounds.js';
import { lostSelves } from './progress.js';

const PLACES = [
  [8.9, -13.2],
  [-1.2, -9.2],
  [8.8, -4.9],
  [4.6, -13.3],
  [1.2, -4.8],
  [-1, -12.6],
  [5.4, -4.8],
  [-1.4, -5.8],
];
const POSES = [0, 2, 1, 4];
const FIRST_FIGURE = 14;
const IN_WATER = -1.02;

/** Without water they stand on the edge. */
const onTheEdge = ([x, z], i) => [Math.max(x, 1) + i * 0.3, z < -9 ? -15.6 : -2.4];

export function placeLostSelves() {
  const isDrained = game.round === DRAINED_ROUND;
  PLACES.slice(0, Math.min(lostSelves.count, MAX_LOST_SELVES)).forEach((place, i) => {
    const [x, z] = isDrained ? onTheEdge(place, i) : place;
    const heading = headingTo(x, z, player.x, player.z);
    const figure = placeFigure(FIRST_FIGURE + i, x, z, heading, isDrained ? 0 : IN_WATER, 0, POSES[i % 4]);
    figure.head.rotation.z = i % 3 === 1 ? 0.4 : 0;
  });
}
