import * as T from 'three'
import {L,grade,line,track,wood,smooth,mod,clamp,chassis,toLip,AIR,yaw,airborne,lift,LIP,POOLS,BEND,toBend,carve,poolAt} from './path.js'
import {advance,timeAt,distanceAt,velocity,lapSeconds} from './pace.js'
import {surfaceMaps,vert} from './bake.js'
import {makeVista,vistaLookup,SUN} from './vista.js'
import {groundBlock,height,BLOCK,BLOCKS} from './world/ground.js'
import {groundMaterial,rockMaterial,barkMaterial,leafMaterial,shared} from './world/materials.js'
import {plant} from './world/flora.js'
import {shot,eye,floorAt,heading,SPAN,lock,steady} from './director.js'
import {makeWater} from './fx/water.js'
import {makeLens} from './fx/lens.js'
import {makeFilm} from './fx/film.js'
import {makePost} from './fx/post.js'
import {makeBike} from './rig/bike.js'
import {indexBike} from './rig/bike-index.js'
import {sliderRanges} from './rig/parts.js'
import {makeRider} from './rig/rider.js'
import {lowerPost} from './rig/saddle.js'
import {STOPS} from './stops.js'
import {dress,grime} from './rig/grime.js'
const D=Math.PI/180,mix=(a,b,t)=>a+(b-a)*t
export async function makeScene(canvas,{low=false,still=false,progress=()=>{},onState=()=>{}}={}){
 const gpu=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false})
 gpu.toneMapping=T.NoToneMapping;gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.info.autoReset=false
 const breathe=()=>new Promise(r=>setTimeout(r,0))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.12,420)
 const maps=surfaceMaps(gpu,low?512:1024);progress(.12);await breathe()
 const vista=makeVista(gpu,low?3072:6144,low?1024:2048);await vista.paint(p=>progress(.12+.3*p))
 const pm=new T.PMREMGenerator(gpu);scene.environment=pm.fromEquirectangular(vista.full).texture;pm.dispose()
 const dome=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),new T.ShaderMaterial({depthWrite:false,uniforms:{vistaWide:{value:vista.wide},vistaFull:{value:vista.full},invP:{value:cam.projectionMatrixInverse},camW:{value:cam.matrixWorld}},
  vertexShader:'varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:'varying vec2 n;uniform mat4 invP,camW;'+vistaLookup+'void main(){vec4 p=invP*vec4(n,1.,1.);gl_FragColor=vec4(vista(normalize((camW*vec4(normalize(p.xyz),0.)).xyz),0.),1.);}'}))
 dome.frustumCulled=false;dome.renderOrder=2;scene.add(dome)
 const key=new T.DirectionalLight(new T.Color(1,.745,.50),7.2);key.castShadow=true
 const R=low?15:21,res=low?2048:4096
 key.shadow.mapSize.set(res,res);Object.assign(key.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:1,far:130});key.shadow.bias=-.00025;key.shadow.normalBias=.022;key.shadow.radius=1.6
 scene.add(key,key.target)
 // A cool sky card from the camera's side keeps the shaded face of the rider readable.
 const fill=new T.DirectionalLight(new T.Color(.62,.78,1),.0);scene.add(fill,fill.target)
 // The rig. Geometry and pose maths come from Afterlift, the kit and paint are new.
 const {coast,bike,ride,paint,decal,gold,spring,configure}=makeBike();indexBike(bike,sliderRanges);scene.add(bike);lowerPost(bike,true)
 configure(1);paint.color.set(0x5f676b);paint.metalness=.72;paint.roughness=.24;paint.clearcoat=1;paint.clearcoatRoughness=.08;decal.color.set(0xf2c516);gold.color.set(0x17181a);gold.roughness=.16
 const human=makeRider(bike,vista.full,coast);human.select(1,1)
 bike.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 // The rider reads a little more of the sky than the ground does, and the wet kit shines.
 human.rider.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=2.1;if(o.material.roughness>.45)o.material.roughness*=.72}});for(const m of [paint,gold])m.envMapIntensity=1.5
 {const x=130,M=chassis(x,1,{},track(x));ride(distanceAt(x),M.travel,M.compression);human.pose(x,0,M.hit,M.grade,0,0,1,0,0);bike.updateMatrixWorld(true);dress(bike)}
 progress(.5);await breathe()
 const mats={ground:groundMaterial(maps),rock:rockMaterial(maps),bark:barkMaterial(maps),leaf:leafMaterial}
 const land=[]
 for(let i=0;i<BLOCKS;i++){const [near,far]=groundBlock(i),g=new T.Mesh(near,mats.ground);g.receiveShadow=true;g.castShadow=true;g.userData={near,far};land.push(g);if(i%3===2){progress(.5+.22*i/BLOCKS);await breathe()}}
 const flora=plant(gpu,mats,low);progress(.86);await breathe()
 const blocks=land.map((g,i)=>{const b=new T.Group();b.add(g,flora[i]);scene.add(b);return b})
 const water=makeWater(scene,vista,low),post=makePost(gpu,scene,cam,bike,key,vista,low),lens=makeLens(gpu,low),film=makeFilm(gpu,low)
 water.base.D.value=post.main.depthTexture;water.base.nf.value=post.nf.value
 // What throws water at the camera: the landing most of all, then each pool.
 const splashes=[[LIP+AIR+.15,1],...POOLS.map(p=>p.big?[p.x+.2,.55,.85]:[p.x-.2,.42]),[BEND+1.2,.45,.7],[BEND+2.3,.3,.45]];let before=null

 // State
 const s={station:4,home:0,play:!still,hold:false,inspect:null,rate:still?0:1,holdMix:0,still:0,focusMix:0,az:0,el:0,zoom:1,vaz:0,vel:0,px:0,py:0,sx:0,sy:0,lens:0,time:0,fade:still?1:0,wind:0}
 const sample={},tmp=new T.Vector3(),tgt=new T.Vector3(),from=new T.Vector3(),part=new T.Vector3(),partAt=new T.Vector3(0,.9,0)
 const right=new T.Vector3(),up=new T.Vector3()
 {const m=new T.Matrix4().lookAt(SUN,new T.Vector3(),new T.Vector3(0,1,0));m.extractBasis(right,up,new T.Vector3())}
 let W=0,H=0,ratio=1,cap=low?1.3e6:3.0e6,scale=1,calm=0,tries=3,slow=0,seen=0,last=0,frame=0,dirty=3,stats={},partD=1.2,partAz=0,partEl=0
 function resize(){W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(cap/(W*H)))*scale;gpu.setPixelRatio(ratio);gpu.setSize(W,H,false);post.resize(canvas.width,canvas.height);lens.resize(canvas.width,canvas.height);film.resize(canvas.width,canvas.height);cam.aspect=W/H;dirty=3;wake()}
 function world(x,y,z){
  for(let i=0;i<BLOCKS;i++){const b=blocks[i],off=Math.ceil((x-40-i*BLOCK)/L)*L,d=i*BLOCK+off-x
   b.position.set(off-x,-grade*off-y,-z);const g=land[i],near=d<32&&d>-24;g.geometry=near?g.userData.near:g.userData.far;g.castShadow=near
   b.visible=d<(low?92:126)
   for(const o of flora[i].children){const l=o.userData.level??1;const close=d<30&&d>-27;o.visible=l===2||(l===3&&close)||(l===4&&!close)||(l===5&&d<56&&d>-40)||(l===7&&d<6&&d>-40)||l<3&&((l===1?d<58&&d>-32:l===.5?d<38&&d>-22:d<26&&d>-20))}}
 }
 function light(x,y,z){
  // Lock the shadow grid to the mountain, not to the bike, so still edges stay still.
  const texel=2*R/res,cx=5,sx=cx*right.x+(x*right.x+y*right.y+z*right.z),sy=cx*up.x+(x*up.x+y*up.y+z*up.z)
  const fx=Math.floor(sx/texel)*texel-sx,fy=Math.floor(sy/texel)*texel-sy
  key.target.position.set(cx,0,0).addScaledVector(right,fx).addScaledVector(up,fy);key.position.copy(key.target.position).addScaledVector(SUN,72);key.target.updateMatrixWorld();key.updateMatrixWorld()
 }
 function frameShot(x,y,z,dt){
  const c=shot(x),phone=W/H<.85,f=s.focusMix
  const az0=c.az+s.az+s.sx*.10*(1-s.holdMix),el0=c.el+s.el+s.sy*.05+.34*(1-s.holdMix*.75)*(1-f)*smooth(.12,1.3,Math.abs(s.az))
  const reach=(phone?1.42:1)*mix(1,.84,s.holdMix*(phone?.6:1))*s.zoom
  const e=eye(x,{...c,az:az0,el:clamp(el0,-22*D,62*D),dist:c.dist*reach},from)
  const calm=lift(x);tgt.set(.05,c.aim-.02+calm*.62,0)
  let px=e.x,py=e.y+calm*1.4,pz=e.z,fov=c.fov
  if(f>.0005){
   const a=heading(x)*.8+partAz+s.az,el=clamp(partEl+s.el,-10*D,70*D),d=partD*(phone?1.35:1)*s.zoom
   part.copy(partAt).applyMatrix4(bike.matrixWorld)
   px=mix(px,part.x-Math.cos(a)*Math.cos(el)*d,f);pz=mix(pz,part.z-Math.sin(a)*Math.cos(el)*d,f);py=mix(py,part.y+Math.sin(el)*d,f);tgt.lerp(part,f);fov=mix(fov,34,f)}
  const ground=Math.max(floorAt(x,px,pz,y),floorAt(x,px*.86,pz*.86,y)-.1)+mix(.48,.16,f),gap=py-ground;py=ground+.5*(gap+Math.hypot(gap,.16))
  cam.position.set(px,py,pz);cam.fov=fov;cam.near=.1;cam.lookAt(tgt)
  cam.rotateZ((heading(x+1.5)-heading(x-1.5))*.22*(1-f)*(1-lock(x))*(1-steady(x)))
  const cx=mix(phone?.5:.665+.035*Math.sin(c.az)**2,phone?.5:.6,f),cy=mix(phone?.60:.535,phone?.40:.5,f)
  cam.setViewOffset(W,H,W*(.5-cx),H*(.5-cy),W,H);cam.updateMatrixWorld(true)
 }
 // The back tyre throws the pool at the lens. On the second lap the camera is on the dry side and only gets the edge of it.
 const who=new T.Vector3(),spot=new T.Vector3()
 function chest(){spot.set(0,1.2,0).applyMatrix4(bike.matrixWorld);const deep=spot.distanceTo(cam.position);spot.project(cam);who.set((spot.x*.5+.5)*W/H,spot.y*.5+.5,clamp(.42/(deep*Math.tan(cam.fov*Math.PI/360)),.10,.24))}
 function drench(x,dirt){
  const outside=mod(x,SPAN)<L;tmp.set(-.62,.1,.15).project(cam)
  const X=clamp(tmp.x*.5+.5,.05,.95)*W/H,Y=clamp(tmp.y*.5+.5,-.1,.5);chest();film.hit(X,Y,dirt*(outside?1:.34),outside?1:.8,who.x,who.y,who.z)
 }
 function draw(dt){
  s.time+=dt
  const u=toLip(s.station),b=toBend(s.station),leap=still?1:(1-.70*smooth(.0,1.5,u)*(1-smooth(AIR-1.7,AIR-.2,u)))*(1-.52*smooth(-3.4,-1.6,b)*(1-smooth(2.4,5.2,b)))
  const want=(s.play?1:0)*(s.hold||s.inspect!==null?.012:1)
  s.rate+=(want-s.rate)*(1-Math.exp(-dt*(want<s.rate?7:3.2)));if(Math.abs(want-s.rate)<.0004)s.rate=want
  const pace=s.rate*mix(1,leap,Math.min(1,s.rate*1.2));s.station=advance(s.station,dt*pace)
  if(s.station>SPAN*40)s.station-=SPAN*40
  const held=s.hold||s.inspect!==null,k=1-Math.exp(-dt*(held?4.2:2.4))
  s.holdMix+=((held?1:0)-s.holdMix)*k;s.focusMix+=((s.inspect!==null?1:0)-s.focusMix)*(1-Math.exp(-dt*3.4))
  // Let go and the camera walks back the short way round, never faster than a slow pan, and high enough to clear the rocks.
  if(!held){s.az=Math.atan2(Math.sin(s.az),Math.cos(s.az));s.home+=(clamp(s.az*1.9,-1.25,1.25)-s.home)*(1-Math.exp(-dt*4));s.az-=Math.abs(s.home*dt)>Math.abs(s.az)?s.az:s.home*dt;s.el+=(0-s.el)*(1-Math.exp(-dt*1.9));s.zoom+=(1-s.zoom)*(1-Math.exp(-dt*2));s.vaz=0}
  else{s.home=0;s.az+=(s.vaz+(s.drag?0:(s.inspect!==null?.045:.10)*s.holdMix))*dt;s.vaz*=Math.exp(-dt*3)}
  s.sx+=(s.px-s.sx)*(1-Math.exp(-dt*2.2));s.sy+=(s.py-s.sy)*(1-Math.exp(-dt*2.2))
  if(s.inspect!==null){const p=STOPS[s.inspect],q=1-Math.exp(-dt*3.6);partAt.lerp(tmp.set(...p.at),q);partD=mix(partD,p.dist,q);let da=p.az*D-partAz;da=Math.atan2(Math.sin(da),Math.cos(da));partAz+=da*q;partEl=mix(partEl,p.el*D,q)}
  const x=s.station,y=track(x),z=line(x),v=velocity(x)*pace,w=wood(x+3)
  const M=chassis(x,1,sample,y)
  bike.position.set(0,M.h,0);bike.rotation.set(M.lean,-Math.atan(M.bank),M.grade,'YZX')
  const fly=airborne(x)
  // A little style in the air: the back end drifts out and the bike tips under the rider.
  const su=toLip(x),style=smooth(.5,AIR*.46,su)*(1-smooth(AIR*.54,AIR-.7,su))
  bike.rotation.x+=.36*style;bike.rotation.y+=.46*style;bike.rotation.z-=.05*style
  const soar=smooth(.2,AIR*.42,su)*(1-smooth(AIR*.62,AIR-.1,su)),squat=smooth(-.15,.9,su-AIR)*(1-smooth(1.3,4.6,su-AIR)),press=.07*squat;bike.position.y-=.93*press
  ride(distanceAt(x),M.travel*(1-.8*fly)+press,M.compression*(1-.7*fly)+press);human.pose(x,clamp(M.lean,-.36,.36)+.30*style,M.hit,M.grade-.05*style,0,0,1,soar,squat);bike.updateMatrixWorld(true)
  world(x,y,z);light(x,y,z);frameShot(x,y,z,dt)
  s.wind+=dt*mix(.06,1,s.rate);shared.wind.value=s.wind;grime.flap.value=timeAt(x)%1000;shared.ride.value=timeAt(x)%1000;shared.axle.value.set(M.a,M.bank,0,1-fly)
  scene.environmentIntensity=mix(1.05,1.0,w);key.intensity=mix(8.6,11,w)
  const lit=s.rate*pace
  water.update(x,y,z,cam,Math.max(.0,pace),canvas.height,mix(1,.62,w))
  // Water on the glass after the landing and the shelf puddle, wiped by the wind
  for(const [at,power,dirt] of splashes){const a=Math.floor((x-at)/L);if(before!==null&&x>=before&&x-before<3&&a>Math.floor((before-at)/L)){lens.splash(power);if(dirt)drench(x,dirt)}}
  before=x
  const span=dt*Math.min(1,pace*1.6);for(let left=span;left>1e-6;left-=1/45){const h=Math.min(left,1/45);lens.step(h,still?0:mix(1,.45,w),v/9);film.step(h)}
  s.lens=1-smooth(.15,.8,s.focusMix);lens.draw()
  const slope=(track(x+.05)-track(x-.05))/.1,side=(line(x+.05)-line(x-.05))/.1
  const dist=cam.position.distanceTo(tgt),phone=W/H<.85
  // Deep in the trees the lens opens up. Where the forest opens to the valley it does not.
  const lap=mod(x,L),deep=w*(1-.7*(lap<L/2?1:smooth(148,166,lap)))
  // The lens stops down when it looks into the sun.
  const look=tmp.copy(tgt).sub(cam.position).normalize(),toward=smooth(.30,.93,look.dot(SUN))
  // Close up, a soft card over the camera's shoulder shows the metal.
  fill.intensity=.35*(1-w)+.30+2.5*s.focusMix+.55*s.holdMix;fill.position.copy(cam.position).add(from.set(0,2.2,0));fill.target.position.copy(tgt);fill.target.updateMatrixWorld()
  shared.clear.value=mix(.7,Math.max(.7,dist*.88),s.focusMix)
  gpu.info.reset()
  const wet=poolAt(x);post.render({pool:wet&&wet.u>wet.from-3.5&&wet.u<wet.to+5?wet.level-y:null,stage:water.stage,density:mix(.006,.026,w),wind:s.wind,scroll:tmp.set(x%4096,y%4096,z),haze:mix(.0085,.0125,w),bow:1,blur:still?0:Math.min(1,pace)*.40,delta:from.set(v,slope*v,side*v).multiplyScalar(1/60),
   open:s.holdMix*.55+s.focusMix*.5,focus:dist,exposure:(mix(.74,1.5,deep)+.30*smooth(99,108,lap)*(1-smooth(116,130,lap)))*mix(1,.94,s.holdMix)*mix(1,1.22,s.focusMix)*(1-(phone?.52:.44)*toward*(1-.6*deep)),time:s.time,still:s.holdMix,lens:lens.count?s.lens:0,film:film.on?film.size:null,who:(chest(),who),filmOn:s.lens,sheet:lens.sheet*s.lens,drops:lens.texture,fadeIn:s.fade,shade:mix(phone?.3:.40,.06,Math.max(s.focusMix,s.holdMix*.6)),side:side2.set(phone?1.6:.66,phone?.55:.95)})
  s.fade=Math.min(1,s.fade+dt/1.1)
  stats={station:x,v,pace,rate:s.rate,calls:gpu.info.render.calls,tris:gpu.info.render.triangles,w:canvas.width,h:canvas.height,wood:w,u,floor:cam.position.y-floorAt(x,cam.position.x,cam.position.z,y)}
  onState(s,stats)
 }
 const side2=new T.Vector2()
 function tick(now){
  frame=0;if(document.hidden||gpu.getContext().isContextLost())return
  const gapMs=last?now-last:16.7,dt=Math.min(.05,Math.max(0,gapMs/1000));last=now
  // Spend fewer pixels if this machine keeps missing frames.
  if(gapMs<200){seen++;if(gapMs>24)slow++;if(seen>=45){if(slow>14&&scale>.55){scale*=.86;calm=0;resize()}else if(slow<2&&scale<1&&++calm>8&&tries-->0){scale=Math.min(1,scale/.86);calm=0;resize()}seen=slow=0}}
  draw(dt)
  const moving=s.play||s.hold||s.inspect!==null||s.rate>0||s.holdMix>.002||s.fade<1||Math.abs(s.az)>.001||Math.abs(s.px-s.sx)>.002
  if(moving||dirty-->0)wake();else last=0
 }
 function wake(){if(!frame&&!api.manual)frame=requestAnimationFrame(tick)}
 const api={scene,key,manual:false,water,film,lens,state:s,stats:()=>stats,gpu,wake,resize,draw,cam,
  hold(on){s.hold=on;wake()},drag(dx,dy){s.az-=dx*.0062;s.el=clamp(s.el+dy*.0042,-.7,.9);s.vaz=clamp(-dx*.0062*30,-3,3);wake()},
  pointer(a,b){s.px=a;s.py=b;wake()},play(on){s.play=on;last=0;wake()},zoom(f){s.zoom=clamp(s.zoom*f,.55,1.6);wake()},
  inspect(i){if(i!==null&&s.inspect===null){const p=STOPS[i];partAt.set(...p.at);partD=p.dist*1.6;partAz=shot(s.station).az+s.az;partEl=shot(s.station).el;s.az=0}
   if(i!==null){s.az=0;s.el=0;s.zoom=1;s.vaz=0}s.inspect=i;wake()},
  seek(x,settle=40){s.station=x;before=null;lens.clear();film.clear();s.fade=1;for(const g of [1])draw(0);void settle;dirty=2;wake()}}
 document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)wake()})
 new ResizeObserver(resize).observe(canvas);resize();progress(.93);await breathe()
 await gpu.compileAsync(scene,cam);draw(0);progress(1)
 return api
}
