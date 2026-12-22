import {renderMode,smallStudio} from './render-mode.js'
import {trimTrail} from './trim.js'
import {dampness} from './damp.js'
import {productLight} from './macro.js'
import {sunlight} from './sun.js'
import {reflection} from './mirror.js'
import {crowns} from './crowns'
import * as T from 'three'
import {makeRider} from './rider'
import {makeBike} from './bike'
import {indexBike} from './bike-index'
import {sliderRanges} from './parts'
import {lowerPost} from './saddle'
import {timeAt,advance,distanceAt,lapSeconds,velocity} from './pace'
import {buildTrail,air,track,line,loop,clearing} from './trail'
import {glass} from './glass'
import {spray} from './spray'
import {sky} from './sky'
import {plate} from './water'
import {stops,director} from './camera'
const $=id=>document.getElementById(id),canvas=$('view'),body=document.body
const {sin,cos,PI,min,max,abs}=Math
const media=matchMedia('(prefers-reduced-motion:reduce)')
// A copy that is not on the page keeps its real size. The one on the page is as wide as the window, and
// from 2048 pixels up Three.js asks for one mip level too many and the mountains never arrive.
const plateImage=new Image();plateImage.src=$('pass').src
const state={approach:0,part:-1,auto:!media.matches,rate:.10,elapsed:0,paused:media.matches,reduce:media.matches,hold:false}
async function init(){
 await Promise.all([$('pass').decode(),plateImage.decode(),document.fonts.load('900 30px Archivo'),document.fonts.load('80px Anton')])
 if($('firstLight')){
  await $('firstLight').decode().catch(()=>{})
  // Let the browser present the starting position before shader compilation.
  if(!document.hidden)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 }
 const gpu=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false})
 gpu.toneMapping=T.ACESFilmicToneMapping;gpu.toneMappingExposure=1.035
 gpu.info.autoReset=false
 const mode=renderMode(gpu)
 const world=new T.Scene(),cam=new T.PerspectiveCamera(48,1,.1,138)
 const env=new T.Scene();env.background=new T.Color(.09,.10,.12)
 function panel(x,y,z,w,h,r,g,b){
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b),toneMapped:false}))
  p.position.set(x,y,z);p.lookAt(0,0,0);env.add(p)
 }
 panel(-4,3,-2,4,2,5.2,3.1,1.7);panel(1,5,0,9,4,1.3,1.5,1.8)
 panel(1,2,4,5,1.3,2.2,2.2,2.1);panel(5,0,0,2,5,.85,1,1.24);panel(0,-4,0,8,8,.3,.21,.15)
 // Long soft boxes and thin flags put distinct highlights on the anodized surfaces.
 panel(-2.6,2.7,3.8,.24,3.7,4.7,4.85,5.2)
 panel(2.8,1.6,-3.7,.55,4.4,4.9,3.58,2.08)
 panel(1.5,-.8,4,4.3,.22,1.9,1.75,1.56)
 panel(-2.1,-1.25,3.8,4.2,.48,2.54,3.05,3.8)
 if(mode.hdr){
  const pm=new T.PMREMGenerator(gpu),rt=pm.fromScene(env,.003)
  pm.dispose()
  world.environment=rt.texture
 }else world.environment=smallStudio(env)
 world.environmentIntensity=.7
 env.children.forEach(p=>{p.geometry.dispose();p.material.dispose()})
 const key=new T.DirectionalLight(0xffc693,5.45);key.position.set(-3.1,4,-5)
 const fill=new T.DirectionalLight(0xfff4e6,2.25);fill.position.set(4,4,5)
 const hem=new T.HemisphereLight(0xe1e8ff,0xb89178,.72)
 const glint=new T.DirectionalLight(0xffbb7e,2.3);glint.position.set(-6,1.8,.25)
 world.add(key,fill,hem,glint)
 const {coast,bike,ride,paint,decal,gold}=makeBike()
 indexBike(bike,sliderRanges);world.add(bike)
 lowerPost(bike,true);paint.color.set(0xd6ff1b);decal.color.set(0x122225)
 paint.roughness=.24;paint.metalness=.39;gold.color.set(0xf0b044)
 const trail=new T.Group();world.add(trail)
 const place=buildTrail(trail,timeAt),trim=trimTrail(trail)
 world.fog=new T.FogExp2(0x8aa1aa,.043)
 const pano=new T.Texture(plateImage)
 pano.colorSpace=T.SRGBColorSpace;pano.needsUpdate=true;plate.value=pano
 const human=makeRider(bike,pano,coast)
 human.select(1,1)
 const presence={value:1},materials=new Set()
 human.rider.traverse(o=>{if(o.isMesh)materials.add(o.material)})
 for(const mat of materials){
  const pre=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-presence'
  mat.onBeforeCompile=function(s,r){
   pre.call(this,s,r)
   s.uniforms.riderAmount=presence
   s.fragmentShader='uniform float riderAmount;\n'+s.fragmentShader.replace('void main() {',`void main() {
    if(riderAmount<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>riderAmount)discard;`)
  }
 }
 const mirror=reflection(gpu,world,bike,mode.type)
 const splash=crowns(world),clouds=sky(world,pano),lens=glass(gpu,bike,mode),drops=spray(world),camera=director(cam,bike,human)
 key.position.set(.53,4.21,-5.43);key.color.set(0xffefd5)
 fill.intensity=1.12;fill.color.set(0xd9f3ff)
 hem.intensity=1.18;hem.groundColor.set(0x8c8275)
 glint.color.set(0xffcd85);glint.position.copy(sunlight).multiplyScalar(6.6)
 world.environmentIntensity=.59
 gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap
 key.castShadow=true;key.shadow.autoUpdate=false;key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-2.26,right:2.26,top:2.26,bottom:-2.26,near:.5,far:14})
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00016;key.shadow.normalBias=.0016
 const bounce=productLight(world,fill,hem,glint,gold)
 let poseAt=NaN,concealed=false,shadowAt=NaN,shadowRider=false
 let w=0,h=0,ratio=0,native=1,frame=0,prev=0,rendered=0,station=0,speed=1,metrics={},bad=0,samples=0,disposed=false,dirty=1
 let lost=false
 const wake=()=>{if(w&&h&&!lost&&!frame&&!document.hidden&&!disposed)frame=requestAnimationFrame(tick)}
 function size(d){
   ratio=d;gpu.setPixelRatio(d);gpu.setSize(w,h,false)
   lens.resize(canvas.width,canvas.height);dirty=2;wake()
 }
 function resize(){
  // Browsers can report an empty surface between orientations. Keep
  // the simulation clock still until the new display has a usable size.
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!width||!height||lost){
   cancelAnimationFrame(frame);frame=0;prev=0;w=h=0
   canvas.dataset.active='false'
   return
  }
  const d=min(devicePixelRatio,2,Math.sqrt(2530000/(width*height)))
  if(w===width&&h===height&&native===d)return
  w=width;h=height;native=d
  size(native);samples=bad=0
 }
 function toggle(){
  state.paused=!state.paused;prev=0;button();wake()
 }
 function button(){
  const n=(state.paused?'Play ':'Pause ')+(state.part>=0?'tour':'ride')
  $('pause').setAttribute('aria-label',n);$('pause').title=n;body.classList.toggle('stopped',state.paused)
 }
 function seek(x){state.approach=1;station=x;prev=0;dirty=2;wake()}
 function tick(ms){
   frame=0;if(document.hidden||disposed||lost||!w||!h)return
   const dt=prev?min(.05,max(.0001,(ms-prev)*.001)):0
   prev=ms
   const active=!state.hold&&!state.paused
   const inspect=state.part!==-1
   if(active&&dt){
    if(state.approach<1)state.approach=min(1,state.approach+dt/.82)
    speed+=((inspect?state.rate:1)-speed)*(1-Math.exp(-dt*8.1))
    if(inspect&&state.auto){
     state.elapsed+=dt
     if(state.elapsed>=duration)step(1)
     drawProgress()
    }
    // Brief time dilation makes the arc and flight readable.
    const u=loop(station),bell=(m,r)=>Math.exp(-(((u-m)/r)**2))
    const slow=1-.54*bell(51.53,2.07)-.34*bell(106,3.82)
    station=advance(station,dt*speed*(inspect?1:slow))
    if(rendered>55){
     samples++;if(dt>.022)bad++
     if(samples>=100){
      if(bad>14&&ratio>native*.71)size(ratio*.886)
      samples=bad=0
     }
    }
   }
   const x=station,t=timeAt(x),v=velocity(x)
   const m=place(x,bike,cam)
   const gap=clearing(x)
   dampness.value=.12+.86*T.MathUtils.smoothstep(loop(x),49,53)*(1-T.MathUtils.smoothstep(loop(x),60,126))
   const dappling=sin(23*x*PI/84)*cos(8*x*PI/84)
   key.intensity=3.22+gap*2.7+dappling*.62
   fill.intensity=1.14+.29*(1.-gap)
   glint.intensity=.74+gap*2.89+.46*sin(x*PI/3)*cos(x*PI/2)
   ride(distanceAt(x),m.travel,m.compression)
   const k=camera.update(x,w,h,state,dt||.0167,m)
   trim(cam)
   bounce(cam,k.zoom)
   presence.value=1-T.MathUtils.smoothstep(k.zoom,.19,.81)
   human.rider.visible=presence.value>.001
   if(poseAt!==x||concealed&&human.rider.visible){
    concealed=!human.rider.visible
    human.pose(x,m.lean,m.hit,m.grade,0,0,.8+.2*air(x),concealed)
    poseAt=x
   }
   clouds(x,t,cam);drops(x,t,k.still,k.zoom);splash(x,t,k.zoom)
   gpu.info.reset()
   mirror(cam,x,k.zoom,ratio/native)
   // The light is fixed. An orbit alone cannot change a shadow.
   if(shadowAt!==x||shadowRider!==human.rider.visible){
    shadowAt=x;shadowRider=human.rider.visible
    key.shadow.needsUpdate=true
   }
   // A 1/320 s shutter follows wheel speed. No streaks at rest or in close-up.
   const exposure=active&&!state.reduce&&!inspect?v*speed*(1-k.zoom)*(1-k.still)*T.MathUtils.smoothstep(ratio/native,.78,.98)/320:0
   lens.frame(world,cam,t,k.zoom,k.still,exposure)
   metrics={...m,...k,t,v,air:air(x),lapSeconds}
   if(rendered===0){
    body.classList.remove('starting')
    body.removeAttribute('aria-busy')
    $('status').textContent=''
    $('opening')?.remove()
   }
   rendered++
   hud(x,v)
   canvas.dataset.active=String(!!(active||k.active||dirty>0))
   if(dirty>0)dirty--
   if(active||k.active||dirty>0)wake()
   else prev=0
 }
 const trend=x=>[x*1.03+3,4+.59*(-track(x)+track(0))+1.75*sin(x*.19)+1.65*cos(x*.28)+1.25*sin(.52*x)+.59*cos(.87*x)]
 const points=Array.from({length:169},(_,i)=>trend(i))
 const lengths=points.map((_,i)=>i)
 for(let i=1;i<points.length;i++)lengths[i]=lengths[i-1]+Math.hypot(1.03,points[i][1]-points[i-1][1])
 const path='M'+points.map(p=>p.join(',')).join(' L')
 $('grade').setAttribute('d',path);$('run').setAttribute('d',path)
 let km=''
 function hud(x,v){
  const q=loop(x),[a,b]=trend(q)
  const val=String(Math.round(3.6*v*Math.hypot(1,(track(x+1.4)-track(x-1.4))/2.8,(line(x+1)-line(x-1))/2)))
  if(km!==val)$('km').textContent=km=val
  $('pin').setAttribute('cx',a);$('pin').setAttribute('cy',b)
  $('run').style.strokeDasharray=T.MathUtils.lerp(lengths[Math.floor(q)],lengths[Math.floor(q)+1],q%1)/lengths[168]+' 1'
 }
 const duration=6.35
 const labels=['Fork','Rear shock','Drivetrain','Motor','Brake','Cockpit']
 const number=n=>String(n+1).padStart(2,'0')
 const rail=$('chapters')
 const chapters=stops.map(([name],i)=>{
  const target=document.createElement('button')
  target.setAttribute('aria-label',name.replace('\n',' '))
  target.title=target.getAttribute('aria-label')
  target.innerHTML='<span>'+number(i)+'</span><b>'+labels[i]+'</b><i></i>'
  target.onclick=()=>tour(i)
  rail.appendChild(target)
  return target
 })
 const drawProgress=()=>{
  const item=chapters[state.part]
  if(item)item.style.setProperty('--play',state.auto?String(state.elapsed/duration):'1')
 }
 function auto(value){
  state.auto=value
  $('auto').setAttribute('aria-checked',String(value))
  state.elapsed=0;drawProgress()
  wake()
 }
 auto(state.auto)
 $('auto').onclick=()=>auto(!state.auto)
 $('rate').onchange=()=>{
  state.rate=Number($('rate').value)
  wake()
 }
 let reveal
 function tour(n){
  const on=n>=0,was=state.part>=0
  state.part=n;state.elapsed=0
  if(on){
   const [name,detail]=stops[n]
   $('name').textContent=name;$('detail').textContent=detail
   $('index').textContent=number(n)+' / '+number(stops.length-1)
   chapters.forEach((item,i)=>{
    if(i===n)item.setAttribute('aria-current','step')
    else item.removeAttribute('aria-current')
   })
   drawProgress()
   if(was&&!state.reduce){
    reveal?.cancel()
    reveal=$('name').animate([{opacity:.32,transform:'translateX(.076em) skew(-8deg)'},{opacity:1,transform:'translateX(0) skew(-8deg)'}],{duration:370,easing:'cubic-bezier(.2,.68,.25,1)'})
   }
  }
  body.classList.toggle('touring',on)
  $('cover').inert=on;$('parts').inert=!on;$('return').hidden=rail.hidden=!on
  button()
  wake()
 }
 const step=n=>tour((state.part+stops.length+n)%stops.length)
 $('tour').onclick=()=>{tour(0);$('next').focus({preventScroll:true})}
 $('return').onclick=()=>{tour(-1);$('tour').focus({preventScroll:true})}
 $('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1)
 $('pause').onclick=toggle
 $('replay').onclick=()=>{seek(43);if(state.paused)toggle()}
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.onfullscreenchange=()=>{$('full').title=document.fullscreenElement?'Exit full screen':'Full screen';$('full').setAttribute('aria-label',$('full').title)}
 const pointers=new Map()
 let pinch=0,space=false
 function freeze(on){
  if(state.hold===on)return
  state.hold=on;body.classList.toggle('frozen',on)
  $('hint').textContent=on?'Drag to orbit':'Hold to freeze';prev=0;wake()
 }
 for(const target of [canvas,$('hold')]){
  target.oncontextmenu=e=>e.preventDefault()
  target.onpointerdown=e=>{
   if(e.button!==0)return
   e.preventDefault()
   canvas.focus({preventScroll:true});target.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)
   freeze(true)
  }
  target.onpointermove=e=>{
   const old=pointers.get(e.pointerId)
   if(!old)return
   pointers.set(e.pointerId,e)
   if(pointers.size>1){
    const [a,b]=[...pointers.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
    if(pinch&&d>1)camera.zoom(pinch/d)
    pinch=d
   }else camera.drag((e.clientX-old.clientX)*6.6/w,(e.clientY-old.clientY)*2.8/h)
   wake()
  }
  target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
   pointers.delete(e.pointerId);pinch=0;if(!pointers.size&&!space)freeze(false)
  }
 }
 function reset(){pointers.clear();space=false;pinch=0;freeze(false)}
 window.addEventListener('wheel',e=>{
  if(!state.hold||e.ctrlKey)return
  e.preventDefault()
  camera.zoom(Math.exp(T.MathUtils.clamp(e.deltaY*(e.deltaMode===1?.043:.0013),-.18,.18)))
  wake()
 },{passive:false})
 window.onblur=reset
 window.onkeydown=e=>{
  if(e.key==='Escape'){reset();if(state.part>=0)$('return').click()}
  if(e.target.matches('select')||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.code==='Space'&&(!e.target.matches('button:focus-visible')||e.target===$('hold'))){
   e.preventDefault();space=true;freeze(true)
  }
  if(state.hold&&['+','=','-','_'].includes(e.key)){
    e.preventDefault()
    camera.zoom(e.key==='+'||e.key==='='?.936:1.068)
    wake()
  }
  if(e.key.startsWith('Arrow')){
    if(state.hold){camera.drag(e.key==='ArrowRight'?.28:e.key==='ArrowLeft'?-.28:0,e.key==='ArrowUp'?.13:e.key==='ArrowDown'?-.13:0);wake()}
    else if(state.part>=0){
     e.preventDefault()
     step(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)
     if(rail.contains(e.target))chapters[state.part].focus({preventScroll:true})
    }
  }
 }
 window.onkeyup=e=>{if(e.code==='Space'){space=false;if(!pointers.size)freeze(false)}}
 document.addEventListener('visibilitychange',()=>{
  prev=0
  if(document.hidden){reset();cancelAnimationFrame(frame);frame=0;canvas.dataset.active='false'}
  else wake()
 })
 media.onchange=()=>{state.reduce=state.paused=media.matches;if(media.matches)auto(false);button();wake()}
 window.onresize=resize
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;resize();canvas.style.opacity=0;body.classList.add('starting');$('status').textContent='Reconnecting to the trail…'})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 window.onpagehide=e=>{if(!e.persisted){disposed=true;cancelAnimationFrame(frame);gpu.dispose()}}
 resize();button()
 if(location.search.includes('test'))window.rig={seek,toggle,tour,stats:()=>({station,...state,...metrics,rendered,w,h,ratio,speed,...gpu.info.render,...gpu.info.memory})}
}
init().catch(e=>{console.error(e);body.removeAttribute('aria-busy');$('status').textContent='This ride needs WebGL 2. Enable hardware acceleration to ride.'})
