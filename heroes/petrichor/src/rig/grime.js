// What an hour of wet trail does to a rider. Every surface remembers where it sits on the bike
// (measured once, in metres), so the dirt stays put while the cloth moves. The back wheel paints
// a stripe up the back, the legs and the underside of the frame take the rest. Cloth also gets folds.
import * as T from 'three'
const noise=`
 float gh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
 float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
 // One spatter per cell, some cells empty, with a ragged edge
 float spat(vec3 p,float much){vec3 i=floor(p),f=fract(p);float k=gh(i+7.);vec3 c=vec3(gh(i+1.3),gh(i+2.7),gh(i+4.1))*.5+.25;float r=.10+.30*gh(i+9.1)*k;return step(1.-much,gh(i+5.5))*smoothstep(r,r*.62,length(f-c)+.10*(gn(p*5.)-.5));}
 float dirt(vec3 p){
  float low=smoothstep(.95,.18,p.y),back=smoothstep(.05,-.35,p.x)*smoothstep(.24,.05,abs(p.z))*smoothstep(1.55,1.15,p.y),under=smoothstep(.75,.35,p.y)*smoothstep(-.1,.3,p.x);
  float much=clamp(.10+.42*low+.46*back+.2*under,0.,.85);
  float m=max(spat(p*17.,much*.75),max(spat(p*36.+3.,much),spat(p*78.+9.,much*.9)));
  float smear=smoothstep(.62-.26*low-.16*back,.86-.2*low,gn(p*vec3(11.,7.,11.))*.62+gn(p*31.)*.38)*(low*.9+back*.6);
  return clamp(max(m*.95,smear*.85),0.,1.);}
 // Folds hang from the shoulders, bunch at the hip and wrap the knee
 float folds(vec3 p,float t){vec3 q=vec3(p.x*7.+p.y*5.,p.y*13.-p.x*6.,p.z*8.);q+=.9*(gn(p*6.)-.5);float a=1.-abs(2.*gn(q)-1.),b=1.-abs(2.*gn(q*2.1+5.)-1.);
  float air=sin(p.x*46.+p.z*17.-t*31.)*smoothstep(.98,1.2,p.y)*smoothstep(.2,-.15,p.x);return .0085*a*a+.0032*b*b+.0011*air;}
`
export const grime={flap:{value:0},on:{value:1}}
export function dress(bike){
 bike.updateMatrixWorld(true);const inv=bike.matrixWorld.clone().invert(),m4=new T.Matrix4(),v=new T.Vector3(),seen=new Map(),done=new Set()
 bike.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.geometry.attributes.position)return
  if(!done.has(o.geometry)){done.add(o.geometry);const p=o.geometry.attributes.position,a=new Float32Array(p.count*3);m4.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m4);a.set([v.x,v.y,v.z],i*3)}o.geometry.setAttribute('rest',new T.BufferAttribute(a,3))}
  const list=Array.isArray(o.material)?o.material:[o.material]
  for(const m of list){
   if(seen.has(m)||!m.isMeshStandardMaterial||m.transparent)continue;seen.set(m,1)
   const cloth=m.sheen>0,old=m.onBeforeCompile,key=m.customProgramCacheKey.call(m)
   m.onBeforeCompile=function(s,g){old.call(m,s,g);s.uniforms.flap=grime.flap;s.uniforms.grimy=grime.on
    s.vertexShader='attribute vec3 rest;varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;')
    s.fragmentShader='varying vec3 vRest;uniform float flap,grimy;\n'+noise+s.fragmentShader
    .replace('#include <color_fragment>','#include <color_fragment>\nfloat mudK=dirt(vRest)*grimy,mudN=gn(vRest*60.);diffuseColor.rgb=mix(diffuseColor.rgb*mix(1.,.80,smoothstep(1.,.3,vRest.y)*grimy),mix(vec3(.052,.036,.023),vec3(.125,.090,.060),mudN),mudK);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.34,.72,mudN),mudK);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-mudK;')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(cloth?`{float H=folds(vRest,flap);const float E=.004;vec3 gH=vec3(folds(vRest+vec3(E,0,0),flap),folds(vRest+vec3(0,E,0),flap),folds(vRest+vec3(0,0,E),flap));gH=(gH-H)/E;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 R1=cross(Y,normal),R2=cross(normal,X);float det=dot(X,R1);vec3 gr=(dot(gH,dFdx(vRest))*R1+dot(gH,dFdy(vRest))*R2)*sign(det)/max(abs(det),1e-12);gr*=.80/(1.+.95*length(gr));normal=normalize(normal-gr);}`:''))
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-mudK;\n#endif')}
   m.customProgramCacheKey=()=>'grime'+cloth+key;m.needsUpdate=true
  }
 })
}
