import {makeScene} from './scene.js'
import {makeSound} from './sound.js'
import {STOPS} from './stops.js'
const $=s=>document.querySelector(s),body=document.body,view=$('#view'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
const low=matchMedia('(pointer:coarse)').matches||Math.min(screen.width,innerWidth)<700
const query=new URLSearchParams(location.search)
const sound=makeSound(),load=$('#load')
let rig,wide=innerWidth/innerHeight<.85?86:118,shown=0
const fail=e=>{console.error(e);body.classList.remove('loading');body.classList.add('ready','flat')}
;(async()=>{
 await document.fonts.ready;for(const f of ['900 60px Archivo','800 60px Anybody'])await document.fonts.load(f).catch(()=>{})
 rig=await makeScene(view,{low:query.has('low')||low&&!query.has('high'),still,progress:p=>{load.style.setProperty('--p',p);load.setAttribute('aria-valuenow',Math.round(p*100))},
  onState(s,t){
   // The headline is as wide as the ride is fast.
   const slim=innerWidth/innerHeight<.85,goal=(slim?76:100)+(slim?18:34)*Math.min(1,t.pace)*Math.min(1.1,t.v/8.4||0)
   wide+=(goal-wide)*.09;if(Math.abs(wide-shown)>.35){shown=wide;$('h1').style.setProperty('--wide',wide.toFixed(1))}
   sound.update(t)}})
 window.rig=rig
 if(query.has('test')){rig.manual=true;rig.state.fade=1}
 body.classList.remove('loading');body.classList.add('ready');if(still)label();rig.wake()
 view.addEventListener('webglcontextlost',e=>{e.preventDefault();body.classList.add('flat')})
})().catch(fail)

// Hold to stop time, drag to walk around
const touch=new Map();let gap=0
const hold=on=>{rig?.hold(on);body.classList.toggle('held',on);$('#hint').style.setProperty('--held',on?1:0);$('#hint span').textContent=on?'Drag to look around. Let go to ride':'Press and hold to stop the rain'}
view.addEventListener('pointerdown',e=>{if(e.button)return;view.setPointerCapture(e.pointerId);touch.set(e.pointerId,[e.clientX,e.clientY]);if(!rig)return;rig.state.drag=true;if(rig.state.inspect===null)hold(true)})
view.addEventListener('pointermove',e=>{
 if(!rig)return
 const p=touch.get(e.pointerId)
 if(p){const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY
  if(touch.size===2){const [a,b]=[...touch.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)rig.zoom(gap/d);gap=d}else rig.drag(dx*(innerWidth<700?1.5:1),dy)}
 else if(e.pointerType==='mouse'&&!still)rig.pointer(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)})
const up=e=>{if(!touch.delete(e.pointerId))return;gap=0;if(!touch.size&&rig){rig.state.drag=false;if(rig.state.inspect===null)hold(false)}}
view.addEventListener('pointerup',up);view.addEventListener('pointercancel',up);view.addEventListener('contextmenu',e=>e.preventDefault())
view.addEventListener('wheel',e=>{if(rig&&(rig.state.hold||rig.state.inspect!==null)){e.preventDefault();rig.zoom(Math.exp(e.deltaY*.0012))}},{passive:false})

const pause=$('#pause'),label=()=>{const p=!rig.state.play;pause.textContent=p?'Play':'Pause';pause.setAttribute('aria-pressed',p)}
pause.onclick=()=>{rig?.play(!rig.state.play);rig&&label()}
$('#sound').onclick=e=>{const on=sound.toggle();e.target.textContent=on?'Sound on':'Sound off';e.target.setAttribute('aria-pressed',on)}

const stops=$('.stops')
stops.innerHTML=STOPS.map((s,i)=>`<button role="tab" data-i="${i}" aria-selected="false">${s.name}</button>`).join('')
function go(i){rig.inspect(i);stops.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-selected',i===j));$('#line').textContent=STOPS[i].text}
stops.onclick=e=>{const b=e.target.closest('button');if(b)go(+b.dataset.i)}
$('#walk').onclick=()=>{if(!rig)return;body.classList.add('tour');$('#tour').inert=false;$('main').inert=true;go(0);stops.querySelector('button').focus({preventScroll:true})}
const leave=()=>{if(!body.classList.contains('tour'))return;rig.inspect(null);body.classList.remove('tour');$('#tour').inert=true;$('main').inert=false;$('#walk').focus({preventScroll:true})}
$('#ride').onclick=leave
addEventListener('keydown',e=>{
 if(e.key==='Escape')return leave()
 if(body.classList.contains('tour')&&/^Arrow(Down|Right|Up|Left)$/.test(e.key)){const n=STOPS.length,i=(rig.state.inspect+(/Down|Right/.test(e.key)?1:n-1))%n;go(i);stops.children[i].focus();e.preventDefault();return}
 if(e.code==='Space'&&!e.repeat&&!e.target.closest('button,a')&&rig?.state.inspect===null){e.preventDefault();hold(true)}
 else if(e.code==='Space'&&!e.target.closest('button,a'))e.preventDefault()
 if(rig?.state.hold&&e.key==='ArrowLeft')rig.drag(-26,0);if(rig?.state.hold&&e.key==='ArrowRight')rig.drag(26,0)
 if(e.key==='p')pause.click()})
addEventListener('keyup',e=>{if(e.code==='Space'&&rig?.state.hold)hold(false)})
addEventListener('blur',()=>{if(rig?.state.hold){touch.clear();rig.state.drag=false;hold(false)}})
