import * as THREE from 'three';

export const KEY_LIGHTS = [
  {
    p: [3.5, 2.8, 6.6],
    t: [-2.5, 0.3, 1.5],
    a: 0.85,
  },
  {
    p: [-4.5, 2.45, 6.3],
    t: [-12, 0.4, 2.6],
    a: 0.8,
  },
  {
    p: [-8.5, 2.7, -0.6],
    t: [-12, 0.2, -7],
    a: 0.8,
  },
  {
    p: [-7.3, 5.4, -0.8],
    t: [5, 0, -8.5],
    a: 0.8,
  },
  {
    p: [13.7, 2.35, 1],
    t: [6, 0.9, 5],
    a: 0.75,
  },
];
export const PALETTES = [
  null,
  [
    [0xffc67a, 0x28505c],
    [0xffa088, 0x17505a],
    [0xd8f29a, 0x214c50],
    [0x9fe8dc, 0x10465f],
    [0xff8a2c, 0x2a3560],
  ],
  [
    [0xd7e83a, 0x4a1f60],
    [0xc0f050, 0x5a1450],
    [0x7cff7a, 0x501050],
    [0xb4ff50, 0x541066],
    [0xf0dc30, 0x441468],
  ],
  [
    [0x5a70ff, 0x501038],
    [0x8a5aff, 0x561030],
    [0x4a90ff, 0x4a1060],
    [0x4a60ff, 0x58148a],
    [0xb840ff, 0x0e3a60],
  ],
  [
    [0xff1c0c, 0x300410],
    [0xff140c, 0x2a0410],
    [0xff240c, 0x2a0208],
    [0xff100c, 0x300214],
    [0xff3008, 0x280408],
  ],
  [
    [0xffffff, 0xd8e4e4],
    [0xffffff, 0xd8e4e4],
    [0xffffff, 0xd8e4e4],
    [0xffffff, 0xd8e4e4],
    [0xffffff, 0xd8e4e4],
  ],
];

export const WHITE = new THREE.Color(0xfff4e0);
