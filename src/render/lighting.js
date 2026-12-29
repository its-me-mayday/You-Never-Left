/** Colour and strength of every light, by round and by room. */
import * as THREE from 'three';
import { random } from '../core/random.js';
import { settings } from '../core/settings.js';
import { game, isMode, player, view } from '../core/state.js';
import { ROOM } from '../domain/building.js';
import { EYE_HEIGHT } from '../domain/gaze.js';
import { lerp } from '../domain/math.js';
import { DARK_ROUND, DRAINED_ROUND, LAST_ROUND } from '../domain/rounds.js';
import { rooms } from '../world/building.js';
import { doorGlassMaterial } from '../world/doors.js';
import { neonMaterials } from '../world/lamps.js';
import { windowMaterials } from '../world/pool.js';
import { beacon, switches } from '../world/switches.js';
import { hemisphereLight, keyLight, roomLights, torch } from './lights.js';
import { KEY_LIGHTS, PALETTES, WHITE } from './palettes.js';
import { sky, water } from './reflections.js';
import { scene } from './renderer.js';
import { causticUniforms } from './textures.js';

const NEIGHBOURS = (room) => [room, (room + 1) % 5, (room + 4) % 5];

/** By round; the first value is never used. */
const KEY_WHITENESS = [0, 0.45, 0.25, 0.22, 0.12, 0];
const ROOM_WHITENESS = [0, 0.5, 0.25, 0.2, 0.1, 0];
const NEON_WHITENESS = [0, 0.75, 0.4, 0.35, 0.15, 1];
const CAUSTICS = [0, 0x35d8d0, 0xb8f050, 0x7a5aff, 0xff1410, 0xffffff];
const CAUSTIC_LEVEL = [0, 0.1, 0.1, 0.3, 0.07, 0.1];
const WATER = [0, 0x0c6a72, 0x4c6a10, 0x20106a, 0x6a0406, 0xc8d8d8];
const WINDOWS = [0, 0x1c4a66, 0x4a5a08, 0x2c1c9a, 0x7a0606, 0xffffff];
const POOL_LAMPS = [0, 0xa8fff4, 0xd8ff8a, 0x9a8aff, 0xff4030, 0xffffff];
const SHAFTS = [0, 0x5aa0c8, 0x8aa030, 0x5a40d0, 0xc01810, 0xffffff];

const isDark = () => game.round === DARK_ROUND;
const isWhite = () => game.round === LAST_ROUND;
const wave = (speed) => Math.sin(view.clock * speed);
const approach = (from, to, k) => lerp(from, to, Math.min(1, k));

export function animateLights(dt) {
  updateFlicker(dt);
  for (let room = 0; room < 5; room++) {
    game.glow[room] = approach(game.glow[room], game.lit[room], dt * (game.lit[room] ? 7 : 16));
  }
  moveKeyLight(dt);
  lightNearbyRooms();
  setAmbientLight(dt);
  colourPool(dt);
  colourLobby();
  colourSwitches();
  colourNeon();
  doorGlassMaterial.color.copy(keyLight.color).multiplyScalar(0.05 + 0.16 * game.glow[player.room]);
  rooms[ROOM.PUMPS].pilotLights.forEach((lamp, i) => (lamp.visible = wave(1.3 + i * 0.37) > -0.5));
}

function updateFlicker(dt) {
  view.flickerLeft -= dt;
  if (view.flickerLeft <= 0) view.flicker = approach(view.flicker, 1, dt * 14);
  else if (settings.effects) view.flicker = random() < 0.45 ? 0.12 : 1;
  else view.flicker = 0.6;
  if (settings.effects && game.round > 1 && random() < dt * 0.12) view.flickerLeft = 0.16;
}

/** One strong light follows the player: it fades out in a room and comes back in the next. */
function moveKeyLight(dt) {
  if (view.keyRoom === player.room) view.keyLevel = Math.min(1, view.keyLevel + dt * 2.2);
  else {
    view.keyLevel -= dt * 3.2;
    if (view.keyLevel <= 0) {
      view.keyRoom = player.room;
      view.keyLevel = 0;
    }
  }
  const { p, t, a } = KEY_LIGHTS[view.keyRoom];
  keyLight.position.set(...p);
  keyLight.target.position.set(...t);
  keyLight.angle = a;
  keyLight.distance = view.keyRoom === ROOM.POOL ? 42 : 22;
  keyLight.color.setHex(PALETTES[game.round][view.keyRoom][0]).lerp(WHITE, KEY_WHITENESS[game.round]);
  keyLight.intensity = view.underwater
    ? 0
    : 1.2 * view.keyLevel * game.glow[view.keyRoom] * view.flicker * (isDark() ? 1.5 : 1);
}

/** Three lamps serve five rooms, since no more than three can be seen at once. */
function lightNearbyRooms() {
  roomLights.forEach((lamp, i) => {
    const room = NEIGHBOURS(player.room).find((k) => k % 3 === i || (k === 4 && i === 1)) ?? player.room;
    const { x0, x1, z0, z1, h } = rooms[room];
    const isPool = room === ROOM.POOL;
    lamp.position.set((x0 + x1) / 2, h - (isPool ? 1.6 : 0.7), (z0 + z1) / 2);
    lamp.distance = isPool ? 24 : 11;
    lamp.color.setHex(PALETTES[game.round][room][0]).lerp(WHITE, ROOM_WHITENESS[game.round]);
    lamp.intensity =
      (room === player.room ? 0.4 : 0.34) * game.glow[room] * view.flicker * (view.underwater ? 0.1 : 1);
  });
}

function fogDensity() {
  if (isWhite()) return 0.1;
  if (isDark()) return 0.075;
  return player.room === ROOM.POOL ? 0.022 : 0.035;
}

const ambient = new THREE.Color();
function setAmbientLight(dt) {
  ambient.setHex(PALETTES[game.round][player.room][1]);
  hemisphereLight.color.lerp(ambient, Math.min(1, dt * 4));
  hemisphereLight.groundColor.copy(hemisphereLight.color).multiplyScalar(0.55);
  hemisphereLight.intensity = isWhite() ? 1.1 : (0.24 + 0.36 * game.glow[player.room]) * (isDark() ? 2.1 : 1);
  scene.fog.color.copy(hemisphereLight.color).multiplyScalar(isWhite() ? 0.9 : 0.13);
  scene.background.copy(scene.fog.color);
  scene.fog.density = fogDensity();
}

function colourPool(dt) {
  const { round } = game;
  const { scoreboard, poolLamps, lightShafts } = rooms[ROOM.POOL];
  const surface = water.material.uniforms;
  causticUniforms.c.value.setHex(CAUSTICS[round]);
  causticUniforms.k.value = approach(causticUniforms.k.value, CAUSTIC_LEVEL[round], dt * 2);
  surface.col.value.setHex(WATER[round]);
  // The water calms down when there is something to see in it.
  surface.rip.value = approach(
    surface.rip.value,
    view.watchersOnShore && isMode('play') ? 0.16 : 1,
    dt * 1.5,
  );
  surface.dim.value = 0.55 + 0.6 * game.glow[ROOM.POOL];
  sky.material.uniforms.col.value.setHex(0x2a1ca8);
  windowMaterials.forEach((glass, i) => {
    glass.color.setHex(WINDOWS[round]);
    if (round === 2 && i === 2) glass.color.multiplyScalar(0.2);
  });
  scoreboard.color.setScalar((0.25 + 0.6 * game.glow[ROOM.POOL]) * (wave(17) * wave(3.7) > 0.93 ? 0.4 : 1));
  poolLamps.color.setHex(POOL_LAMPS[round]).multiplyScalar(round === DRAINED_ROUND ? 0.5 : 1.5);
  lightShafts.color.setHex(SHAFTS[round]);
  lightShafts.opacity = 0.07 + 0.05 * (1 - game.glow[ROOM.POOL]);
  beacon.visible = round === DRAINED_ROUND && game.lightsDone < ROOM.POOL && !isMode('home');
  beacon.material.opacity = 0.48 + 0.16 * wave(3);
}

function colourLobby() {
  const { shopSign, exitSign, phoneLamp, phoneDisplay, machineLight, night } = rooms[ROOM.LOBBY];
  const isRinging = ['ring', 'ringForDouble', 'dial'].includes(game.phase) && game.ringIn > 1.7;
  const level = game.glow[ROOM.LOBBY] * (player.room === ROOM.LOBBY ? view.flicker : 1);
  shopSign.light.color.setScalar(0.12 + 0.62 * level);
  shopSign.neon.color
    .setHex(PALETTES[game.round][ROOM.LOBBY][0])
    .lerp(ambient.setHex(0x58e8ff), game.round === 1 ? 1 : 0.25)
    .multiplyScalar(0.1 + 1.25 * level * (wave(23) * wave(5.1) > 0.9 ? 0.3 : 1));
  exitSign.light.color.setScalar(isDark() ? 0.45 + 0.3 * wave(6) : 0.95);
  phoneLamp.color.setRGB(isRinging ? 2.4 * (wave(18) > 0 ? 1 : 0.2) : 0.16, 0.03, 0.02);
  phoneDisplay.color.setScalar(0.5 + 0.4 * level);
  machineLight.color.setScalar(isWhite() ? 1 : 0.55 + 0.12 * wave(9) * (game.round > 1 ? 1 : 0.2));
  night.color.setScalar(isWhite() ? 6 : 0.8);
}

/** The next light to deal with blinks red. */
function colourSwitches() {
  const next = switches[game.lightsDone + 1];
  if (next && player.room === game.lightsDone + 1)
    next.led.material.color.setRGB(1, 0.18 + 0.1 * wave(5), 0.1);
  switches.forEach((lamp, room) => {
    if (!lamp) return;
    const level = room === game.lightsDone + 1 ? 0.55 + 0.25 * wave(5) : 0.3;
    lamp.halo.material.color.copy(lamp.led.material.color).multiplyScalar(level);
  });
}

function colourNeon() {
  neonMaterials.forEach((tubes, room) =>
    tubes.forEach((tube, i) => {
      const isFaulty = i % 5 === 1 && wave(31) * wave(7.3) > 0.86;
      const level = game.glow[room] * (room === player.room ? view.flicker : 1) * (isFaulty ? 0.35 : 1);
      tube.color
        .setHex(PALETTES[game.round][room][0])
        .lerp(WHITE, NEON_WHITENESS[game.round])
        .multiplyScalar(0.03 + 1.5 * level);
    }),
  );
}

/** Carried a little to the right and behind the eyes; stronger where it is dark. */
export function animateTorch() {
  const { yaw, pitch } = player;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const eyes = player.y + EYE_HEIGHT;
  torch.position.set(player.x + cos * 0.3 - sin * 0.5, eyes - 0.28, player.z - sin * 0.3 - cos * 0.5);
  torch.target.position.set(
    player.x - sin * Math.cos(pitch) * 8,
    eyes + Math.sin(pitch) * 8,
    player.z - cos * Math.cos(pitch) * 8,
  );
  torch.color.setHex(isDark() ? 0xffb0a0 : 0xfff0d8);
  const isOff = isMode('home', 'end', 'seat') || isWhite();
  torch.intensity = isOff
    ? 0
    : lerp(1.7, 0.3, game.glow[player.room]) * (view.flickerLeft > 0 ? view.flicker : 1);
  if (isMode('doc')) dimForReading();
}

function dimForReading() {
  keyLight.intensity *= 0.14;
  torch.intensity *= 0.1;
  hemisphereLight.intensity *= 0.2;
  roomLights.forEach((lamp) => (lamp.intensity *= 0.14));
}
