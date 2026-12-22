import * as T from 'three'
import {earth} from './earth.js'
// Four 168-m groups of evergreen silhouettes. The red channel holds
// the crest, green the tree line, blue slope light and alpha the canopy.
// Overlapping projected ridges move at distinct rates as the eye advances.
export function mountains(){
 const W=4096,data=new Uint8Array(4*W*4)
 const clamp=x=>Math.round(T.MathUtils.clamp(x,0,1)*255)
 const {floor,sin,cos,abs}=Math
 for(let j=0;j<4;j++){
  const hills=new Float32Array(W),trees=new Float32Array(W)
  const z=15.47+j*33.1
  let seed=6119472+j*79
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<W;i++){
   const x=(i+.5)*168/W
   const r=earth(x,z,1/56)+.47*earth(x,z,1/28)+.18*earth(x,z,1/12)+.087*earth(x,z,1/6)
   const angle=x*Math.PI/84
   const river=sin(angle*2+.37*j+1.17)+.3*cos(angle*3-1.34*j)
   hills[i]=.501+.414*r+.095*river+.032*earth(x,z,.5)
   trees[i]=hills[i]
  }
  for(let n=0;n<1660;n++){
   const i=floor(rnd()*W)
   const H=.008+rnd()**2.6*(j%2?.053:.069)
   const R=H*(46+61*rnd())
   const peak=hills[i]+H
   for(let dx=-floor(R);dx<=R;dx++){
    const t=(i+dx+W)%W
    const y=peak-H*(abs(dx)/R)*(.79+.67*rnd())
    trees[t]=Math.max(trees[t],y)
   }
  }
  for(let i=0;i<W;i++){
   const x=(i+.5)*168/W,k=4*(j*W+i)
   const slope=hills[(i+69)%W]-hills[(i+W-69)%W]
   data[k]=clamp(hills[i]);data[k+1]=clamp(trees[i])
   data[k+2]=clamp(.47+2.36*slope+.46*earth(x,z,.125)+.19*earth(x,z,1))
   data[k+3]=clamp(.38+.42*rnd()+.34*earth(x,z,3))
  }
 }
 const tex=new T.DataTexture(data,W,4)
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
export const valleyShader=`
 uniform sampler2D hills;
 uniform vec3 positionInPass;

 vec3 ranges(vec3 bg,vec3 D,float haze,float sun){
   float side=step(0.,D.z);
   float show=smoothstep(.24,.62,abs(D.z));
   if(show<=.001||D.y>.18)return bg;
   float dir=side*2.-1.;
   float facing=max(.001,abs(D.z));
   // Sample two vertical cross sections along the eye ray. The change
   // of viewpoint includes both lateral movement and height above the bed.
   float t0=(66.-dir*positionInPass.z)/facing;
   float t1=(37.-dir*positionInPass.z)/facing;
   vec2 f=vec2(t0,t1);
   vec2 X=positionInPass.x+D.x*f;
   vec2 u=X/168.;
   vec2 V=(positionInPass.y+f*(D.y+.112*D.x))/vec2(66.,37.);
   vec4 farBand=texture2D(hills,vec2(u.x,.375+.5*side));
   vec4 nearBand=texture2D(hills,vec2(u.y,.125+.5*side));
   vec2 crest=(vec2(farBand.g,nearBand.g)-.51)*vec2(.34,.527)-vec2(.164,.338);
   vec2 line=crest-V;
   vec2 ground=(vec2(farBand.r,nearBand.r)-.51)*vec2(.34,.527)-vec2(.164,.338)-V;
   vec2 under=smoothstep(vec2(-.005),vec2(.026),ground);
   // Only the outer line of crowns is one-dimensional. Change the canopy
   // light and cloud depth in both axes further downhill.
   float grove=clouds(vec2(u.x*256.,(V.x*1.4+V.y)*69.));
   float needles=clouds(vec2(u.y*768.,V.y*184.));
   float brush=clouds(vec2(u.y*256.,V.y*56.+u.y*32.));
   vec2 blend=smoothstep(vec2(-.003,-.003),vec2(.004,.003),line);
   vec2 treetops=smoothstep(vec2(.005),vec2(.04),vec2(farBand.g-farBand.r,nearBand.g-nearBand.r));
   vec3 coolFog=mix(fogTint,vec3(.61,.694,.706),.31+.34*haze);
   vec3 key=vec3(.132,.084,.03)*sun;
   vec3 deep=vec3(.036,.106,.135);
   float distant=mix(.27+.16*farBand.b+.107*farBand.a,.26+.34*grove+.09*farBand.b,under.x);
   vec3 a=mix(deep,coolFog,distant)+key*.7;
   float stream=clouds(vec2(u.x*128.-t*.59,V.x*23.+t*.16));
   float cloud=smoothstep(.012,.277,ground.x+.306*(stream-.5));
   a=mix(a,coolFog,.74*cloud);
   bg=mix(bg,a,blend.x*show*(.53+.28*gap));
   vec3 face=vec3(.031,.083,.084)+vec3(.043,.058,.037)*nearBand.b;
   float shadowed=mix(.079+.142*nearBand.b+.072*nearBand.a,.064+.161*needles+.144*brush+.042*nearBand.b,under.y);
   vec3 b=mix(face,coolFog,shadowed)+key;
   float valley=clouds(vec2(u.y*128.+t*.47,V.y*31.-t*.19));
   float wisps=smoothstep(.037,.329,ground.y+.327*(valley-.47));
   b*=1.-.061*treetops.y*(1.-under.y);
   b=mix(b,coolFog,.824*wisps);
   bg=mix(bg,b,blend.y*show*(.67+.24*gap));
   vec2 p=vec2(u.y*80.+t*.225,V.y*18.);
   float veil=smoothstep(.46,.82,clouds(p));
   float saddle=1.-smoothstep(.0,.18,abs(ground.y-.045+.13*(stream-.55)));
   return mix(bg,coolFog,.51*saddle*veil*show);
 }
`
