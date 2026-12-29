import * as THREE from 'three';
import { random } from '../core/random.js';
import { causticUniforms, makeTexture } from './textures.js';

const CAUSTICS_GLSL = `float cau(vec2 p,float t){float c=0.;for(int i=0;i<3;i++){float f=float(i);p+=vec2(sin(p.y*1.3+t*.7+f),cos(p.x*1.1-t*.6+f*2.));c+=1./(1.+14.*abs(sin(p.x*.9)+cos(p.y*.8)));}return pow(c*.62,3.);}\n`;
export const phong = (o) => {
  const m = new THREE.MeshPhongMaterial({
    shininess: 55,
    specular: 0x222222,
    ...o,
  });
  if (o.color !== undefined) {
    m.color.convertSRGBToLinear();
  }
  m.specular.multiplyScalar(0.36);
  return m;
};
const GRIME_GLSL = `float h2(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h2(i),h2(i+vec3(1,0,0)),f.x),mix(h2(i+vec3(0,1,0)),h2(i+vec3(1,1,0)),f.x),f.y),mix(mix(h2(i+vec3(0,0,1)),h2(i+vec3(1,0,1)),f.x),mix(h2(i+vec3(0,1,1)),h2(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
function wallMaterial(o, sp = 1, isWet) {
  const { big, ...oo } = o;
  const m = phong(oo);
  const U = {
    sp: {
      value: sp,
    },
  };
  m.big = big;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, {
      cT: causticUniforms.t,
      cC: causticUniforms.c,
      cK: isWet
        ? causticUniforms.k
        : {
            value: 0,
          },
    });
    s.vertexShader =
      'varying vec3 vWp,vWn;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWn=mat3(modelMatrix)*normal;',
      );
    s.fragmentShader =
      'varying vec3 vWp,vWn;uniform float cT,cK,sp;uniform vec3 cC;\n' +
      CAUSTICS_GLSL +
      GRIME_GLSL +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{float a=nz(vWp*1.1)*.55+nz(vWp*3.7)*.3+nz(vWp*11.)*.15;float w=1.-smoothstep(.3,.7,abs(normalize(vWn).y));float col=nz(vec3(vWp.x*5.+vWp.z*5.,vWp.y*.35,3.));
float d=smoothstep(.5,.78,a)*.34+w*smoothstep(.55,.85,col)*.2+w*smoothstep(.34,.02,vWp.y)*step(-.05,vWp.y)*(.25+.3*a);diffuseColor.rgb*=1.-d*sp;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.05,.96,.8),d*sp);}`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cC*cK*cau(vWp.xz*1.3+vWp.y*vec2(.9,1.2),cT);',
        );
  };
  return m;
}
function tilePattern(cols, grout, n, bs = 0.004) {
  const pick = Array.from(
    {
      length: n * n,
    },
    () => cols[(random() * cols.length) | 0],
  );
  const l = pick.map(() => random());
  const t = makeTexture(512, 512, (g, w) => {
    const s = w / n;
    g.fillStyle = grout;
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < n * n; i++) {
      const x = (i % n) * s;
      const y = ((i / n) | 0) * s;
      g.fillStyle = pick[i];
      g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
      g.fillStyle = `rgba(${l[i] > 0.5 ? '255,255,255' : '0,0,0'},${Math.abs(l[i] - 0.5) * 0.16})`;
      g.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
      g.fillStyle = '#ffffff30';
      g.fillRect(x + 2, y + 2, s - 4, 2);
      g.fillStyle = '#00000022';
      g.fillRect(x + 2, y + s - 4, s - 4, 2);
    }
  });
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8;
  const b = makeTexture(256, 256, (g, w) => {
    const s = w / n;
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff';
    for (let i = 0; i < n * n; i++) {
      g.fillRect((i % n) * s + 1.5, ((i / n) | 0) * s + 1.5, s - 3, s - 3);
    }
  });
  return {
    map: t,
    bumpMap: b,
    bumpScale: bs,
  };
}
const checkerPattern = (a, b, grout) => {
  const o = tilePattern(['#888'], grout, 4);
  const g = o.map.g;
  for (let i = 0; i < 16; i++) {
    const x = (i % 4) * 128;
    const y = ((i / 4) | 0) * 128;
    g.fillStyle = ((i % 4) + ((i / 4) | 0)) % 2 ? a : b;
    g.fillRect(x + 1.5, y + 1.5, 125, 125);
    for (let k = 0; k < 70; k++) {
      g.fillStyle = ['#ffffff44', '#00000033', '#b0704044'][k % 3];
      g.fillRect(x + 3 + random() * 118, y + 3 + random() * 118, 1.5 + random() * 3, 1.5 + random() * 3);
    }
  }
  o.map.needsUpdate = true;
  return o;
};
const plainPattern = (c) => {
  const t = makeTexture(256, 256, (g, w) => {
    g.fillStyle = c;
    g.fillRect(0, 0, w, w);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = random() < 0.5 ? '#00000009' : '#ffffff0b';
      g.fillRect(random() * w, random() * w, 1 + random() * 4, 1 + random() * 4);
    }
  });
  t.encoding = THREE.sRGBEncoding;
  return {
    map: t,
  };
};
const panelPattern = (c) => {
  const o = plainPattern(c);
  const g = o.map.g;
  g.strokeStyle = '#0000004d';
  g.lineWidth = 2.5;
  g.strokeRect(1, 1, 254, 254);
  g.fillStyle = '#00000026';
  for (let i = 0; i < 260; i++) {
    g.beginPath();
    g.arc(8 + random() * 240, 8 + random() * 240, 0.8 + random(), 0, 7);
    g.fill();
  }
  o.map.needsUpdate = true;
  return o;
};
const GLOSS = {
  shininess: 90,
  specular: 0x3a3a3a,
};
export const materials = {
  lobby: wallMaterial({
    ...tilePattern(['#d9b36a', '#d2a95c', '#dfbd7a'], '#7a6236', 8),
    ...GLOSS,
  }),
  changing: wallMaterial({
    ...tilePattern(['#c98f84', '#c4867a', '#d09a8e'], '#6e4a44', 8),
    ...GLOSS,
  }),
  showers: wallMaterial(
    {
      ...tilePattern(['#cfe0d2', '#c4d8c9', '#d8e6da', '#8fbfae'], '#66786c', 10),
      ...GLOSS,
    },
    1.25,
  ),
  pool: wallMaterial(
    {
      ...tilePattern(['#7fc4c4', '#74babc', '#8acccb', '#6ab0b6'], '#39696c', 8),
      ...GLOSS,
    },
    0.8,
    1,
  ),
  basin: wallMaterial(
    {
      ...tilePattern(['#9fdce0', '#93d3d9', '#aae3e4'], '#e4f4f0', 10),
      ...GLOSS,
    },
    0.3,
    1,
  ),
  concrete: wallMaterial(
    {
      ...plainPattern('#8a877c'),
      shininess: 10,
      big: 2.2,
    },
    1.3,
  ),
  lobbyUpper: wallMaterial({
    ...plainPattern('#e6dcc4'),
    shininess: 6,
    big: 2.2,
  }),
  changingUpper: wallMaterial({
    ...plainPattern('#dfd2c0'),
    shininess: 6,
    big: 2.2,
  }),
  showersUpper: wallMaterial(
    {
      ...plainPattern('#d3dcd2'),
      shininess: 6,
      big: 2.2,
    },
    1.3,
  ),
  poolUpper: wallMaterial(
    {
      ...plainPattern('#c2d6d2'),
      shininess: 6,
      big: 2.6,
    },
    0.9,
    1,
  ),
  concreteLower: wallMaterial(
    {
      ...plainPattern('#587065'),
      shininess: 26,
      big: 2.2,
    },
    1.3,
  ),
  ceiling: wallMaterial(
    {
      ...panelPattern('#d8d4c6'),
      shininess: 4,
      big: 1.2,
    },
    1.1,
  ),
  poolCeiling: wallMaterial(
    {
      ...plainPattern('#8fa6a6'),
      shininess: 4,
      big: 2.6,
    },
    1,
    1,
  ),
  floor: wallMaterial({
    ...checkerPattern('#b8ab92', '#5d564b', '#3a352e'),
    shininess: 120,
    specular: 0x4a4a4a,
    big: 1.8,
  }),
  showersFloor: wallMaterial(
    {
      ...tilePattern(['#8fa79d', '#839b92', '#99b0a6'], '#4c5c56', 14),
      shininess: 130,
      specular: 0x5a5a5a,
    },
    1.2,
  ),
  poolFloor: wallMaterial(
    {
      ...tilePattern(['#d6d8cc', '#ccd0c4', '#dfe0d6'], '#8c948a', 9),
      shininess: 130,
      specular: 0x4a4a4a,
    },
    0.9,
    1,
  ),
  metal: phong({
    color: 0x8f9c9c,
    shininess: 80,
    specular: 0x667070,
  }),
  teal: phong({
    color: 0x3f8f88,
    shininess: 50,
  }),
  orange: phong({
    color: 0xc7743a,
    shininess: 50,
  }),
  wood: phong({
    color: 0x9a6a3a,
    shininess: 40,
  }),
  dark: phong({
    color: 0x1a1f21,
  }),
  white: phong({
    color: 0xe4e2d6,
    shininess: 70,
  }),
  rust: phong({
    color: 0x9a5a30,
    shininess: 20,
  }),
  pipe: phong({
    color: 0xa8b4ac,
    shininess: 90,
    specular: 0x888888,
  }),
  cloth: phong({
    color: 0x2c3850,
    shininess: 4,
    side: THREE.DoubleSide,
  }),
  red: phong({
    color: 0xc23a2a,
    shininess: 70,
  }),
  blue: phong({
    color: 0x2f6fa8,
    shininess: 60,
  }),
  green: phong({
    color: 0x2f7a4a,
    shininess: 20,
  }),
  yellow: phong({
    color: 0xe0b030,
    shininess: 40,
  }),
  black: phong({
    color: 0x101214,
    shininess: 60,
  }),
  chrome: phong({
    color: 0xcdd6d6,
    shininess: 160,
    specular: 0xffffff,
  }),
};
materials.lobby.upper = materials.lobbyUpper;
materials.changing.upper = materials.changingUpper;
materials.showers.upper = materials.showersUpper;
materials.pool.upper = materials.poolUpper;
materials.concrete.upper = materials.concrete;
