import * as THREE from 'three';
import { targetSize } from './renderer.js';

export const screenScene = new THREE.Scene();
export const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
export const screenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
screenQuad.frustumCulled = false;
screenScene.add(screenQuad);
const SCREEN_VERTEX = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export const blendMaterial = new THREE.ShaderMaterial({
  depthTest: false,
  uniforms: {
    a: {
      value: null,
    },
    b: {
      value: null,
    },
    k: {
      value: 0,
    },
  },
  vertexShader: SCREEN_VERTEX,
  fragmentShader:
    'uniform sampler2D a,b;uniform float k;varying vec2 u;void main(){vec3 c=texture2D(a,u).rgb,p=texture2D(b,(u-.5)*(1.-.006*k)+.5).rgb;gl_FragColor=vec4(mix(c,max(c,p*.985),k),1.);}',
});
export const bloomMaterial = new THREE.ShaderMaterial({
  depthTest: false,
  uniforms: {
    a: {
      value: null,
    },
    d: {
      value: new THREE.Vector2(),
    },
    s: {
      value: 0,
    },
  },
  vertexShader: SCREEN_VERTEX,
  fragmentShader:
    'uniform sampler2D a;uniform vec2 d;uniform float s;varying vec2 u;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float f=float(i),g=exp(-f*f*.09);vec3 q=texture2D(a,u+d*f).rgb;if(s>.5){float l=max(q.r,max(q.g,q.b));q*=smoothstep(.74,1.,l);}c+=q*g;w+=g;}gl_FragColor=vec4(c/w,1.);}',
});
export const effects = {
  ca: 0,
  warp: 0,
  under: 0,
  mem: 0,
  flash: 0,
  sat: 1,
  vig: 1,
  neg: 0,
  roll: 0,
};
export const finalMaterial = new THREE.ShaderMaterial({
  depthTest: false,
  uniforms: {
    a: {
      value: null,
    },
    bl: {
      value: null,
    },
    t: {
      value: 0,
    },
    ca: {
      value: 0,
    },
    warp: {
      value: 0,
    },
    un: {
      value: 0,
    },
    fl: {
      value: 0,
    },
    sat: {
      value: 1,
    },
    vig: {
      value: 1,
    },
    neg: {
      value: 0,
    },
    gr: {
      value: 0.07,
    },
    as: {
      value: 1,
    },
    res: {
      value: targetSize,
    },
    ret: {
      value: 1,
    },
  },
  vertexShader: SCREEN_VERTEX,
  fragmentShader: `uniform sampler2D a,bl;uniform float t,ca,warp,un,fl,sat,vig,neg,gr,as,ret;uniform vec2 res;varying vec2 u;
 float by2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float by(vec2 a){return by2(.25*a)*.0625+by2(.5*a)*.25+by2(a);}
 float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+t*1.7)*43758.5453);}
 void main(){vec2 p=u,d=u-.5;float r=dot(d,d);if(ret>.5){p+=d*r*.09;p.x+=.0006*(h(vec2(floor(u.y*res.y),1.))-.5);float b=smoothstep(.05,0.,abs(u.y-fract(t*.043)*1.6));p.x+=b*.005*(h(vec2(floor(u.y*res.y),2.))-.3);}p+=warp*.03*vec2(sin(u.y*9.+t*1.3)*sin(t*.7),cos(u.x*7.-t*1.1));p-=d*warp*.25*r*sin(t*.9);
 p+=un*.014*vec2(sin(u.y*17.+t*2.6),cos(u.x*13.+t*2.1));vec2 o=d*(ca*.035*(.25+r*3.));
 vec3 c=vec3(texture2D(a,p+o).r,texture2D(a,p).g,texture2D(a,p-o).b);if(un>0.)c=mix(c,c*vec3(.15,.75,.85)+vec3(0.,.05,.07),un);
 c+=texture2D(bl,p).rgb*.42;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,1.-c,neg);c*=1.-vig*smoothstep(.1,.62,r*1.25);c+=(h(floor(u*vec2(620.*as,620.)))-.5)*gr*(1.2-l);c=mix(c,vec3(1.),fl);if(ret>.5){vec2 q=floor(p*res);c=floor(clamp(c,0.,1.)*44.+by(q)*.95)/44.;c*=1.07*(.94+.06*cos((p.y*res.y-.5)*6.28318));vec2 e=step(abs(p-.5),vec2(.5));c*=e.x*e.y;}gl_FragColor=vec4(c,1.);}`,
});
