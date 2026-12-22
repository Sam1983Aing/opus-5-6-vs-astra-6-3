import * as T from 'three'
import {L} from '../path.js'
// Shared by everything outdoors: sun shadow falls off to broken cloud shade
// beyond the shadow map, so the rider travels inside a moving patch of light.
// Where the bumps are finer than a pixel, their glints are spread into a wider shine instead of sparkling.
const calm='{vec3 nx=dFdx(normal),ny=dFdy(normal);float kernel=min(.36,1.05*(dot(nx,nx)+dot(ny,ny)));roughnessFactor=pow(clamp(pow(roughnessFactor,4.)+kernel,0.,1.),.25);}\n#include <lights_physical_fragment>'
// Sun on wet ground can be brighter than the picture can store, which turns into black specks. Roll it off first.
const tame='#include <opaque_fragment>\n{vec3 lit=clamp(gl_FragColor.rgb,0.,400.);float top=max(lit.r,max(lit.g,lit.b)),over=max(0.,top-1.6);gl_FragColor.rgb=lit*((top-over+over/(1.+over*.16))/max(top,1e-4));}'
export const shared={ride:{value:0},wind:{value:0},wet:{value:1},axle:{value:new T.Vector4(.6,0,0,1)},clear:{value:.7},sunView:{value:new T.Vector3()}}
T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(/return mix\( 1\.0, shadow, shadowIntensity \);/,
 'vec2 edgeOut=abs(shadowCoord.xy-.5)*2.;float away=smoothstep(.72,.98,max(edgeOut.x,edgeOut.y));return mix(mix(1.0,shadow,shadowIntensity),.5,away);')
{// Shadow edges: twelve turned taps instead of a square grid, so cloth and rock never show steps
 const c=T.ShaderChunk.shadowmap_pars_fragment,i=c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),j=c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',i)
 T.ShaderChunk.shadowmap_pars_fragment=c.slice(0,i)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));shadow=0.;
  for(int i=0;i<12;i++){float a=float(i)*2.39996+turn,r=sqrt((float(i)+.5)/12.)*2.3;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+r*vec2(cos(a),sin(a))/shadowMapSize,shadowCoord.z);}shadow/=12.;
 `+c.slice(j)}
const maps=(s,t,names)=>{for(const n of names){s.uniforms[n]={value:t[n]};s.uniforms[n+'N']={value:t[n+'N']}}}
const decl=names=>'uniform sampler2D '+names.flatMap(n=>[n,n+'N']).join(',')+';\n'
const helpers=`
 struct Skin{vec3 c;float h;vec3 n;float r;float ao;};
 Skin skin(sampler2D a,sampler2D b,vec2 u){vec4 p=texture2D(a,u),q=texture2D(b,u);vec2 t=q.xy*2.-1.;return Skin(p.rgb*p.rgb,p.a,vec3(t,sqrt(max(.05,1.-dot(t,t)))),q.b,q.a);}
 Skin blend(Skin a,Skin b,float w){float k=clamp((w*2.-1.)+(w>0.&&w<1.?(b.h-a.h)*1.6:0.)+.5,0.,1.);k=w<=0.?0.:w>=1.?1.:smoothstep(.25,.75,k);
  return Skin(mix(a.c,b.c,k),mix(a.h,b.h,k),mix(a.n,b.n,k),mix(a.r,b.r,k),mix(a.ao,b.ao,k));}
 float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
`
export function groundMaterial(t){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:0})
 const names=['soil','slate','duff']
 m.onBeforeCompile=s=>{
  maps(s,t,names);s.uniforms.ride=shared.ride;s.uniforms.axle=shared.axle
  s.vertexShader='attribute vec4 path;varying vec4 vPath;varying vec3 vAt,vUp,vRel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPath=path;vAt=position;vUp=normal;vRel=(modelMatrix*vec4(position,1.)).xyz;')
  s.fragmentShader='varying vec4 vPath;varying vec3 vAt,vUp,vRel;uniform float ride;uniform vec4 axle;\n'+decl(names)+helpers+`
  float wetGloss;
  // Rings where drops land on standing water
  vec2 rings(vec2 p,float t){vec2 g=vec2(0);for(int k=0;k<2;k++){vec2 q=p*(5.+2.3*float(k))+float(k)*7.7;vec2 i=floor(q);float ph=hs(i+3.1*float(k)),c=fract(t*(1.15+.5*ph)+ph),n=floor(t*(1.15+.5*ph)+ph);
   vec2 o=vec2(hs(i+n*1.7),hs(i+n*2.9+9.))*.5+.25;vec2 d=fract(q)-o;float r=length(d);float born=hs(i+n*3.3+4.);float w=step(.52,born)*mix(.5,1.,born)*sin((r-c*.42)*70.)*exp(-pow((r-c*.42)*17.,2.))*(1.-c)*(1.-c);g+=d/max(r,.02)*w;}return g;}
  `+s.fragmentShader
  .replace('#include <map_fragment>',`
   float d=vPath.x,u=abs(d),steep=1.-vUp.y;
   vec2 q=vAt.xz;
   float wob=vn(q*vec2(1.1,2.3))*.62+vn(q*4.1)*.26;
   float big=vn(q*.42);
   Skin dirt=skin(soil,soilN,q/${(L/90).toFixed(5)});
   Skin rockTop=skin(slate,slateN,q/${(L/56).toFixed(5)});
   Skin litter=skin(duff,duffN,q/${(L/108).toFixed(5)});
   // Far up the slope the repeat would show, so the tile melts into its own average there
   float afar=smoothstep(9.,30.,length(vRel));if(afar>0.){vec4 m0=textureLod(duff,q*.3,7.),m1=textureLod(soil,q*.3,7.);litter.c=mix(litter.c,m0.rgb*m0.rgb*(.7+.6*vn(q*1.3)),afar*.85);dirt.c=mix(dirt.c,m1.rgb*m1.rgb*(.7+.6*vn(q*1.1+7.)),afar*.75);litter.h=mix(litter.h,m0.a+.5*(vn(q*2.1)-.5),afar*.8);litter.n=normalize(mix(litter.n,vec3(0.,0.,1.),afar*.7));}
   // Walls project from the side so the face of the drop is not stretched.
   vec3 pw=pow(abs(vUp),vec3(5.));pw/=pw.x+pw.y+pw.z;
   if(pw.x+pw.z>.08){Skin a=skin(slate,slateN,vAt.zy*vec2(.30,.92)),b=skin(slate,slateN,vAt.xy*vec2(.30,.92));
    rockTop.c=rockTop.c*pw.y+a.c*pw.x+b.c*pw.z;rockTop.h=rockTop.h*pw.y+a.h*pw.x+b.h*pw.z;rockTop.n=vec3(rockTop.n.xy*pw.y,rockTop.n.z);rockTop.n.y+=a.n.x*pw.x;rockTop.n.x+=b.n.x*pw.z;rockTop.ao=rockTop.ao*pw.y+a.ao*pw.x+b.ao*pw.z;}
   float core=1.-smoothstep(.36,1.12,u+.55*(wob-.44));
   float plates=smoothstep(.50,.64,vn(q*vec2(.55,.8)+4.)+.10*(wob-.4)+.10*(1.-vPath.y));
   float bare=smoothstep(.16,.42,steep+.22*(big-.5));
   Skin side=blend(litter,dirt,(1.-vPath.y)*smoothstep(.35,.62,big)*.8);
   side=blend(side,rockTop,clamp(bare+(1.-vPath.y)*smoothstep(.60,.78,vn(q*.31+9.))*.9,0.,1.));
   Skin tread=blend(dirt,rockTop,clamp(plates+vPath.w+bare*.8,0.,1.));
   Skin g=blend(side,tread,core);
   // Two worn lines, polished by tyres
   float ruts=core*exp(-pow((u-.10-.05*wob)*7.,2.));
   g.c*=mix(vec3(1),vec3(.74,.72,.70),ruts*.7);
   // Leaves of moss creep in from the forest
   // The moss in the tile only survives in damp hollows, so the repeat never shows
   float leafy=smoothstep(.004,.03,g.c.g-max(g.c.r,g.c.b)),damp=smoothstep(.42,.68,vn(q*.23+31.)*.7+.3*vn(q*.9+3.));g.c=mix(g.c,vec3(dot(g.c,vec3(.4,.5,.1)))*vec3(1.05,.80,.52),leafy*(1.-damp)*.92);g.c=mix(g.c,vec3(dot(g.c,vec3(.35,.5,.15)))*vec3(1.02,1.02,.62),leafy*damp*.55);
   vec3 col=g.c*mix(1.,.72+.6*vn(q*.17+3.),.8);
   col=mix(col,col*vec3(.72,.86,.55),(1.-core)*vPath.y*.35);
   float cav=clamp(1.-g.h*1.25,0.,1.);
   float soak=clamp(.74+.45*vn(q*vec2(.35,1.3)+20.)+.35*cav,0.,1.);
   float run=core*smoothstep(.52,.74,vn(q*vec2(.45,5.2)+2.*wob))*smoothstep(.10,.55,cav+.2);
   float level=mix(vPath.z*(1.-smoothstep(.55,1.15,u+.45*(wob-.44))),vPath.z,clamp(vPath.z-1.,0.,1.));
   float pool=smoothstep(.0,.16,level*1.02-g.h*.62-.12);
   pool=max(pool,run*.85*(1.-smoothstep(.45,.6,g.h)));
   pool*=1.-smoothstep(.012,.07,steep)*.88;
   col*=mix(1.,.40,soak);col=mix(col,col*vec3(.42,.40,.36),pool);
   float micro=mix(1.,g.ao,.85);
   diffuseColor.rgb=col*micro;
   wetGloss=pool;
   float gloss=mix(g.r*.86,mix(.25,.11,soak*cav),soak*.92);
   vec3 tilt=mix(vec3(g.n.xy*mix(1.25,.95,core),1.),vec3(0,0,1),pool*.96);
   // Soaked ground carries a film of water, and far away its grains are smaller than a pixel: both calm the glints
   tilt.xy*=1.-soak*(.18+.50*smoothstep(.004,.022,length(fwidth(q))));
   if(pool>.02&&length(vRel)<13.){tilt.xy+=rings(q,ride)*.17*pool;
    // Open water is never a sheet of glass: slow chop breaks the sun into sparkles
    if(vPath.z>1.5)tilt.xy+=(vec2(vn(q*vec2(5.,8.)+ride*.9),vn(q*vec2(6.,9.)+17.-ride*.8))-.5)*.11+(vec2(vn(q*23.-ride*1.6),vn(q*23.+31.+ride*1.4))-.5)*.10;
    // The wheels push a bow wave and leave chop behind them
    float back=-vRel.x,off=vRel.z-axle.y*vRel.x*.6,near=exp(-max(0.,back-.6)*.75)*smoothstep(-1.15,-.7,back)*exp(-off*off*1.5);
    float vee=abs(off)-.30*max(0.,back+.9);tilt.y+=sign(off)*(sin(vee*21.)*exp(-vee*vee*16.)*.40)*near*step(1.5,vPath.z)*axle.w;
    tilt.xy+=(vec2(vn(q*13.+ride*1.7),vn(q*13.+40.-ride*1.9))-.5)*.75*near*step(1.5,vPath.z)*axle.w;}
   // Foam trails behind each wheel and breaks up as it drifts apart
   if(vPath.z>1.5&&length(vRel)<13.){float bk=-vRel.x,of=vRel.z-axle.y*vRel.x*.6,sp=.10+.17*max(0.,bk+.8),lane=exp(-of*of/(sp*sp))*smoothstep(-1.1,-.6,bk)*exp(-max(0.,bk)*.42)*axle.w;
    float foam=smoothstep(.62-.30*lane,.80-.22*lane,vn(q*17.)*.5+.32*vn(q*41.+5.)+.18*vn(q*90.))*smoothstep(.10,.55,lane);col=mix(col,vec3(.50,.43,.35),foam*.55);diffuseColor.rgb=col;pool*=1.-.55*foam;wetGloss=pool;}
   // Silt hangs in the big pool
   float silt=clamp(vPath.z-2.,0.,1.);col=mix(col,vec3(.085,.062,.042),silt*pool*.75);diffuseColor.rgb=mix(diffuseColor.rgb,col,silt*pool);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(gloss,.035+.045*step(1.5,vPath.z),pool);').replace('#include <lights_physical_fragment>',calm).replace('#include <opaque_fragment>',tame)
  .replace('#include <normal_fragment_maps>',`
   vec3 wn=normalize(vUp);wn=normalize(wn*tilt.z+vec3(tilt.x,0.,0.)+vec3(0.,0.,tilt.y)-wn*dot(wn,vec3(tilt.x,0.,tilt.y)));
   normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
  .replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=1.-.96*smoothstep(.35,.9,wetGloss);')
  .replace('#include <aomap_fragment>',`#include <aomap_fragment>
   // Contact shade under each tyre and a soft pool below the bike
   vec2 e=vec2(abs(vRel.x)-axle.x,vRel.z-axle.y*vRel.x);
   float under=(1.-.8*axle.w*exp(-dot(e*vec2(9.,30.),e)))*(1.-.42*axle.w*exp(-dot(vRel.xz*vec2(1.5,5.),vRel.xz)));
   float shade=mix(1.,.8,vPath.y)*under;
   reflectedLight.indirectDiffuse*=shade*micro;reflectedLight.indirectSpecular*=shade*mix(micro,1.,pool)*mix(.75,1.,pool);
   reflectedLight.directDiffuse*=under;`)
 }
 return m
}
export function rockMaterial(t){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.5})
 m.onBeforeCompile=s=>{
  maps(s,t,['slate','duff'])
  s.vertexShader='varying vec3 vAt,vUp;varying float vShade;attribute float occ;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vShade=occ;
   #ifdef USE_INSTANCING
    vAt=(instanceMatrix*vec4(position,1.)).xyz;
   #else
    vAt=position;
   #endif
   vUp=inverseTransformDirection(transformedNormal,viewMatrix);`)
  s.fragmentShader='varying vec3 vAt,vUp;varying float vShade;\n'+decl(['slate','duff'])+helpers+s.fragmentShader
  .replace('#include <map_fragment>',`
   vec3 wn=normalize(vUp),w=pow(abs(wn),vec3(4.));w/=w.x+w.y+w.z;
   Skin a=skin(slate,slateN,vAt.zy/1.9),b=skin(slate,slateN,vAt.xz/1.9),c=skin(slate,slateN,vAt.xy/1.9);
   vec3 col=a.c*w.x+b.c*w.y+c.c*w.z;float ao=a.ao*w.x+b.ao*w.y+c.ao*w.z;float hh=a.h*w.x+b.h*w.y+c.h*w.z;
   vec3 bump=vec3(0.,a.n.y,a.n.x)*w.x+vec3(b.n.x,0.,b.n.y)*w.y+vec3(c.n.x,c.n.y,0.)*w.z;
   Skin mo=skin(duff,duffN,vAt.xz/1.55+.31);
   float grow=smoothstep(.62,.93,wn.y+.45*(vn(vAt.xz*2.3)-.5)+.42*(vn(vAt.xz*11.)-.5)+.3*(hh-.5))*smoothstep(.50,.72,vn(vAt.xz*.6+5.)*.8+.2*vn(vAt.xz*5.));
   vec3 green=mix(vec3(.035,.055,.014),vec3(.105,.125,.042),mo.h);
   col=mix(col*vColor*mix(.5,.72,vn(vAt.xz*1.7)),green,grow);
   col*=mix(.35,1.,vShade);
   diffuseColor.rgb=col*mix(1.,ao,.8);
   float gloss=mix(mix(.22,.42,hh),.8,grow);`)
  .replace('#include <color_fragment>','')
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=gloss;').replace('#include <lights_physical_fragment>',calm).replace('#include <opaque_fragment>',tame)
  .replace('#include <normal_fragment_maps>','wn=normalize(wn+bump*mix(1.15,.5,grow));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
  .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=ao*vShade;reflectedLight.indirectSpecular*=ao*vShade*mix(1.,.3,grow);')
 }
 m.vertexColors=false
 return m
}
export function barkMaterial(t){
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.75})
 m.onBeforeCompile=s=>{
  maps(s,t,['bark']);s.uniforms.wind=shared.wind
  s.vertexShader='varying vec2 vB;varying vec3 vT;uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vB=uv;
   #ifdef USE_INSTANCING
    vB.y*=length(instanceMatrix[1].xyz);vec3 org=instanceMatrix[3].xyz;transformed.x+=.0035*position.y*position.y*position.y*sin(wind*.9+org.x*.4+org.z*.7);
   #endif
   vec3 wn=inverseTransformDirection(transformedNormal,viewMatrix);vT=normalize(cross(vec3(0,1,0),wn));`)
  s.fragmentShader='varying vec2 vB;varying vec3 vT;\n'+decl(['bark'])+helpers+s.fragmentShader
  .replace('#include <map_fragment>',`Skin b=skin(bark,barkN,vB*vec2(1.,.55));
   float foot=smoothstep(2.4,.1,vB.y);vec3 col=mix(b.c,b.c*vec3(.55,.85,.35)+vec3(.012,.022,.0),foot*smoothstep(.3,.7,vn(vB*vec2(5.,1.4))));
   diffuseColor.rgb=col*mix(.35,1.,b.ao)*.62;`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.42,.8,b.h);')
  .replace('#include <normal_fragment_maps>','vec3 wn=inverseTransformDirection(normal,viewMatrix);wn=normalize(wn+normalize(vT)*b.n.x*1.1+vec3(0.,b.n.y*1.1,0.));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')
  .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=.6*b.ao;reflectedLight.indirectSpecular*=.45*b.ao;')
 }
 return m
}
// Needles, fronds and grass. Thin tissue passes the low sun, so foliage between
// the camera and the light glows instead of going black.
export function leafMaterial(map,{sway=.02,glow=1.3,cut=.42,shine=.5,near=0,edge=0,solid=.17}={}){
 const m=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:shine,alphaTest:cut,alphaToCoverage:true})
 const move=`
   #ifdef USE_INSTANCING
    vec3 org=instanceMatrix[3].xyz;float ph=org.x*.41+org.z*.73;
    float b=color.b;transformed.x+=${sway.toFixed(3)}*b*(sin(wind*1.7+ph+position.y*3.)+.5*sin(wind*4.1+ph*2.3+position.x*9.));
    transformed.y+=${(sway*.6).toFixed(3)}*b*sin(wind*2.3+ph*1.7+position.z*7.);
   #endif`
 m.onBeforeCompile=s=>{
  s.uniforms.wind=shared.wind;s.uniforms.clear=shared.clear
  s.vertexShader='uniform float wind;varying vec2 vInk;attribute vec3 ink;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvInk=ink.xy;'+move.replaceAll('color.b','ink.z'))
  s.fragmentShader='varying vec2 vInk;uniform float clear;\n'+s.fragmentShader
  .replace('#include <map_fragment>',`if(length(vViewPosition)<max(clear,${near.toFixed(1)}))discard;
   #include <map_fragment>
   // Keep thin needles solid as the texture shrinks
   {vec2 px=vMapUv*vec2(textureSize(map,0));float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a*=1.+lod*${solid};}
   ${edge?`// A flat bough seen edge-on is only a brown plank, so it fades out as it turns away
   {vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(${(edge*.25).toFixed(2)},${edge.toFixed(2)},abs(dot(fn,normalize(vViewPosition)))+smoothstep(16.,34.,length(vViewPosition)));}`:''}
   diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.35,.5,.15)))*vec3(1.02,1.,.90),diffuseColor.rgb,.66)*vInk.x;`)
  .replace('#include <alphatest_fragment>',`diffuseColor.a=clamp((diffuseColor.a-${cut.toFixed(2)})/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.);if(diffuseColor.a<=.01)discard;`)
  .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection=1.;'))
  .replace('#include <lights_physical_pars_fragment>',T.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
    float back=saturate(dot(-geometryNormal,directLight.direction));float through=pow(saturate(dot(-geometryViewDir,directLight.direction)),5.);
    reflectedLight.directDiffuse+=(irradiance+directLight.color*(back*.30+through*${(glow*1.9).toFixed(2)})*vec3(1.05,1.,.55))*BRDF_Lambert(material.diffuseColor);`))
  .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vInk.y;reflectedLight.indirectSpecular*=vInk.y*'+(edge?'.05':'.5')+';reflectedLight.directSpecular=min(reflectedLight.directSpecular*'+(edge?'.10':'.22')+',vec3(.35));')
 }
 m.customProgramCacheKey=()=>'leaf'+sway+glow+cut+shine+near+edge+solid
 return m
}
