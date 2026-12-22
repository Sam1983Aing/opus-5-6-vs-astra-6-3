import * as T from 'three'
import {pass,draw} from '../bake.js'
import {vistaLookup,SUN} from '../vista.js'
import {lensGlsl} from './lens.js'
import {filmGlsl} from './film.js'
const space=`
uniform sampler2D D;uniform mat4 invP,camW;uniform vec3 eye;uniform vec2 nf;
float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
vec3 place(vec2 uv,float z){vec4 p=invP*vec4(vec3(uv,z)*2.-1.,1.);return (camW*vec4(p.xyz/p.w,1.)).xyz;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`
export function makePost(gpu,scene,cam,bike,key,vista,low){
 const half={type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}
 const main=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:low?2:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
 const mask=new T.WebGLRenderTarget(4,4,{depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
 // The big pool gets a real mirror: the rider is drawn once more, upside down below the water line.
 const mirror=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}),glass=new T.Group();glass.matrixAutoUpdate=false;scene.add(glass)
 const vol=new T.WebGLRenderTarget(4,4,half),volB=new T.WebGLRenderTarget(4,4,half),A=new T.WebGLRenderTarget(4,4,half),B=new T.WebGLRenderTarget(4,4,half)
 const mips=Array.from({length:6},()=>[new T.WebGLRenderTarget(4,4,half),new T.WebGLRenderTarget(4,4,half)])
 const u={D:{value:main.depthTexture},invP:{value:cam.projectionMatrixInverse},camW:{value:cam.matrixWorld},eye:{value:cam.position},nf:{value:new T.Vector2()},SUN:{value:SUN},vistaWide:{value:vista.wide},vistaFull:{value:vista.full},N3:{value:vista.noise}}
 // Sun shafts: march each view ray through the live shadow map.
 const shafts=pass(space+`#include <packing>
  uniform sampler2D S;uniform sampler3D N3;uniform mat4 toSun;uniform vec3 SUN,scroll;uniform float density,wind;
  void main(){float z=texture(D,vUv).r;vec3 p=place(vUv,z),r=p-eye;float len=min(length(r),34.);r=normalize(r);
   const int N=${low?14:26};float ds=len/float(N),t=ds*ign(gl_FragCoord.xy);float sum=0.,all=0.;
   for(int i=0;i<N;i++){vec3 q=eye+r*t;vec4 s=toSun*vec4(q,1.);vec3 c=s.xyz/s.w;vec2 e=abs(c.xy-.5)*2.;float lit=.4;
    if(max(e.x,e.y)<1.)lit=mix(step(c.z-.0008,unpackRGBAToDepth(texture(S,c.xy))),.4,smoothstep(.75,1.,max(e.x,e.y)));
    vec3 w=q+scroll;float n=texture(N3,w*vec3(.013,.02,.013)+vec3(wind*.004,0.,0.)).r*.6+texture(N3,w*.031+vec3(wind*.009,-wind*.002,0.)).r*.4;
    float d=smoothstep(.28,.8,n)*(1.4-.12*clamp(q.y,-3.,8.));sum+=lit*d*ds*exp(-t*.02);t+=ds;}
   float s=max(0.,dot(r,SUN));float ph=.10+1.15*pow(s,4.)+3.2*pow(s,24.);
   o=vec4(vec3(1.,.73,.45)*sum*density*ph,1.);}`,{...u,S:{value:null},toSun:{value:key.shadow.matrix},scroll:{value:new T.Vector3()},density:{value:.02},wind:{value:0}})
 const smoothVol=pass(`uniform sampler2D V,D;uniform vec2 px,nf;float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}
  void main(){float z=lin(texture(D,vUv).r);vec3 c=vec3(0);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=vUv+vec2(x,y)*px;float k=exp(-abs(lin(texture(D,u).r)-z)*1.2/(1.+z*.12));c+=texture(V,u).rgb*k;w+=k;}o=vec4(c/w,1.);}`,{V:{value:null},D:u.D,px:{value:new T.Vector2()},nf:u.nf})
 // Fog, shafts, rainbow and motion blur
 const resolve=pass(space+vistaLookup+`
  uniform sampler2D C,M,V;uniform mat4 PV;uniform vec3 delta,SUN,scroll;uniform float haze,bow,blur,wind,mirrored;uniform sampler2D Mi;
  float held(vec2 uv,float z){float m=texture(M,uv).r;return m<1.&&abs(lin(m)-lin(z))<.05+.012*lin(z)?1.:0.;}
  void main(){float z=texture(D,vUv).r;vec3 p=place(vUv,z),r=p-eye;float len=length(r);r/=len;
   float me=held(vUv,z);vec4 c4=texture(C,vUv);vec3 c=c4.rgb;float wetA=1.-c4.a,wetW=1.;
   if(blur>.002&&me<.5&&z<1.){vec4 b=PV*vec4(p+delta,1.);vec2 v=(vUv-(b.xy/b.w*.5+.5))*blur;float l=length(v);v*=min(1.,.075/max(l,1e-5));
    if(l>.0006){float j=ign(gl_FragCoord.xy)-.5,w=1./(1.+.30*max(c.r,max(c.g,c.b)));c*=w;for(int i=0;i<${low?7:16};i++){float t=(float(i)+.5+j)/${low?'7.':'16.'}-.5;vec2 q=vUv+v*t;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)continue;float zz=texture(D,q).r;float k=1.-held(q,zz);vec4 e4=texture(C,q);vec3 e=min(e4.rgb,vec3(24.));wetA+=(1.-e4.a)*k;wetW+=k;k/=1.+.30*max(e.r,max(e.g,e.b));c+=e*k;w+=k;}c/=w;}}
   // Pools mirror what really stands around them: follow the bounced ray through the depth buffer.
   // The water smears with the ground it lies on, or it looks like a layer pasted over it
   float pud=wetA/wetW;
   if(pud>.04&&z<1.&&me<.5&&len<30.){
    vec3 w=p+scroll,n=normalize(vec3(.0021*sin(w.x*15.+wind*5.)+.0016*sin(w.z*27.-wind*7.+w.x*9.),1.,.0021*sin(w.z*19.+wind*6.)+.0016*sin(w.x*29.+wind*4.)));
    vec3 q=reflect(r,n);float t=.03,step0=.035,last=0.,hit=0.;vec2 at=vec2(0);t+=step0*.5;
    for(int i=0;i<${low?20:34};i++){vec4 b=PV*vec4(p+q*t,1.);if(b.w<.05)break;vec2 e=b.xy/b.w*.5+.5;if(e.x<0.||e.x>1.||e.y<0.||e.y>1.)break;
     float zz=lin(texture(D,e).r),gap=b.w-zz;if(gap>.0&&gap<.05+t*.16){float lo=last,hi=t;for(int j=0;j<5;j++){float m=(lo+hi)*.5;vec4 bb=PV*vec4(p+q*m,1.);vec2 ee=bb.xy/bb.w*.5+.5;if(bb.w>lin(texture(D,ee).r))hi=m;else lo=m;at=ee;}hit=1.-smoothstep(.40,1.,gap/(.05+t*.16));break;}
     last=t;t+=step0;step0*=1.17;}
    // Thin things high above the water (grass tips) come back as dotted columns, so the reflection lets go of them with height
    hit*=1.-smoothstep(.22,.95,q.y*t);
    // and of single blades, which one ray meets and the next one misses
    if(hit>0.){vec2 ts=4./vec2(textureSize(D,0));float zh=lin(texture(D,at).r);hit*=1.-smoothstep(.10,.45,max(lin(texture(D,at+vec2(ts.x,0.)).r),lin(texture(D,at-vec2(ts.x,0.)).r))-zh);
     hit*=1.-smoothstep(.25,.80,lin(texture(D,at+vec2(0.,ts.y)).r)-zh);}
    float F=mix(.15,1.,pow(1.-max(0.,dot(-r,n)),3.2)),spin=6.2832*ign(gl_FragCoord.yx);
    vec4 mi=vec4(0.);if(mirrored>.5){for(int j=0;j<12;j++){float a=float(j)*2.39996+spin,f=sqrt((float(j)+.5)/12.);mi+=texture(Mi,vUv+(n.xz*vec2(1.0,1.7)+vec2(sin(w.z*61.+wind*9.)+sin(w.x*47.-wind*8.),sin(w.x*71.+wind*10.)+sin(w.z*53.+w.x*20.-wind*7.))*vec2(.0007,.0013))+f*vec2(cos(a)*.0026,sin(a)*.0070));}mi/=12.;}
    float still=1.-mi.a;c+=vista(normalize(vec3(q.x,max(.06,q.y),q.z)),2.)*.085*pud*(1.-hit)*still;
    if(hit>0.){vec2 e=abs(at-.5)*2.;hit*=1.-smoothstep(.82,1.,max(e.x,e.y));vec3 m=min(texture(C,at).rgb,vec3(12.));{float sp=min(.012,.0016+.0022*t),k0=6.2832*ign(gl_FragCoord.yx);for(int j=0;j<11;j++){float q0=float(j)*2.39996+k0,rr=sqrt((float(j)+.5)/11.)*sp;m+=min(texture(C,at+rr*vec2(cos(q0)*.6,sin(q0)*1.7)).rgb,vec3(12.));}m/=12.;}
     // Murky water gives back a soft, dull picture. The rider's own reflection is only a dark shape: seen from one side it would come out in pieces.
     float rider=held(at,texture(D,at).r),lum=dot(m,vec3(.3,.55,.15));m/=1.+1.5*lum;m=mix(m,vec3(.030,.025,.020)+m*.10,rider);hit*=still*(1.-rider);c=mix(c,c*(1.-F)*.55+m*F,hit*pud);}
    if(mi.a>.003){vec3 m=mi.rgb/mi.a;m/=1.+.5*dot(m,vec3(.3,.55,.15));c=mix(c,c*(1.-F)*.42+m*F*1.25,mi.a*pud);}
   }
   float fog=0.;vec3 air=vista(normalize(vec3(r.x,max(.035,r.y),r.z)),4.5);
   if(z<1.){float low=1.+.05*clamp(-p.y,0.,26.);fog=1.-exp(-pow(len*haze*low,1.55));}
   c=mix(c,air*.92,fog);
   // The last of the hillside goes into the cloud, so its edge never shows
   float edge=len;if(z>=1.){vec2 px=1./vec2(textureSize(D,0));float zn=min(min(texture(D,vUv+vec2(px.x,0.)).r,texture(D,vUv-vec2(px.x,0.)).r),min(texture(D,vUv+vec2(0.,px.y)).r,texture(D,vUv-vec2(0.,px.y)).r));edge=zn<1.?lin(zn):0.;}
   if(edge>46.)c=mix(c,mix(vista(r,0.),air*.78,smoothstep(.02,.30,r.z)),smoothstep(46.,82.,edge));
   c+=texture(V,vUv).rgb;
   // The rainbow belongs to the sky behind the mountain: 42 degrees from the point
   // opposite the sun, always behind every tree and rock, always the same strength.
   float back=z<1.?max(smoothstep(70.,190.,len),.22*smoothstep(54.,110.,len)):1.;
   if(back>0.){float ang=degrees(acos(clamp(dot(r,-SUN),-1.,1.))),x=(ang-40.4)/1.8,y=(53.6-ang)/3.3;
    vec3 one=vec3(exp(-pow((x-.95)*2.6,2.)),exp(-pow((x-.64)*2.9,2.)),exp(-pow((x-.24)*3.,2.)))+vec3(.32,.05,.5)*exp(-pow((x+.10)*3.6,2.));
    vec3 two=vec3(exp(-pow((y-1.)*2.8,2.)),exp(-pow((y-.62)*3.,2.)),exp(-pow((y-.24)*2.8,2.)));
    // Rain hangs in curtains, so the light in the bow breathes a little along its length.
    vec3 s=normalize(r+SUN*dot(r,-SUN)+1e-5);float curtain=.78+.22*sin(s.x*5.+1.)*sin(s.z*7.+s.y*3.);
    float low=smoothstep(-.10,.03,r.y)*mix(1.25,.72,smoothstep(.02,.42,r.y));
    float inside=smoothstep(1.,-.6,x)*smoothstep(-13.,0.,x),dark=smoothstep(.9,1.5,x)*smoothstep(1.2,.6,y);
    c*=1.-.10*dark*back*bow;
    c+=(one*vec3(.40,.33,.33)*curtain*low+two*.05*low+vec3(.058,.060,.062)*inside*.6)*bow*back;}
   o=vec4(c,1.);}`,{...u,C:{value:main.texture},M:{value:mask.depthTexture},V:{value:null},Mi:{value:mirror.texture},mirrored:{value:0},PV:{value:new T.Matrix4()},scroll:{value:new T.Vector3()},wind:{value:0},delta:{value:new T.Vector3()},haze:{value:.0105},bow:{value:1},blur:{value:1}})
 // Shallow focus, only while time is stopped
 const lensPass=pass(space+`uniform sampler2D C;uniform float focus,open;uniform vec2 px;
  float coc(vec2 uv){float d=lin(texture(D,uv).r);return clamp((d-focus)/d*open,-1.,1.);}
  void main(){float me=coc(vUv);vec3 c=texture(C,vUv).rgb;float w=1.;float R=17.;float j=ign(gl_FragCoord.xy)*.9;
   for(int i=1;i<64;i++){float f=sqrt(float(i)/64.);float a=float(i)*2.39996+j;vec2 q=vUv+vec2(cos(a),sin(a))*f*R*px;float k=coc(q);float reach=k<0.?abs(k):min(abs(k),max(0.,abs(me)));float g=smoothstep(f-.12,f+.04,reach);vec3 s=min(texture(C,q).rgb,vec3(18.));c+=s*g;w+=g;}o=vec4(c/w,1.);}`,{...u,C:{value:A.texture},focus:{value:4},open:{value:0},px:{value:new T.Vector2()}})
 // A single bright drop is hit by only a few of those samples and breaks into dots. Close the gaps.
 const fill=pass(space+`uniform sampler2D C;uniform float focus,open;uniform vec2 px;
  float coc(vec2 uv){float d=lin(texture(D,uv).r);return clamp((d-focus)/d*open,-1.,1.);}
  void main(){vec3 m=texture(C,vUv).rgb,c=m/(1.+max(m.r,max(m.g,m.b)));float w=1./(1.+max(m.r,max(m.g,m.b))),me=smoothstep(.25,.7,abs(coc(vUv)));
   if(me<.01){o=vec4(m,1.);return;}
   for(int i=0;i<20;i++){float a=float(i)*2.39996,f=sqrt((float(i)+.5)/20.)*4.2;vec2 q=vUv+vec2(cos(a),sin(a))*f*px;vec3 s=texture(C,q).rgb;float k=smoothstep(.2,.6,abs(coc(q)))/(1.+max(s.r,max(s.g,s.b)));c+=s*k;w+=k;}
   o=vec4(mix(m,c/w,me),1.);}`,{...u,C:{value:null},focus:{value:4},open:{value:0},px:{value:new T.Vector2()}})
 const down=pass(`uniform sampler2D C;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=texture(C,vUv+vec2(x,y)*px).rgb;float k=(x==0?2.:1.)*(y==0?2.:1.);if(first>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,3.2,l);k/=1.+l*.35;}s+=c*k;w+=k;}o=vec4(s/w,1.);}`,{C:{value:null},px:{value:new T.Vector2()},first:{value:0}})
 const upM=pass(`uniform sampler2D C,P;uniform vec2 px;void main(){vec3 s=vec3(0);float w=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float k=(x==0?2.:1.)*(y==0?2.:1.);s+=texture(P,vUv+vec2(x,y)*px).rgb*k;w+=k;}o=vec4(texture(C,vUv).rgb+s/w*.86,1.);}`,{C:{value:null},P:{value:null},px:{value:new T.Vector2()}})
 const final=pass(`uniform sampler2D C,G;uniform float exposure,time,still,aspect,fadeIn,shade;uniform vec2 side;
  float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  ${lensGlsl}
  ${filmGlsl}
  vec3 film(vec3 x){x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
  void main(){vec2 uv=vUv;if(sheet>.005)uv=fold(uv+wash(vUv,time)*vec2(1./aspect,1.));
   vec3 c=texture(C,uv).rgb;if(sheet>.005){float m=min(1.,length(uv-vUv)*22.);c=mix(c,texture(G,uv).rgb*.5+c*.5,m*.45)*(1.+.12*m);}
   if(filmy>.004){vec3 d=dirty(c,C,G,uv);c=mix(c,d,filmy);}
   if(wet>.004)c=beads(c,uv,C);
   c+=texture(G,uv).rgb*(.085+.05*still);
   c*=exposure;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.-.10*still);
   c*=mix(vec3(.93,.99,1.07),vec3(1.03,1.,.95),smoothstep(.02,.7,l));
   vec2 q=(vUv-.5)*vec2(min(aspect,1.6)/1.6,1.);c*=1.-dot(q,q)*(.62+.5*still);
   // Quiet the picture where the type sits
   c*=1.-shade*smoothstep(side.x,0.,vUv.x)*smoothstep(side.y,0.,vUv.y);
   c*=1.-.45*shade*smoothstep(.55,1.,vUv.x)*smoothstep(.24,0.,vUv.y);
   c=film(c*1.12);
   // The type at the top gets its own shade, after the curve, or a bright sky eats it
   c*=aspect<.85?1.-.62*smoothstep(.60,.86,vUv.y):1.-.50*smoothstep(.78,1.,vUv.y)*(.25+.75*smoothstep(.5,1.,vUv.x));c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
   c+=(hs(gl_FragCoord.xy+fract(time*7.13)*311.)-.5)*.022*(1.-l*.4);
   o=vec4(c*fadeIn,1.);}`,{C:{value:null},G:{value:null},exposure:{value:.8},time:{value:0},still:{value:0},wet:{value:0},sheet:{value:0},W:{value:null},FM:{value:null},filmy:{value:0},fpx:{value:new T.Vector2()},who:{value:new T.Vector3(.8,.5,.15)},aspect:{value:1},fadeIn:{value:0},shade:{value:.5},side:{value:new T.Vector2(.62,.95)}})
 let W=4,H=4
 function resize(w,h){W=w;H=h;main.setSize(w,h);const a=w>>1,b=h>>1;mask.setSize(w,h);mirror.setSize(a,b);for(const t of [vol,volB])t.setSize(a,b);A.setSize(w,h);B.setSize(w,h);mips.forEach(([p,q],i)=>{const x=Math.max(2,w>>(i+1)),y=Math.max(2,h>>(i+1));p.setSize(x,y);q.setSize(x,y)})}
 const set=(m,o)=>{for(const k in o)m.uniforms[k].value=o[k]}
 function render(s){
  cam.updateMatrixWorld();u.nf.value.set(cam.near,cam.far)
  gpu.setRenderTarget(main);gpu.render(scene,cam)
  // The rider is re-drawn depth only, so the blur knows what travels with the lens.
  const others=[],old=gpu.shadowMap.autoUpdate;gpu.shadowMap.autoUpdate=false
  for(const o of scene.children)if(o!==bike&&o!==glass&&o.visible&&!o.isLight){others.push(o);o.visible=false}
  scene.overrideMaterial=flat;const bg=scene.background;scene.background=null
  gpu.setRenderTarget(mask);gpu.clear();gpu.render(scene,cam)
  scene.overrideMaterial=null;const pool=s.pool??null;
  if(pool!==null){const {position:at}=key,rise=at.y,dark=key.shadow.intensity,ink=gpu.getClearColor(new T.Color()),alpha=gpu.getClearAlpha()
   glass.matrix.makeScale(1,-1,1).setPosition(0,2*pool,0);glass.add(bike);glass.updateMatrixWorld(true);at.y=2*key.target.position.y-rise;key.shadow.intensity=0;key.updateMatrixWorld()
   gpu.setClearColor(0,0);gpu.setRenderTarget(mirror);gpu.clear();gpu.render(scene,cam);gpu.setClearColor(ink,alpha)
   scene.add(bike);bike.updateMatrixWorld(true);at.y=rise;key.shadow.intensity=dark;key.updateMatrixWorld()}
  scene.background=bg;for(const o of others)o.visible=true;gpu.shadowMap.autoUpdate=old
  set(shafts,{S:key.shadow.map?.texture??null,density:s.density,wind:s.wind});shafts.uniforms.scroll.value.copy(s.scroll);draw(gpu,shafts,vol)
  set(smoothVol,{V:vol.texture});smoothVol.uniforms.px.value.set(1.5/vol.width,1.5/vol.height);draw(gpu,smoothVol,volB)
  resolve.uniforms.scroll.value.copy(s.scroll);set(resolve,{mirrored:pool!==null?1:0,wind:s.wind,V:volB.texture,haze:s.haze,bow:s.bow,blur:s.blur});resolve.uniforms.delta.value.copy(s.delta);resolve.uniforms.PV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);draw(gpu,resolve,A)
  if(s.stage){const c=gpu.autoClear;gpu.autoClear=false;gpu.setRenderTarget(A);gpu.render(s.stage,cam);gpu.autoClear=c}
  let src=A
  if(s.open>.01){set(lensPass,{focus:s.focus,open:s.open});lensPass.uniforms.px.value.set(H/900/W,H/900/H);draw(gpu,lensPass,B);set(fill,{C:B.texture,focus:s.focus,open:s.open});fill.uniforms.px.value.copy(lensPass.uniforms.px.value);draw(gpu,fill,A);src=A}
  let from=src
  mips.forEach(([p],i)=>{set(down,{C:from.texture,first:i?0:1});down.uniforms.px.value.set(1/from.width,1/from.height);draw(gpu,down,p);from=p})
  let up=mips[5][0];for(let i=4;i>=0;i--){const [p,q]=mips[i];set(upM,{C:p.texture,P:up.texture});upM.uniforms.px.value.set(1/up.width,1/up.height);draw(gpu,upM,q);up=q}
  set(final,{C:src.texture,G:up.texture,exposure:s.exposure,time:s.time,still:s.still,wet:s.lens,sheet:s.sheet,W:s.drops,aspect:W/H,fadeIn:s.fadeIn,shade:s.shade});final.uniforms.side.value.copy(s.side);set(final,{filmy:s.film?s.filmOn:0,FM:s.film?.texture??null});if(s.who)final.uniforms.who.value.copy(s.who);if(s.film)final.uniforms.fpx.value.set(1/s.film.width,1/s.film.height)
  draw(gpu,final,null)
 }
 const flat=new T.MeshBasicMaterial({side:T.DoubleSide})
 return {resize,render,main,nf:u.nf}
}
