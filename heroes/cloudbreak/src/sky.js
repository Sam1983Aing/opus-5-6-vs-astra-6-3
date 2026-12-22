import {sunbreaks} from './sun.js'
import * as T from 'three'
import {clearing,line,track} from './trail'
import {mountains,valleyShader} from './alpine.js'
export function sky(world,panorama){
 const shafts=sunbreaks(world)
 let seed=78
 const bytes=Uint8Array.from({length:256*256},()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed>>>24})
 const map=new T.DataTexture(bytes,256,256,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter; map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 const u={hills:{value:mountains()},positionInPass:{value:new T.Vector3()},view:{value:new T.Matrix4()},sky:{value:panorama},noiseMap:{value:map},t:{value:0},gap:{value:0},fogTint:{value:world.fog.color}}
 const dome=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthWrite:false,depthTest:true,
 vertexShader:`uniform mat4 view;varying vec3 dir;
 void main(){dir=(view*vec4(position.xy,1.,1.)).xyz;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`uniform sampler2D sky,noiseMap;uniform vec3 fogTint;uniform float gap,t;varying vec3 dir;
 float clouds(vec2 p){
  return texture2D(noiseMap,p*.00390625).r*.55+texture2D(noiseMap,p*.0078125).r*.26+texture2D(noiseMap,p*.015625).r*.13+texture2D(noiseMap,p*.03125).r*.06;
 }
 ${valleyShader}
 void main(){
  vec3 D=normalize(dir);vec2 ray=normalize(D.xz);
  float e=asin(D.y);
  // Two exposures of the supplied pass blend into mist near the treeline.
  float x=dot(ray,vec2(.969,.247)),side=dot(ray,vec2(.247,-.969));
  float sideView=smoothstep(-.57,.56,side);
  // The light side is a distinct peak group, carried lower for the jump.
  float a=mix(.638+.145*x,.684+.282*x,sideView);
  float h=mix(.674+.523*e,.696+.676*e,sideView)+.011*side+.022*x;
  vec2 uv=vec2(a,h);
  vec2 flow=vec2(atan(ray.y,ray.x)*40.743665+t*.57,e*89.-t*.22);
  float billow=clouds(flow);
  vec3 rock=texture2D(sky,vec2(uv.x,clamp(uv.y,.258,.998))).rgb;
  vec3 blue=vec3(.092,.236,.34);
  float fog=1.-smoothstep(.24,.38,h+billow*.052);
  float wind=clouds(flow*vec2(1.,.95)+vec2(14.,13.));
  float bank=(1.-smoothstep(.0,.19,abs(h-.486+.07*(billow-.5))))*smoothstep(.39,.88,wind)*.39;
  float light=smoothstep(.2,.78,side);
  vec3 peak=mix(rock*vec3(1.27,1.07,.98),rock*vec3(.926,1.311,1.512),sideView)+blue*.059;
  // Lift the cloud tops. A blue shadow from the rain front cuts across the valley.
  float overhead=smoothstep(.08,.37,e);
  peak=peak*(.921+.142*billow)+.024*wind;
  peak*=mix(vec3(.99,1.024,1.04),vec3(.79,.97,1.1),overhead);
  float fringe=smoothstep(.728,.987,abs(x));
  vec3 veilSky=mix(fogTint,vec3(.14,.29,.36),smoothstep(.0,.54,e));
  veilSky=mix(veilSky,vec3(.87,.91,.9),smoothstep(.24,.84,wind)*.54);
  peak=mix(peak,veilSky,fringe);
  peak=mix(peak,blue*(.9+.61*billow),smoothstep(.91,1.008,h));
  vec3 sun=normalize(vec3(-.755,.338,.52));
  float spot=max(0.,dot(D,sun));
  float opening=pow(spot,11.);
  float disk=smoothstep(.99977,.99994,spot);
  vec3 warmth=vec3(1.0,.613,.284);
  peak+=warmth*(.254*opening+.65*pow(spot,83.)+3.44*pow(spot,1580.)+3.12*disk);
  peak+=vec3(.159,.058,.003)*smoothstep(.71,.994,spot)*(.53+wind);
  peak=mix(peak,fogTint*.82,.08+.32*(1.-gap)+.16*(1.-light));
  peak=mix(peak,vec3(.47,.595,.63),bank);
  peak=mix(peak,fogTint,fog);
  peak=ranges(peak,D,wind,opening);
  // Colour is determined by angle to one fixed axis, independent of the camera.
  float arc=acos(clamp(dot(D,-sun),-1.,1.));
  float delta=arc-.733;
  vec3 stripe=exp(-pow(abs((delta-vec3(.033,.004,-.026))/.023),vec3(2.)));
  float veil=smoothstep(-.22,.11,D.y)*(.58+.87*billow)*(.77+.23*gap);
  float outer=1.-smoothstep(.06,.17,delta);
  peak*=1.-.074*outer*smoothstep(.01,.053,delta);
  peak+=veil*(stripe*vec3(.385,.269,.33)+.043*(1.-smoothstep(-.06,.02,delta)));
  gl_FragColor=vec4(peak,1.);
 }`}))
 dome.renderOrder=100;dome.frustumCulled=false;world.add(dome)
 const cool=new T.Color(0x63888b),bright=new T.Color(0xa3bcc1)
 return (x,t,cam)=>{
  const gap=clearing(x)
  shafts(x,t)
  world.fog.color.copy(cool).lerp(bright,gap)
  world.fog.density=.034+.026*(1-gap)
  u.gap.value=gap;u.t.value=t
  u.positionInPass.value.set(x%2688+cam.position.x,track(x)+.335*x+cam.position.y+.112*cam.position.x,line(x)+cam.position.z)
  cam.updateMatrixWorld()
  u.view.value.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse)
 }
}

