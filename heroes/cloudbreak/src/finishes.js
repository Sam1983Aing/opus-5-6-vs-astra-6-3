import * as T from 'three'
import {residue,weatherVolume} from './residue.js'
import {dampness} from './damp.js'

// Share a small filtered field across the frame, hardware and rubber.
// Each texture lookup replaces eight corner hashes and trilinear interpolation.
const side=64
let seed=8706,firstFinish
const bytes=Uint8Array.from({length:side**3},()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>24))
const finishTile=new T.Data3DTexture(weatherVolume(side,bytes),side,side,side)
finishTile.format=T.RGBAFormat;finishTile.magFilter=T.LinearFilter
finishTile.minFilter=T.LinearMipmapLinearFilter;finishTile.generateMipmaps=true
finishTile.wrapS=finishTile.wrapT=finishTile.wrapR=T.RepeatWrapping
finishTile.needsUpdate=true

// Object-space marks survive merging individual tubes, including frame parts
// that have no usable UV chart. Independent charts keep the tread,
// saddle stitching and chain stamp attached through movement.
export function finish(m,kind){
 const shaderHead=`
 varying vec3 vFinish;
 // Surface gradient of a filtered height in metres. Screen-space
 // derivatives make the amplitude independent of the camera distance.
 vec3 reliefNormal(vec3 pos,vec3 n,float height){
   vec3 dx=dFdx(pos),dy=dFdy(pos);
   vec3 a=cross(dy,n),b=cross(n,dx);
   float det=dot(dx,a);
   vec3 slope=(dFdx(height)*a+dFdy(height)*b)*sign(det)/max(1.e-13,abs(det));
   return normalize(n-slope*min(1.,.34*inversesqrt(max(1.e-8,dot(slope,slope)))));
 }
 float hashGrain(vec3 p){
   p=fract(p*.1031);
   p+=dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 uniform highp sampler3D surfaceGrain;
 uniform float saturationLevel;
 float grit(vec3 p){return texture(surfaceGrain,(p+vec3(.5))/64.).r;}`
 const setup=`
 vec3 P=vFinish;
 float footprint=max(length(dFdx(P)),length(dFdy(P)));
 float detail=1.-smoothstep(.00061,.0027,footprint);
 float soft=1.-smoothstep(.0019,.007,footprint);
 float grain=hashGrain(floor(P*1450.));
 float clouds=grit(P*32.);
 float blemish=grit(P*209.);
 float micro=1.-smoothstep(.00023,.00076,footprint);
 float heightM=0.;
 float roughOffset=0.;`
 const changes={
  enamel:`
   float flake=smoothstep(.825,1.,grain)*micro;
   float mica=(grit(P*560.)-.5)*detail;
   diffuseColor.rgb*=.980+.025*clouds+.017*blemish*soft+.052*mica;
   diffuseColor.rgb+=vec3(.031,.022,.016)*flake*(.44+.56*clouds);
   roughOffset=.028*(clouds-.46)+.032*(blemish-.51)*soft+.067*mica-.092*flake;
   // Fine orange peel under a separately polished clear coat.
   heightM=detail*(.000028*grit(P*431.)+.000008*grit(P*1164.)*micro);
   // A resin coat over paired diagonal bundles on the graphite frame.
   float graphite=1.-smoothstep(.165,.245,max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b));
   vec2 weave=(P.xy+P.z*vec2(.41,-.72))*429.;
   // Filter the two yarn directions at grazing angles. Keep resin smooth
   // across the ridge while letting the reflected light pick up the weave.
   vec2 grainWidth=fwidth(weave);
   float twill=graphite*(1.-smoothstep(.151,.574,max(grainWidth.x,grainWidth.y)));
   float bundle=mod(floor(weave.x)+floor(weave.y),4.);
   vec2 xy=bundle<2.?weave:weave.yx;
   float crest=sin(3.14159*fract(xy.x));
   float tow=.185*(crest-.6366)+(bundle<2.?.062:-.062);
   float sheen=(bundle<2.?1.:-1.)*crest;
   diffuseColor.rgb*=1.+twill*tow;
   roughOffset+=twill*(.03-.047*crest+.023*sheen);
   // Bring the warp and weft back to the same height at each crossover.
   // The resin must not form a step where the yarn direction switches.
   float endFalloff=sin(3.14159*fract(xy.y));
   float lift=crest*crest*endFalloff*endFalloff;
   heightM+=.000005*twill*lift;`,
  grip:`
   float z=abs(P.z);
   float phi=atan(P.y-1.006-.027*z,P.x-.376+.132*z);
   vec2 f=vec2(z*292.+phi*4.45634,z*292.-phi*4.45634);
   vec2 k=abs(fract(f)-.5);
   float knit=smoothstep(.018,.164,min(k.x,k.y));
   float thumb=.5+.5*cos(phi+.51);
   float ribs=smoothstep(.17,.77,cos(3.141593*(z-.28)*711.));
   float emboss=mix(ribs,knit,smoothstep(.16,.43,thumb));
   diffuseColor.rgb*=1.06+.19*clouds+.16*(grain-.5)*micro+detail*(.43*emboss-.24);
   roughOffset=.123*detail*(.65-emboss)+.086*(blemish-.5);
   // The heel of the palm keeps moving over the ribs. A slight shine on
   // the high points leaves the recessed rubber dry and uninterrupted.
   float palm=1.-smoothstep(.019,.042,abs(z-.329));
   float sheen=palm*smoothstep(.05,.9,sin(phi+.45))*emboss*detail;
   roughOffset-=.098*sheen*(.8+.37*blemish);
   diffuseColor.rgb*=1.+.085*sheen;
   heightM=.00037*emboss*detail+.000056*grit(P*642.)*micro-.000037*sheen;`,
  stanchion:`
   float cut=P.x>.2?dot(P.xy,vec2(-.491,.871)):dot(P.xy,vec2(.96,.278));
   float polished=grit(vec3(cut*875.,P.x*7.,P.y*5.));
   roughOffset=.024*(clouds-.44)+.029*(blemish-.5)*soft+detail*(.054*(polished-.5)+.027*(grain-.5));
   float line=grit(vec3(cut*2516.,P.xy*8.));
   heightM=.0000035*detail*polished+.000002*micro*line;
   // Long burnished lines on the moving tube. Break up the lathe
   // marks without moving the highlight as the suspension compresses.
   vec2 axis=P.x>.2?vec2(.871,.491):vec2(.278,-.96);
   float across=dot(P.xy,axis);
   float brushed=grit(vec3(across*907.,P.z*984.,cut*6.))-.5;
   roughOffset+=micro*(.028*(line-.5)+.043*brushed);
   // Only the two polished fork shafts and the small rear piston pass
   // through a seal. Exclude matching anodised trim, rims and dials.
   vec2 q=P.xy-(P.x>.2?vec2(.63,.377):vec2(-.193,.612));
   vec2 along=P.x>.2?normalize(vec2(-.236,.419)):normalize(vec2(.256,.074));
   float run=dot(q,along);
   float rad=length(vec2(dot(q,vec2(along.y,-along.x)),abs(P.z)-(P.x>.2?.065:0.)));
   float shaft=1.-smoothstep(.00032,.00145,abs(rad-(P.x>.2?.0189:.0139)));
   float wiped=P.x>.2?run-.411:.063-run;
   float travelPath=shaft*(1.-smoothstep(-.002,.002,wiped));
   float trace=shaft*(1.-smoothstep(.0001,.0012,abs(wiped+.00032*brushed)));
   roughOffset+=soft*(.039*trace-.017*travelPath)+detail*.034*travelPath*brushed;
   diffuseColor.rgb*=1.-detail*.104*trace;
   diffuseColor.rgb*=.988+.024*clouds+.032*detail*(polished-.5);`,
  alloy:`
   float cut=dot(P,vec3(.492,.87,.085));
   float brushed=grit(vec3(cut*602.,P.x*9.,P.z*12.));
   float stria=sin(cut*5500.+brushed*2.)*.019*micro;
   float mill=grit(vec3(cut*2138.,P.y*11.,P.x*29.));
   roughOffset=.098*(mill-.5)*micro;
   heightM=.000011*brushed*detail+.000006*mill*micro;
   roughOffset+=.042*(clouds-.49)+.036*(blemish-.5)*soft+detail*(stria+.121*(brushed-.5)+.04*(grain-.5)*micro);
   diffuseColor.rgb*=.958+clouds*.075+.086*detail*(brushed-.5);
   // The measured contact point under either index finger. The angled
   // patch is confined to the forward lip of the lever, away from the tip.
   if(P.y>.932&&P.y<.996&&P.x>.381){
    float dz=abs(P.z)-.31222;
    vec3 delta=vec3(P.xy-vec2(.41239,.95990)+vec2(.467,.29)*dz,dz*.44);
    float touch=(1.-smoothstep(.002,.0075,length(delta)))*soft;
    roughOffset-=.056*touch;
    diffuseColor.rgb+=vec3(.006,.0055,.0045)*touch*(.6+.8*blemish);
   }
   // The two dimples follow each link in its own tangent plane. Ease out
   // the impression and pin-head oil mark as the link goes subpixel.
   if(vPad.x>3.45&&vPad.x<4.55){
    vec2 link=vec2(abs(vPad.x-4.),vPad.y)*20.;
    float radius=length(link-vec2(6.35,0.));
    float cup=1.-smoothstep(2.03,2.67,radius);
    float rim=1.-smoothstep(.03,.46,abs(radius-2.68));
    float stamp=1.-smoothstep(1.2,1.93,length(vec2(max(0.,link.x-1.46),link.y)));
    diffuseColor.rgb*=vec3(.91,.90,.88)*(1.+detail*(.066*rim-.23*cup-.093*stamp));
    roughOffset+=.031+.035*detail*(stamp-rim-cup);
    heightM+=detail*(.000039*rim-.000066*cup-.000062*stamp);
   }`,
  cover:`
   vec2 grid=(P.xz+vec2(.45,.0))*361.;
   grid.x+=mod(floor(grid.y),2.)*.5;
   float hole=1.-smoothstep(.07,.20,length(fract(grid)-.5));
   float panel=smoothstep(.026,.045,abs(P.z))*(1.-smoothstep(.056,.08,abs(P.z)));
   float textureAmount=detail*panel*hole;
   diffuseColor.rgb*=.85+.22*clouds+.16*(grain-.45)*detail-.54*textureAmount;
   // Double-needle binding on the cover. Use the rest chart so the
   // stitches follow the foam when the dropper is lowered.
   float inset=min(vPad.y,1.-vPad.y);
   float lineDist=abs(inset-.151);
   float seam=(1.-smoothstep(.002,.014,lineDist))*detail;
   float threadDist=min(lineDist,abs(inset-.191));
   float pitch=fract(vPad.x/.00385);
   float thickness=.0048*sqrt(max(0.,1.-pow(abs(pitch-.50)*2.33,2.)));
   float run=smoothstep(.013,.035,vPad.x)*(1.-smoothstep(.232,.257,vPad.x));
   float thread=(1.-smoothstep(thickness*.35,thickness+.002,threadDist))*micro*run;
   diffuseColor.rgb*=1.-.33*seam*run;
   diffuseColor.rgb+=vec3(.020,.018,.015)*thread;
   roughOffset=.085*(blemish-.52)+.175*textureAmount-.058*panel+.08*thread;
   heightM=.000076*grit(P*945.)*micro-.00022*textureAmount+.00031*thread-.00032*seam*run;`,
  casing:`
   float weave=sin(P.z*1550.+(P.x+P.y)*301.)*sin((P.y-P.x)*638.);
   diffuseColor.rgb*=.78+.3*clouds+(.31*(blemish-.35)+.14*weave)*soft;
   diffuseColor.rgb+=vec3(.005,.0038,.0023)*smoothstep(.57,.78,clouds*.37+blemish*.63);
   heightM=detail*(.000046*grit(P*911.)+.000025*blemish);
   roughOffset=.066*(clouds-.5)+.091*soft*(blemish-.5)+.097*detail*(grain-.5);`,
  track:`
   float radius=length(P.xy-vec2(P.x<0.?-.63:.63,P.x<0.?.358:.377));
   float lathe=grit(vec3(radius*938.,P.xy*2.));
   float grainLine=.12*(lathe-.46)+.031*sin(radius*3920.);
   float edge=P.x<0.?.100:.1015;
   float contact=smoothstep(edge-.015,edge-.012,radius)*(1.-smoothstep(edge-.0021,edge,radius));
   float score=grit(vec3(radius*2184.,P.xy*1.5));
   heightM=(.000005*lathe*detail+.000006*score*micro)*contact;
   roughOffset=.033*(clouds-.5)+detail*grainLine+.049*(blemish-.5)*soft-.052*contact+.119*micro*(score-.5)*contact;
   float sweep=grit(vec3(radius*313.,P.xy*3.4))-.5;
   float streak=.115*(lathe-.5)*detail+.19*sweep*soft;
   float burnish=contact*(.19+streak);
   diffuseColor.rgb*=.878+burnish+.046*(grain-.5)*micro;
   // The sweep left by the brake pad stops just inside the machined lip.
   float inner=abs(radius-edge+.0121);
   float ring=(1.-smoothstep(.00011,.00064,inner))*detail;
   float band=contact*detail*pow(abs(sin(3647.*radius+2.6*sweep)),12.);
   roughOffset+=-.35*streak+.057*ring-.027*band;
   diffuseColor.rgb*=1.+.067*band-.11*ring;
   heightM-=.000008*ring;`,
  sidewall:`
   vec2 centre=vec2(P.x>0.?.63:-.63,P.x>0.?.377:.358);
   vec2 wheel=P.xy-centre;
   float radial=length(wheel);
   float depth=centre.y-radial;
   float warp=sin(atan(wheel.y,wheel.x)*367.+radial*667.)*sin(P.z*1220.);
   float rib=sin(radial*3141.59265);
   float bead=smoothstep(.046,.052,depth);
   float ink=smoothstep(.075,.45,diffuseColor.r);
   heightM=detail*(.000062*bead*rib+.000083*ink+.000041*warp)
           +.000052*(grit(P*947.)-.5)*micro;
   float resin=grit(P*1220.)-.5;
   diffuseColor.rgb*=.87+.21*clouds+(.19*(blemish-.42)+.081*warp)*soft+.27*resin*detail;
   roughOffset=.076*(clouds-.49)+.066*(blemish-.51)*soft+.14*detail*resin-.098*ink;`,
  lug:`
   // Sipes are modelled. Dry grit settles along their flanks. The
   // top of each knob catches fine scuffs along the rolling direction.
   vec2 axle=vec2(P.x>0.?.63:-.63,P.x>0.?.377:.358);
   float crown=smoothstep(.033,.038,length(vec2(length(P.xy-axle)-axle.y+.039,P.z/.852)));
   float soil=smoothstep(.34,.80,clouds*.52+blemish*.48);
   float dust=soil*(1.-.78*crown)*(.84+.32*blemish);
   float scuff=grit(vec3(vPad.y*22.,vPad.x*3.,P.z*55.));
   float glaze=crown*detail*(scuff-.5);
   diffuseColor.rgb*=.75+.16*crown+.18*clouds+.32*(grain-.5)*micro+.24*glaze;
   diffuseColor.rgb+=vec3(.027,.016,.008)*dust;
   float stroke=grit(vec3(vPad.y*45.,vPad.x*3.8,P.z*116.));
   float drag=smoothstep(.68,.9,stroke)*micro*crown;
   roughOffset=.121*(blemish-.48)+.081*glaze-.079*crown+.055*dust-.112*drag;
   diffuseColor.rgb+=vec3(.008,.006,.005)*drag;
   heightM=.000075*grit(P*712.)*detail+.000057*glaze*micro;`
 }
 const wet=residue(kind)
 const extra=kind==='lug'||kind==='cover'||kind==='alloy'?'varying vec2 vPad;':''
 m.onBeforeCompile=shader=>{
  shader.uniforms.surfaceGrain={value:finishTile}
  shader.uniforms.saturationLevel=dampness
  shader.vertexShader=extra+'varying vec3 vFinish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFinish=position;'+(extra?'vPad=uv;':''))
  shader.fragmentShader=extra+shaderHead+'\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',setup+changes[kind]+wet+'\n#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+roughOffset,.1,.98);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>'+ (wet?'\nmetalnessFactor*=1.-.93*dirt;':''))
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=reliefNormal(-vViewPosition,normal,heightM);')
    .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
    #ifdef USE_CLEARCOAT
     clearcoatNormal=normalize(mix(clearcoatNormal,normal,.62));
    #endif`)
 }
 m.addEventListener('dispose',()=>{if(m===firstFinish)finishTile.dispose()})
 if(!firstFinish)firstFinish=m
 m.customProgramCacheKey=()=>('afterlift-finish-'+kind)
}
// The central blocks ramp up to a braking edge. The shoulders have a
// longer transverse cut. Each sipe has a lip, two walls and a recessed
// floor. A continuous perimeter keeps the cuts out of the sidewalls.
const moulds=new Map()
export function tread(row=0,hand=1){
 const id=2*row+(hand>0?1:0)
 if(!moulds.has(id)){
  const edge=[[-1,-.51],[-.59,-1],[.80,-1],[1,-.69],[1,.61],[.59,1],[-.8,1],[-1,.62]]
  const p=[],uv=[],idx=[]
  const crown=(u,w)=>.5-(row===0?.055:.025)*(.5+.5*u)-.023*w*w
  function band(points,h){
   const base=p.length/3
   for(const [u,w] of points){
    const i=p.length/3,j=base+(i-base+1)%points.length
    p.push(h(u,w),u*.5,w*.5)
    uv.push(u,w)
    if(base>0)idx.push(i-8,j-8,i,j-8,j,i)
   }
  }
  band(edge,()=>-.5)
  const shrink=k=>edge.map(([u,w])=>[u*k,w*k])
  band(shrink(.94),(u,w)=>crown(u,w)-.112)
  band(shrink(.816),crown)
  const cut=(a,b)=>[[-a,-b*.83],[-a*.57,-b],[a*.57,-b],[a,-b*.83],[a,b*.83],[a*.57,b],[-a*.57,b],[-a,b*.83]]
   .map(([u,w])=>[u+hand*(row===2?.27*w:-.22*w)+.055*Math.abs(w),w])
  const span=[.55,.515,.66][row],half=[.101,.099,.082][row]
  band(cut(half,span),crown)
  band(cut(half*.53,span-.06),(u,w)=>crown(u,w)-.18)
  for(let j=0;j<6;j++)idx.push(32,33+j,34+j)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  const result=g.toNonIndexed()
  result.computeVertexNormals()
  // Limit the bevel blend to the mould's outer rim. Keep the lip and
  // the floor sharp enough to resolve the depth at grazing incidence.
  const n=result.attributes.normal
  for(let i=0;i<32*3;i++){
   const pt=idx[i],ring=Math.floor(pt/8),j=pt%8
   const a=edge[(j+7)%8],b=edge[(j+1)%8]
   const x=ring===2?.9:ring===1?.18:0
   const target=new T.Vector3(x,(b[1]-a[1])*(1-x),(a[0]-b[0])*(1-x)).normalize()
   target.lerp(new T.Vector3().fromBufferAttribute(n,i),.67).normalize()
   n.setXYZ(i,target.x,target.y,target.z)
  }
  moulds.set(id,result);g.dispose()
 }
 return moulds.get(id).clone()
}
