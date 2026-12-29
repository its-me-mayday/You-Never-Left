import * as THREE from 'three';
import { PI } from '../core/random.js';
import { rooms } from '../world/building.js';
import { addBox } from '../world/primitives.js';
import { materials } from './materials.js';
import { camera, mirrorTarget, renderer, scene, vec } from './renderer.js';
import { causticUniforms } from './textures.js';

const createReflector = {
  cam: new THREE.PerspectiveCamera(),
  m: new THREE.Matrix4(),
};
const mirrorMaterial = (rip, alpha) =>
  new THREE.ShaderMaterial({
    transparent: alpha < 1,
    depthWrite: alpha >= 1,
    side: THREE.FrontSide,
    uniforms: {
      tex: {
        value: null,
      },
      M: {
        value: createReflector.m,
      },
      t: causticUniforms.t,
      rip: {
        value: rip,
      },
      al: {
        value: alpha,
      },
      col: {
        value: new THREE.Color(0x0d5a62),
      },
      dim: {
        value: 1,
      },
    },
    vertexShader: `uniform mat4 M;varying vec4 u;varying vec3 w,vn;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vn=normalize(mat3(modelMatrix)*normal);u=M*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `uniform sampler2D tex;uniform float t,rip,al,dim;uniform vec3 col;varying vec4 u;varying vec3 w,vn;
 float h(vec2 p){return sin(p.x*1.7+t*.9)+sin(p.y*2.3-t*1.1)+.5*sin(p.x*4.1+p.y*3.3+t*1.7)+.35*sin(p.y*7.-p.x*5.+t*2.3);}
 float n(vec2 p){return fract(sin(dot(floor(p),vec2(12.98,78.2)))*43758.5);}
 void main(){vec2 p=w.xz;float e=.05;vec2 g=vec2(h(p+vec2(e,0.))-h(p),h(p+vec2(0.,e))-h(p))/e;vec2 q=u.xy/u.w+g*.0065*rip;
 float f=1.-abs(dot(normalize(cameraPosition-w),vn));vec3 r=texture2D(tex,clamp(q,.002,.998)).rgb;
 if(rip>0.){float k=.28+.72*pow(f,2.2);gl_FragColor=vec4(mix(col*dim*(.75+.12*h(p)),r*1.05,k),mix(al,1.,k*.8));}
 else{float s=smoothstep(.3,1.5,sin(w.x*3.1)+sin(w.x*7.7+w.y*2.)*.6+sin(w.y*5.3+w.x)*.7);gl_FragColor=vec4(r*vec3(.8,.9,.86)*(1.-.4*s)+.012*s,1.);}}`,
  });
export const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mirrorMaterial(1, 0.5));
water.rotation.x = -PI / 2;
water.position.set(3, -0.16, -9);
rooms[3].g.add(water);
export const sky = new THREE.Mesh(new THREE.PlaneGeometry(21.7, 17.7), mirrorMaterial(1.6, 1));
sky.rotation.x = PI / 2;
sky.position.set(3, 5.6, -9);
sky.visible = false;
rooms[3].g.add(sky);
export const mirror = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.75), mirrorMaterial(0, 1));
mirror.rotation.y = PI;
mirror.position.set(-8.8, 1.5, 6.835);
rooms[1].g.add(mirror);
{
  const r = rooms[1];
  for (const y of [0.6, 2.36]) {
    addBox(r, -11.65, y, 6.8, -5.95, y + 0.05, 6.88, materials.metal);
  }
  for (const x of [-11.65, -6]) {
    addBox(r, x, 0.6, 6.82, x + 0.05, 2.4, 6.88, materials.metal);
  }
}
const mirrorNormal = vec(0, 0, 0);
const mirrorPoint = vec(0, 0, 0);
const cameraPoint = vec(0, 0, 0);
const viewVector = vec(0, 0, 0);
const lookPoint = vec(0, 0, 0);
const clipPlane = new THREE.Plane();
const clipVector = new THREE.Vector4();
const clipCorner = new THREE.Vector4();
export function renderReflection(m) {
  m.updateMatrixWorld();
  camera.updateMatrixWorld();
  const c = createReflector.cam;
  mirrorPoint.setFromMatrixPosition(m.matrixWorld);
  cameraPoint.setFromMatrixPosition(camera.matrixWorld);
  mirrorNormal.set(0, 0, 1).transformDirection(m.matrixWorld);
  viewVector.subVectors(mirrorPoint, cameraPoint);
  if (viewVector.dot(mirrorNormal) > 0) {
    return;
  }
  viewVector.reflect(mirrorNormal).negate().add(mirrorPoint);
  lookPoint.set(0, 0, -1).applyQuaternion(camera.quaternion).add(cameraPoint);
  const tg = mirrorPoint.clone().sub(lookPoint).reflect(mirrorNormal).negate().add(mirrorPoint);
  c.position.copy(viewVector);
  c.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(mirrorNormal);
  c.lookAt(tg);
  c.far = camera.far;
  c.updateMatrixWorld();
  c.projectionMatrix.copy(camera.projectionMatrix);
  createReflector.m
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(c.projectionMatrix)
    .multiply(c.matrixWorldInverse);
  clipPlane.setFromNormalAndCoplanarPoint(mirrorNormal, mirrorPoint).applyMatrix4(c.matrixWorldInverse);
  clipVector.set(clipPlane.normal.x, clipPlane.normal.y, clipPlane.normal.z, clipPlane.constant);
  const e = c.projectionMatrix.elements;
  clipCorner.set(
    (Math.sign(clipVector.x) + e[8]) / e[0],
    (Math.sign(clipVector.y) + e[9]) / e[5],
    -1,
    (1 + e[10]) / e[14],
  );
  clipVector.multiplyScalar(2 / clipVector.dot(clipCorner));
  e[2] = clipVector.x;
  e[6] = clipVector.y;
  e[10] = clipVector.z + 1 - 0.003;
  e[14] = clipVector.w;
  m.material.uniforms.tex.value = null;
  m.visible = false;
  renderer.setRenderTarget(mirrorTarget);
  renderer.clear();
  renderer.render(scene, c);
  m.visible = true;
  m.material.uniforms.tex.value = mirrorTarget.texture;
}
