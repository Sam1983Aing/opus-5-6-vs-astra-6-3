// Rain, tyre spray, mud and mist. Every particle is a closed-form arc of ride
// time, so when the clock stops the water hangs in the air as real round drops.
import * as T from 'three'
import {L,line,track,trailPressure,airborne,toLip,AIR,smooth,mod,yaw,bankAt,puddle,POOLS,LIP} from '../path.js'
import {timeAt,velocity} from '../pace.js'
import {random} from '../world/ground.js'
import {vistaLookup,SUN} from '../vista.js'
import {makeSheets} from './sheet.js'
import {makeSpume} from './spume.js'
const {floor,sin,cos,PI,max,min,hypot}=Math
export const FALL=8.2,BOX=new T.Vector3(17,9,17)
const lens=`
 uniform vec3 SUN;uniform mat4 camWorld;varying vec2 q;varying float stretch,fade,tone;varying vec3 vV;
`+vistaLookup+`
 uniform sampler2D D;
 void main(){
  if(gl_FragCoord.z>texelFetch(D,ivec2(gl_FragCoord.xy),0).r)discard;
  // q.x runs along the streak, q.y across it. The ends stay round.
  float half_=stretch;float a=max(0.,abs(q.x)-half_)*sign(q.x);vec2 s=vec2(a,q.y);float r=dot(s,s);if(r>1.)discard;
  float z=sqrt(1.-r);vec3 n=normalize(AXIS*s.x+ACROSS*s.y+vec3(0.,0.,z));
  vec3 v=normalize(vV),t=refract(v,n,.75);vec3 w=normalize((camWorld*vec4(normalize(mix(t,-n,.38)),0.)).xyz);
  vec3 up=normalize((camWorld*vec4(reflect(v,n),0.)).xyz);
  float f=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);
  vec3 inside=vista(w,2.),c=mix(inside*1.05,vista(up,1.),f);
  vec3 view=normalize((camWorld*vec4(v,0.)).xyz);float to=max(0.,dot(view,SUN));
  float glint=pow(max(0.,dot(w,SUN)),90.)*26.+pow(max(0.,dot(up,SUN)),500.)*60.;
  c+=vec3(1.,.74,.46)*(glint/(1.+half_*.9)+pow(to,7.)*2.1+.10);
  float edge=smoothstep(1.,.72,r);
  float thin=1./(1.+half_*.62);
  // A fast drop is a blur, so it thins out toward both ends instead of stopping like a dash
  float ends=abs(q.x)/(1.+stretch);edge*=mix(1.,1.-ends*ends,smoothstep(.8,3.5,stretch));
  gl_FragColor=vec4(c*tone,edge*fade*mix(.96,.46,smoothstep(0.,3.,half_))*mix(1.,thin,.72));
 }`
const quad=()=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);return g}
const streak=`
  // Build a capsule between where the drop is and where it was half a shutter ago.
  vec4 A=viewMatrix*vec4(P,1.),B=viewMatrix*vec4(P-V*shutter,1.);
  vec3 mid=.5*(A.xyz+B.xyz);vec2 along=A.xy/-A.z-B.xy/-B.z;along*=-mid.z;float len=length(along);
  float px=-mid.z*pixel;float R=max(radius,px*.55);fade*=min(1.,radius*radius/(R*R)*1.6+.12);
  vec2 dir=len>1e-5?along/len:vec2(0.,1.);stretch=.5*len/R;
  AXIS=vec3(dir,0.);ACROSS=vec3(-dir.y,dir.x,0.);
  q=vec2(position.x*(1.+stretch),position.y);
  vec3 at=mid+vec3(dir*q.x*R+ACROSS.xy*q.y*R,0.);vV=at;
  gl_Position=projectionMatrix*vec4(at,1.);
`
const common='uniform float shutter,pixel;varying vec2 q;varying float stretch,fade,tone;varying vec3 vV;varying vec3 AXIS,ACROSS;\n'
const frag='varying vec3 AXIS,ACROSS;\n'+lens
export function makeWater(scene,vista,low){
 // Drawn after the motion blur, or the blur would smear every drop into the ground behind it.
 const stage=new T.Scene()
 const base={D:{value:null},nf:{value:new T.Vector2(.1,900)},vistaWide:{value:vista.wide},vistaFull:{value:vista.full},SUN:{value:SUN},camWorld:{value:new T.Matrix4()},shutter:{value:.01},pixel:{value:.001}}
 const opts={transparent:true,depthWrite:false,blending:T.NormalBlending}
 // RAIN
 const rain=quad(),count=low?1500:3800,r=random(77),seeds=new Float32Array(count*4)
 for(let i=0;i<seeds.length;i++)seeds[i]=r()
 rain.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));rain.instanceCount=count
 const ru={...base,scroll:{value:new T.Vector3()},vel:{value:new T.Vector3()},box:{value:BOX},amount:{value:1},centre:{value:new T.Vector3()}}
 const rainMat=new T.ShaderMaterial({...opts,uniforms:ru,vertexShader:common+`attribute vec4 seed;uniform vec3 scroll,vel,box,centre;uniform float amount;
  void main(){vec3 P=mod(seed.xyz*box-scroll-centre+box*.5,box)-box*.5+centre;vec3 V=vel*(.9+.2*seed.w);float radius=mix(.0011,.0031,seed.w*seed.w*seed.w);
   vec3 e=abs(P-centre)/box*2.;fade=(1.-smoothstep(.8,1.,max(e.x,max(e.y,e.z))))*step(fract(seed.w*17.3),amount);
   // Moving rain close to the lens smears into dashes. Stopped rain may hang right in front of it.
   float near=length(P-cameraPosition),go=min(1.,shutter*78.);fade*=smoothstep(mix(.35,1.8,go),mix(.9,4.6,go),near)*mix(1.,.35+.5*seed.x,go);radius*=mix(1.,.72,go);tone=1.;${streak}
   if(fade<.004)gl_Position=vec4(2.,2.,2.,1.);}`,fragmentShader:frag})
 const rainMesh=new T.Mesh(rain,rainMat);rainMesh.frustumCulled=false;rainMesh.renderOrder=6;stage.add(rainMesh)
 // SPRAY: launched by station, simulated by ride time
 const groups=low?[[0,420,3.1],[1,130,3.0],[2,46,3.4],[3,3800,0]]:[[0,1900,3.1],[1,520,3.0],[2,90,3.4],[3,14000,0]]
 const total=groups.reduce((a,g)=>a+g[1],0),spray=quad()
 const A0=new Float32Array(total*4),A1=new Float32Array(total*4),A2=new Float32Array(total*4)
 const attr=[A0,A1,A2].map((a,i)=>{const b=new T.InstancedBufferAttribute(a,4);b.setUsage(T.DynamicDrawUsage);spray.setAttribute('a'+i,b);return b})
 spray.instanceCount=total
 const su={...base,here:{value:new T.Vector3()},now:{value:0},ride:{value:new T.Vector3()}}
 const sprayMat=new T.ShaderMaterial({...opts,uniforms:su,vertexShader:common+`attribute vec4 a0,a1,a2;uniform vec3 here,ride;uniform float now;varying float mud;
  void main(){float t=now-a0.w,drag=exp(-t*.55);vec3 off=vec3(a1.x*t*drag,a1.y*t-4.905*t*t,a1.z*t*drag);vec3 P=a0.xyz-here+off;vec3 V=vec3(a1.x*drag,a1.y-9.81*t,a1.z*drag)-ride;
   float h=off.y-a2.x*off.x+a2.w;float radius=a1.w;mud=a2.y;tone=a2.y<-.5?mix(.5,1.35,a2.z):1.;fade=step(0.,t)*smoothstep(0.,.02,t)*smoothstep(-.03,.03,h)*smoothstep(1.5,1.1,t)*step(.0001,radius);
   float go=a2.y<-.5?0.:min(1.,shutter*78.),near=length(P-cameraPosition);fade*=smoothstep(mix(.3,1.6,go),mix(.7,3.8,go),near)*mix(1.,.62,go);radius*=mix(1.,.75,go);${streak.replace('V*shutter','V*shutter*(a2.y<-.5?.85:1.)')}
   if(mud>.5)fade*=mix(1.,.12,smoothstep(1.5,5.,stretch));
   if(fade<.004)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:frag.replace('varying vec3 AXIS','varying float mud;varying vec3 AXIS').replace(/gl_FragColor=(.*);\n/,(m,e)=>`gl_FragColor=${e};if(mud<-.5){vec3 air=vista(vec3(view.x,.45,view.z),5.)*1.15+vec3(1.,.80,.56)*(.16+1.9*pow(to,3.)+4.*pow(to,14.));vec3 silt=mud<-1.5?mix(vec3(1.),vec3(.74,.60,.46),fract(tone*7.)):vec3(1.);gl_FragColor=vec4(mix(c*.8,air,.70)*tone*silt,smoothstep(1.,.05,r)*mix(1.,.20+.45*smoothstep(.35,.9,r)+.7*smoothstep(.35,.03,dot(s-vec2(.2,.35),s-vec2(.2,.35))),smoothstep(1.,3.,1./max(1e-4,fwidth(q.y))))*mix(1.,pow(1.-ends*ends,1.5),smoothstep(.4,2.,stretch))*fade*mix(.86,.20,smoothstep(0.,5.,stretch)));}if(mud>.5)gl_FragColor=vec4(mix(vec3(.022,.017,.012),vec3(.095,.072,.050),z*.5+.5*max(0.,n.y))+c*.05,edge*fade);\n`)})
 const sprayMesh=new T.Mesh(spray,sprayMat);sprayMesh.frustumCulled=false;sprayMesh.renderOrder=5;stage.add(sprayMesh)
 // MIST rolled up behind the tyre and burst at the landing
 const mistN=low?60:150,mist=quad(),M0=new Float32Array(mistN*4),M1=new Float32Array(mistN*4)
 const mattr=[M0,M1].map((a,i)=>{const b=new T.InstancedBufferAttribute(a,4);b.setUsage(T.DynamicDrawUsage);mist.setAttribute('a'+i,b);return b});mist.instanceCount=mistN
 const mu={...base,here:su.here,now:su.now}
 const mistMat=new T.ShaderMaterial({...opts,uniforms:mu,vertexShader:`attribute vec4 a0,a1;uniform vec3 here;uniform float now;varying vec2 q;varying float fade,sd;varying vec3 vV;
  void main(){float t=now-a0.w,k=1.-exp(-t*2.2);vec3 P=a0.xyz-here+vec3(a1.x*k*.45,a1.y*k*.45-.10*t*t,a1.z*k*.45);float R=.10+.62*(1.-exp(-t*1.7));vec4 c=viewMatrix*vec4(P,1.);q=position.xy;sd=a1.w;
   float s=sin(sd*40.+t*.7),o=cos(sd*40.+t*.7);c.xy+=mat2(o,s,-s,o)*q*R;vV=c.xyz;fade=step(0.,t)*smoothstep(0.,.10,t)*exp(-t*2.3)*fract(sd*7.)*smoothstep(.5,1.5,-c.z)*(a1.w>0.?1.:0.);gl_Position=projectionMatrix*c;if(fade<.003||t>2.4)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader:`uniform vec3 SUN;uniform mat4 camWorld;uniform sampler2D D;uniform vec2 nf;varying vec2 q;varying float fade,sd;varying vec3 vV;
  float lin(float z){return nf.x*nf.y/(nf.y-z*(nf.y-nf.x));}`+vistaLookup+`
  float hs(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
  void main(){float r=dot(q,q);if(r>1.)discard;float soft=smoothstep(0.,.35,lin(texelFetch(D,ivec2(gl_FragCoord.xy),0).r)+vV.z);if(soft<=0.)discard;vec2 p=q*1.7+sd*50.;float n=vn(p)*.55+vn(p*2.3)*.3+vn(p*5.1)*.15;
   vec3 w=normalize((camWorld*vec4(normalize(vV),0.)).xyz);float s=max(0.,dot(w,SUN));
   vec3 c=vista(vec3(w.x,max(.25,w.y),w.z),5.)*vec3(.80,.86,.92)+vec3(1.,.90,.79)*(.08+1.5*pow(s,4.));
   gl_FragColor=vec4(c,soft*fade*.32*smoothstep(1.,.0,r)*smoothstep(.18,.9,n));}`})
 const mistMesh=new T.Mesh(mist,mistMat);mistMesh.frustumCulled=false;mistMesh.renderOrder=4;stage.add(mistMesh)
 const sheets=makeSheets(base,low);stage.add(sheets.group);const spume=makeSpume(base,low);stage.add(spume.group)
 const pool=[];const rr=random(31)
 for(const [kind,n,gapM] of groups)for(let i=0;i<n;i++)pool.push({kind,gap:gapM*(.9+.2*rr()),phase:(i+rr())/n,s:Array.from({length:7},rr),id:NaN})
 const mpool=Array.from({length:mistN},(_,i)=>({burst:i>mistN*.5,gap:12+4*rr(),phase:(i+rr())/(mistN*.5),s:Array.from({length:7},rr),id:NaN}))
 const pud=x=>1.5*puddle(x)
 // Bursts: half belong to the landing, the rest are shared by the pools.
 const LAND=LIP+AIR+.25,BIG=POOLS.find(p=>p.big),at0=[LAND,LAND,...POOLS,BIG,BIG,BIG,BIG,BIG,BIG],at1=[LAND,LAND,LAND,LAND,LAND,...POOLS,BIG,BIG]
 for(const [list,homes] of [[pool,at0],[mpool,at1]])list.forEach((p,i)=>{const h=homes[i%homes.length];p.pool=h===LAND?null:h;p.at=p.pool?h.x-(list===mpool?.5:0):LAND})
 function cast(i,p,x){
  const o=i*4,[a,b,c,d,e,f,g]=p.s;let at,front=false,power,burst=p.kind===3
  if(burst){front=a<.5;power=1
   // Across a pool the wheels keep throwing water. A landing throws it all at once.
   // Water leaves the ground where the tyre is, at the moment that wheel gets there.
   const w=front?.6:-.62;at=p.pool?p.at+p.id*L+p.pool.from+.1+(p.pool.to-p.pool.from-.2)*b-w:p.at+p.id*L+1.3*b*b-.1}
  else{at=(p.id-p.phase)*p.gap;front=p.kind===1;power=(.42+.4*trailPressure(at-(front?0:1.15))+.55*pud(at)+.4*Math.abs(bankAt(at)))*(1-airborne(at+(front?.6:-.6)))}
  const slope=(track(at+.5)-track(at-.5)),tan=yaw(at),n=hypot(1,slope),v=velocity(at),rad=front?.377:.358
  const X=at+(front?.6:-.62)/(burst&&p.pool?1:n),z0=line(X)
  let phi,vx,vy,vz,r0
  if(burst){
   // Two curved sheets peel off to the sides. The fast edge is fine spray, the slow root is fat blobs.
   const s=c>(p.pool?.big?.36:.5)?1:-1,rag=g*7919%1,edge=d**.7;let up=p.pool?1.1+3.1*edge*(.6+.4*sin(c*37)):.3+3.3*edge*rag;phi=.1
   const big=p.pool?.big,far=big?(s>0?1.5:.7):1
   if(big)up=(.7+3.3*edge*(.75+.25*sin(at*9.))+(f>.88?1.9*e:0))*(s>0?1:.72)
   vy=up*(1-.25*e);vz=s*(.5+(p.pool?3.0:3.5)*edge)*(p.pool?.75+.5*e:.15+1.1*e)*far;vx=v*(.30+.42*f)*(1-.25*edge);r0=(.0012+.0019*g+(big?.0050:.0026)*g**10)*(1.2-.55*edge)*(p.pool?1.12:.86)}
  else{phi=(front?.5:.35)+1.25*c;const k=(.30+.5*d)*(.75+.45*power);vx=v*(1-cos(phi))*.9*k+v*.10;vy=v*sin(phi)*k*(front?.6:.86);vz=(b-.5)*(1.1+1.9*(1-c))+ (front?(b>.5?1:-1)*.8:0);r0=(.0012+.0040*g**4)*(p.kind===2?1.9:1);if(e>power)r0=0;if(p.kind===2){vy*=.62;vx*=.8}}
  // Rotate into the slope and the bend
  const wx=(vx-vy*slope*.8)/n,wy=(vy+vx*slope)/n
  A0[o]=X-(burst?0:rad*sin(phi)*.9);A0[o+1]=track(X)+(burst?.02:rad*(1-cos(phi))+.01);A0[o+2]=z0+(burst?(c-.5)*.2:(b-.5)*.06);A0[o+3]=timeAt(at)
  A1[o]=wx;A1[o+1]=wy;A1[o+2]=vz+wx*tan;A1[o+3]=r0
  A2[o]=slope;A2[o+1]=burst?(p.pool?.big?-2:-1):p.kind===2?1:0;A2[o+2]=a;A2[o+3]=.05
 }
 return {
  stage,base,mist:mistMesh,rain:rainMesh,spray:sprayMesh,
  update(x,y,z,cam,rate,h,amount){
   const now=timeAt(x),v=velocity(x)
   let dirty=false
   for(let i=0;i<pool.length;i++){const p=pool[i],id=p.kind===3?floor((x-p.at+(p.pool?.big?5:2.6))/L):floor(x/p.gap+p.phase);if(id!==p.id){p.id=id;cast(i,p,x);dirty=true}}
   if(dirty)for(const a of attr)a.needsUpdate=true
   let md=false
   for(let i=0;i<mpool.length;i++){const p=mpool[i],id=p.burst?floor((x-p.at+(p.pool?.big?5:.8))/L):floor(x/p.gap+p.phase);if(id===p.id)continue;p.id=id;md=true
    const at=p.burst?p.at+id*L-.4*p.s[0]:(id-p.phase)*p.gap,q=.35+.65*trailPressure(at-1.15)+pud(at),on=p.burst?1:(1-airborne(at-.6))*min(1,q)
    const X=at-.75,o=i*4;M0[o]=X;M0[o+1]=track(X)+.12;M0[o+2]=line(X)+.1*(p.s[1]-.5);M0[o+3]=timeAt(at)
    const sp=velocity(at);M1[o]=sp*(p.burst?.55*p.s[2]:.22);M1[o+1]=(p.burst?3.0:1.1)*p.s[3]+M1[o]*(track(X+.5)-track(X-.5));M1[o+2]=(p.s[4]-.5)*(p.burst?5.5:1.5);M1[o+3]=floor(p.s[5]*90)/7+min(.1405,(p.burst?(p.pool?.big?.42:.30):.016)*on*(.4+.6*p.s[6]))}
   if(md)for(const a of mattr)a.needsUpdate=true
   su.here.value.set(x,y,z);su.now.value=now;sheets.update(x,y,z,now);spume.update(x,y,z,now)
   const e=.05,vy=(track(x+e)-track(x-e))/(2*e)*v,vz=(line(x+e)-line(x-e))/(2*e)*v
   su.ride.value.set(v,vy,vz);ru.vel.value.set(-v+.9,-FALL-vy,-vz)
   ru.scroll.value.set(mod(x-.9*now,BOX.x),mod(y+FALL*now,BOX.y),mod(z,BOX.z))
   ru.centre.value.copy(cam.position).multiplyScalar(.42);ru.centre.value.y+=.9
   base.camWorld.value.copy(cam.matrixWorld);base.shutter.value=rate/78;base.pixel.value=2*Math.tan(cam.fov*PI/360)/h
   ru.amount.value=amount
  }
 }
}
