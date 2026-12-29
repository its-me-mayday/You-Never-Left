import * as THREE from 'three';

/** Skin and uniform, painted in the shader. */
export const skinUniforms = {
  oc: {
    value: 0,
  },
  bo: {
    value: 0,
  },
  ba: {
    value: 0.35,
  },
  vt: {
    value: 0,
  },
};
const SKIN_GLSL = `varying vec3 vR;varying float vPt;uniform float oc,bo,ba,vt;float gLuc;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ln(float d,float w){return 1.-smoothstep(w*.5,w,abs(d));}
float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return max(q.x,q.y);}
vec3 dipingi(vec3 p,float pt){float n=n3(p*38.),m=n3(p*9.),ax=abs(p.x);gLuc=.12;
 if(pt<.5){vec3 c;float u=(ax-.178)*.479-(p.y-1.385)*.8776;bool curve=ax>.2&&p.y>.8;
  if(p.y<.073){gLuc=1.1;return vec3(.012,.010,.009)+.012*n;}
  if(p.y<.757&&!curve){c=vec3(.019,.022,.03)*(.7+.6*m);c+=vec3(.012)*ln(ax-.096,.004)*step(p.z,0.);c*=1.-.45*smoothstep(.42,.1,p.y+.07*n);gLuc=.1+.9*smoothstep(.4,.1,p.y+.07*n)*ba;return c;}
  c=vec3(.026,.036,.056)*(.65+.7*m)*(.88+.24*step(.5,fract((p.x+p.y+p.z)*160.)));
  if(curve){c=mix(c,vec3(.1,.095,.075),ln(u-.545,.008));c=mix(c,c*.3,ln(u-.532,.003));}
  else if(p.z<-.02){float w=(p.y-1.17)*.235;float v=ax-w;if(p.y>1.17&&p.y<1.5&&v<0.){c=vec3(.3,.285,.24)*(.7+.4*m);c*=1.-.6*smoothstep(.6,.8,n3(p*vec3(20.,7.,20.)));float tw=.011+.012*smoothstep(1.42,1.2,p.y);if(ax<tw)c=vec3(.075,.012,.012)*(.7+.6*step(.5,fract((p.x*.7+p.y)*42.)));if(p.y>1.425&&ax<.017)c=vec3(.05,.008,.008);}
   if(p.y>1.438&&ax<.09){c=vec3(.3,.285,.24)*(.6+.4*m);if(ax<.017)c=vec3(.05,.008,.008);}if(p.y>1.17)c*=1.-.75*ln(v-.002,.005);if(p.y>1.19)c=mix(c,c*.35,ln(ax-w-.034+.03*step(1.36,p.y)*(p.y-1.36)*8.,.003)*step(0.,v));
   if(p.y<1.175)c*=1.-.8*ln(p.x-.012,.0035);for(int i=0;i<3;i++){float d=length(p.xy-vec2(0.,1.13-float(i)*.115));if(d<.0085){c=vec3(.34,.23,.08)*(1.2-d*70.);gLuc=1.6;}}
   float t=bx(vec2(ax-.105,p.y-.925),vec2(.043,.028));c*=1.-.7*ln(t,.004);t=bx(vec2(p.x-.095,p.y-1.27),vec2(.036,.03));c*=1.-.65*ln(t,.0035);
   t=bx(vec2(p.x-.095,p.y-1.318),vec2(.031,.0105));if(t<0.){c=vec3(.46,.44,.38);c*=1.-.75*step(.5,n3(vec3(p.x*330.,p.y*60.,1.)))*step(abs(p.y-1.318+.004*sin(p.x*190.)),.0055);}}
  else if(p.y>1.2&&p.y<1.245&&p.z>.02&&ax<.17){c=mix(c,vec3(.34,.35,.32)*(.6+.5*m),.85);gLuc=.9;}
  float b=smoothstep(1.02,.8,p.y+.12*m-.05*n);c*=1.-.5*b*ba-.2*ba;gLuc+=.7*b*ba+.15*ba;return c;}
 vec3 s=mix(vec3(.47,.3,.215),vec3(.4,.3,.24),.4*ba)*(.9+.14*m+.06*(n-.5));gLuc=.4+.5*ba;
 if(pt>1.5){s=mix(s,vec3(.6,.3,.22),.45*smoothstep(-.12,-.19,p.y));s*=1.-.35*ln(p.y+.128,.004)-.35*ln(p.y+.1,.004);s*=1.-.25*smoothstep(.62,.75,n3(p*vec3(90.,24.,90.)));return s;}
 float fr=smoothstep(-.03,-.06,p.z);vec2 e=vec2(ax-.0305,p.y-.0925);
 s=mix(s,vec3(.26,.13,.1),fr*.55*exp(-dot(e*vec2(38.,52.),e*vec2(38.,52.))));s=mix(s,vec3(.3,.15,.13),fr*.35*exp(-pow((p.y-.076+ax*.1)/.006,2.))*smoothstep(.055,.03,ax));
 s=mix(s,vec3(.62,.28,.2),fr*.32*exp(-pow((ax-.042)/.02,2.)-pow((p.y-.062)/.018,2.)));{float bar=smoothstep(.052,.036,p.y)*smoothstep(-.055,-.03,p.y)*smoothstep(.02,-.02,p.z);bar=max(bar,smoothstep(.095,.05,p.y)*smoothstep(.05,.066,ax)*smoothstep(.03,.0,p.z)*smoothstep(-.03,.0,p.y));s=mix(s,vec3(.12,.095,.085),bar*(.3+.42*n3(p*520.)));}s=mix(s,s*vec3(1.25,.78,.72),smoothstep(.068,.078,ax)*.6);
 float ven=n3(p*vec3(95.,38.,95.)+4.);
 float li=fr*smoothstep(.0245,.02,ax)*smoothstep(.0125,.009,abs(p.y-.0278));s=mix(s,vec3(.4,.15,.13),li*.8);s=mix(s,vec3(.008,.003,.003),fr*ln(p.y-.0283-ax*.02,.0022)*smoothstep(.026,.022,ax));bool dentro=bo>.03&&fr>.3&&p.y>.0259&&p.y<.0297&&ax<.0245;
 s=mix(s,vec3(.035,.02,.014),fr*.92*ln(p.y-.1118-.14*ax+ax*ax*1.9,.0066)*smoothstep(.012,.018,ax)*smoothstep(.054,.044,ax)*(.6+.6*n3(p*vec3(300.,90.,1.))));
 float lid=e.y+.0032-2.4*e.x*e.x*8.;float ap=.0082*oc*(1.-pow(abs(e.x)/.0135,2.));
 if(fr>.5&&abs(e.x)<.0135){if(ap>.0006&&abs(e.y)<ap){float r=length(e-vec2(0.,.0004));s=r<.0024?vec3(.004):r<.0056?vec3(.13,.065,.028)*(.6+.9*smoothstep(.0024,.005,r)):vec3(.58,.54,.5)*(1.-.45*smoothstep(.006,.013,abs(e.x)));s*=1.-.45*smoothstep(ap*.2,ap,e.y);if(length(e-vec2(-.0018,.0022))<.0011)s=vec3(1.1);gLuc=2.;}
  else s*=1.-.85*ln(oc>.1?abs(e.y)-ap:lid,.0016);}
 float hl=p.z<0.?mix(.112,.176,smoothstep(0.,-.062,p.z))+.014*smoothstep(.02,.044,ax)*smoothstep(-.03,-.06,p.z)+.12*p.x*smoothstep(-.03,-.07,p.z):mix(.112,.028,smoothstep(0.,.066,p.z));float an=atan(p.x,p.z+.02);float hr=p.y-hl+.007*(n3(vec3(an*26.,p.y*30.,2.))-.5);
 float fil=.5+.5*sin(an*95.+p.y*70.+3.*n);float cioc=0.;if(p.z<-.05){for(int i=0;i<5;i++){float q=float(i);float xx=-.036+q*.0165+.005*sin(q*7.)+.05*(p.y-.17)*sin(q*4.+1.);float fin=.118+.018*sin(q*5.);cioc=max(cioc,ln(p.x-xx,.0045*smoothstep(fin-.004,fin+.035,p.y))*step(fin,p.y)*smoothstep(.55,.8,ba));}}
 float k=max(smoothstep(-.003,.004,hr),cioc);if(ax>.07&&p.y<.118&&p.z>-.02&&p.z<.036)k=0.;s=mix(s,vec3(.05,.03,.02)*(.45+1.1*fil),k*.96);gLuc=mix(gLuc,.15+.55*fil,k*.9);
 s*=1.-.6*smoothstep(-.02,-.07,p.y);if(dentro){float de=smoothstep(.0287,.0289,p.y)*step(ax,.017)*(1.-.8*ln(fract(ax*150.)-.5,.25));s=mix(vec3(.004,.001,.001),vec3(.2,.17,.12),de);gLuc=de;}return s;}
`;
export function skinMaterial(sk) {
  const m = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    shininess: 30,
    specular: 0x1c2020,
    skinning: !!sk,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, skinUniforms);
    s.vertexShader =
      'attribute vec3 rp;attribute float pt;varying vec3 vR;varying float vPt;uniform float bo;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvR=rp;vPt=pt;if(pt>.5&&pt<1.5){float j=smoothstep(.0292,.0268,rp.y)*smoothstep(.045,-.02,rp.z)*smoothstep(-.075,-.02,rp.y);float ov=max(0.,1.-pow(abs(rp.x)/.026,2.));j*=mix(sqrt(ov),1.,smoothstep(.027,-.005,rp.y));transformed.y-=bo*.036*j;transformed.z+=bo*.012*j;}',
      );
    s.fragmentShader =
      SKIN_GLSL +
      s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=dipingi(vR,vPt);')
        .replace('#include <specularmap_fragment>', 'float specularStrength=gLuc;');
  };
  return m;
}
