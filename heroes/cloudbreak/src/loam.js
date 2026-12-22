import * as T from 'three'
const {sqrt,sin,cos,floor,max,min,abs,PI,exp}=Math
const byte=x=>min(255,max(0,x))
// A 1.2 m repeat viewed from a moving wheel. Grain sizes are in metres.
// Carry mineral colour in RGB and small surface heights in their own tile.
// Generate once, including all mip levels. Never reseed during playback.
export function loam(random,noise){
 const N=768,n=N*N,r=random(614),ls=[4,9,17,37,79,185,312].map(x=>noise(x,N,r))
 const height=new Float32Array(n),tone=new Float32Array(n),tint=new Float32Array(n)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,large=ls[0](x,y),middle=ls[1](x,y),pile=ls[2](x,y)
  const coarse=ls[3](x,y),medium=ls[4](x,y),grain=ls[5](x,y),micro=ls[6](x,y)
  const mineral=middle+.36*coarse+.53*large
  const talus=grain+.76*micro
  const ridges=abs(middle+.14*coarse+.103*pile+.026*talus)
  const edge=max(0,1-ridges*18)*(.41+.57*large+.14*medium)
  const speckle=(r()+r()-1)
  const soil=large*22+middle*25+pile*37+coarse*29+medium*36
  height[i]=soil*.57+talus*18+speckle*12-edge*48
  tint[i]=7*min(.7,max(-.7,mineral))+.73*talus
  tone[i]=169+soil+talus*53+speckle*47-edge*74
 }
 // Broken shale, pale chips, sand and occlusion skirts. Iterate across
 // the wrap so every grain touches its own shadow on the adjacent repeat.
 function chip(x,y,R,v,w){
  const angle=r()*PI,co=cos(angle),si=sin(angle),thin=.37+.58*r(),crease=r()-.5
  const heat=(r()-.67)*22
  const k=R*1.56
  for(let j=floor(y-k);j<=y+k;j++)for(let i=floor(x-k);i<=x+k;i++){
   const dx=i-x,dy=j-y
   const u=(dx*co+dy*si)/R,q=(dy*co-dx*si)/(R*thin)
   const h=max(abs(q+.19*u),abs(u-.16*q),.79*abs(u+q+crease*.43),.872*abs(q-u-.32*crease))
   if(h>1.32)continue
   const p=((j+N)%N)*N+(i+N)%N
   const core=min(1,max(0,(1-h)*R*1.3)),shade=min(1,(1.32-h)*3.4)
   const crack=h<.94&&abs(q+.2*u+crease)<.048&&R>4
   const l=v-w*(h>.65?(h-.65)*.93:0)+6*sin(8*u+5*q)+(r()-.5)*16-(crack?23:0)
   tone[p]=min(228,tone[p]*(1-core)*(1-.26*shade)+core*l)
   tint[p]=tint[p]*(1-core)+heat*core
   height[p]+=core*w*(.77-.56*h+.17*abs(u))-.12*shade*w
  }
 }
 for(let i=0;i<270;i++){
  const x=r()*N,y=r()*N
  const R=1.8+r()**2*8.7
  chip(x,y,R,119+99*r(),52)
  for(let j=0;j<21;j++)chip(x+(r()-.5)*48,y+(r()-.5)*37,.56+r()**2*2.95,113+97*r(),26)
 }
 for(let i=0;i<8100;i++)chip(r()*N,r()*N,.52+r()**3*2.6,109+r()*118,22)
 const a=new Uint8Array(n*4),b=new Uint8Array(n*4)
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,k=i*4,v=tone[i],t=tint[i]
  const ax=(height[y*N+(x+1)%N]-height[y*N+(x+N-1)%N])*.020
  const ay=(height[(y+1)%N*N+x]-height[(y+N-1)%N*N+x])*.020
  const inv=127/sqrt(ax*ax+ay*ay+1)
  a[k]=byte(v+t);a[k+1]=byte(v);a[k+2]=byte(v-t);a[k+3]=255
  b[k]=byte(128-ax*inv);b[k+1]=byte(128-ay*inv);b[k+2]=byte(128+inv);b[k+3]=255
 }
 const wrap=p=>{
  const t=new T.DataTexture(p,N,N)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true
  return t
 }
 const map=wrap(a);map.colorSpace=T.SRGBColorSpace
 return {map,normalMap:wrap(b)}
}
// Consolidated, shallow tracks. Put broken tire marks on a slightly
// different curve to the rider's line. The sidewalls throw grit toward
// the outer ridge in turns. Station and lateral coordinates come from
// the bed mesh and are continuous over all fourteen trail sections.
export function tread(shader){
 shader.vertexShader='attribute vec2 pathCoord; varying vec2 pathHere;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npathHere=pathCoord;')
 shader.fragmentShader='varying vec2 pathHere;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
  vec4 fines=texture2D(map,vMapUv);
  vec2 second=mat2(.8,-.6,.6,.8)*vMapUv*1.75+vec2(.05,.79);
  vec4 sand=texture2D(map,second);
  float a=pathHere.x*.03739991254;
  float dist=pathHere.y;
  float side=sin(a*21.)*.087+.039*sin(a*57.+.81*sin(a*28.))+.028*sin(a*7.);
  float wh=dist-side;
  float fringe=smoothstep(.28,.87,abs(dist)+.26*(fines.g-.36));
  float width=.12+fwidth(dist)*.71;
  float packed=1.-smoothstep(.04,width,abs(wh)+.088*(sand.g-.36));
  float flake=clamp(.08+.08*fringe+.31*sand.g,.0,.55);
  vec3 ground=mix(fines.rgb,sand.rgb,flake);
  vec3 minerals=mix(ground,vec3(.368),.044+.16*packed);
  minerals*=vec3(.989,1.022,1.058);
  float load=clamp(.46+.53*sin(a*48.)+.44*sin(a*97.+dist*3.)+.25*cos(a*17.),.0,1.);
  // A broken paired chevron. Fade before its pitch drops below four pixels.
  float px=fwidth(pathHere.x);
  float visible=1.-smoothstep(.004,.016,px);
  float track=1.-smoothstep(.021,.037,abs(wh));
  float phase=pathHere.x*24.5-7.1*abs(wh)+.081*(fines.r-.45);
  float outside=1.-smoothstep(.002,.006,abs(wh));
  float mark=(1.-smoothstep(.075,.235,abs(fract(phase)-.5)))*track*(1.-outside);
  float print=visible*mark*load;
  float trench=1.-.31*print-.13*packed*load+.062*(1.-abs(wh)*2.)*packed;
  float skirt=1.-.129*smoothstep(.043,.104,abs(wh))*(1.-smoothstep(.12,.17,abs(wh)))*load;
  // Rough moss beyond the wheel tracks. Break up the topsoil with a
  // larger-scale pattern that cannot tile in the same direction as the grit.
  vec2 slopeST=vMapUv*.172+vec2(.17,.51);
  vec3 mottling=texture2D(map,slopeST).rgb;
  float humus=smoothstep(.6,1.3,abs(dist))*(1.-.23*load);
  float patina=smoothstep(.35,.75,.55*fines.g+.43*mottling.g+sand.g*.14);
  vec3 moss=mix(vec3(.68,.72,.72),vec3(1.26,1.52,.81),patina);
  minerals*=mix(vec3(1.),moss*(.71+.79*mottling.g),humus);
  diffuseColor.rgb*=minerals*skirt*trench;
 `)
}
