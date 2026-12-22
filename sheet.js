// Copy buttons
document.querySelectorAll('.copy').forEach(b=>b.addEventListener('click',async()=>{
  const box=b.closest('.ask')||b.closest('.pc'),text=(box.querySelector('.say')||box.querySelector('pre')).textContent
  let ok=true
  try{await navigator.clipboard.writeText(text)}catch{const t=document.createElement('textarea');t.value=text;t.style.position='fixed';document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}
  b.textContent=ok?'Copied':'Select it';b.classList.toggle('done',ok);setTimeout(()=>{b.textContent='Copy';b.classList.remove('done')},1600)
}))
// One video at a time
const videos=[...document.querySelectorAll('video')]
videos.forEach(v=>v.addEventListener('play',()=>videos.forEach(o=>o!==v&&o.pause())))
// Compare the two heroes
{const box=document.getElementById('duel'),bar=document.getElementById('bar');let x=54,on=false
 const set=v=>{x=Math.min(97,Math.max(3,v));box.style.setProperty('--x',x+'%');bar.setAttribute('aria-valuenow',Math.round(x))}
 const at=e=>{const r=box.getBoundingClientRect();set((e.clientX-r.left)/r.width*100)}
 box.addEventListener('pointerdown',e=>{on=true;box.setPointerCapture(e.pointerId);at(e)})
 box.addEventListener('pointermove',e=>on&&at(e))
 for(const n of['pointerup','pointercancel'])box.addEventListener(n,()=>on=false)
 bar.addEventListener('keydown',e=>{const d={ArrowLeft:-4,ArrowRight:4}[e.key];if(d){e.preventDefault();set(x+d)}})
 set(x)}
// The looping trail, seen from the side: 14 blocks of 12 m, whole waves per lap
{const c=document.getElementById('loop'),g=c.getContext('2d'),btn=document.getElementById('freeze'),still=matchMedia('(prefers-reduced-motion:reduce)').matches
 const L=168,B=12,K=2*Math.PI/L,h=x=>1.5*Math.sin(3*K*x+.6)+.7*Math.sin(8*K*x+2.2)+.22*Math.sin(23*K*x)
 let W=0,H=0,s=20,rate=still?0:1,hold=false,last=0,seen=false,frame=0
 const size=()=>{const r=devicePixelRatio||1;W=c.clientWidth;H=c.clientHeight;c.width=W*r;c.height=H*r;g.setTransform(r,0,0,r,0,0);draw()}
 function draw(){
  const m=W/104,u=Math.max(m*1.9,9),X0=W*.42,Y=H*.56,px=x=>X0+(x-s)*m,py=x=>Y-h(x)*m*1.7
  g.clearRect(0,0,W,H)
  const from=Math.floor((s-X0/m)/B)-1,to=Math.ceil((s+(W-X0)/m)/B)
  for(let i=from;i<=to;i++){const n=((i%14)+14)%14,a=i*B
   g.beginPath();g.moveTo(px(a),H);for(let j=0;j<=16;j++)g.lineTo(px(a+j*B/16),py(a+j*B/16));g.lineTo(px(a+B),H);g.closePath()
   g.fillStyle=n===0?'#ffd21f':n%2?'#2c463d':'#36564b';g.fill()
   g.fillStyle=n===0?'#14201c':'#b9c8c1';g.font='500 15px Plex,monospace';g.textAlign='center';g.fillText(n+1,px(a+B/2),H-18)}
  // The rider
  const r=u*1.55,b=u*2.5/m,p=[s-b,s+b].map(x=>[px(x),py(x)-r]),ang=Math.atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])
  g.lineWidth=Math.max(2,u*.3);g.strokeStyle='#fff';g.lineCap=g.lineJoin='round'
  for(const[q,w]of p){g.beginPath();g.arc(q,w,r,0,7);g.stroke();const t=s*m/r;for(let k=0;k<3;k++){const A=t+k*Math.PI/3;g.beginPath();g.moveTo(q-Math.cos(A)*r,w-Math.sin(A)*r);g.lineTo(q+Math.cos(A)*r,w+Math.sin(A)*r);g.globalAlpha=.4;g.stroke();g.globalAlpha=1}}
  g.save();g.translate((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2);g.rotate(ang)
  const ln=(col,wd,...q)=>{g.strokeStyle=col;g.lineWidth=wd*u;g.beginPath();q.forEach(([x,y],i)=>i?g.lineTo(x*u,y*u):g.moveTo(x*u,y*u));g.stroke()}
  ln('#c4f135',.5,[-2.5,0],[-.2,.2],[1.7,-2.4],[-1,-2.2],[-.2,.2]);ln('#fff',.4,[2.5,0],[1.6,-3.1]);ln('#8fa39a',.95,[-.1,.1],[.5,-1.7],[-1.5,-3.5]);ln('#ffd21f',1.3,[-1.5,-3.8],[.5,-5.8]);ln('#ffd21f',.75,[.4,-5.4],[1.6,-3.3])
  g.fillStyle='#fff';g.beginPath();g.arc(1.4*u,-6.9*u,1.05*u,0,7);g.fill();g.restore()
 }
 const tick=t=>{frame=0;const dt=last?Math.min(.05,(t-last)/1000):0;last=t;rate+=((hold?0:1)-rate)*(1-Math.exp(-dt*7));s+=dt*11*rate;draw();if(seen)frame=requestAnimationFrame(tick)}
 const go=()=>{if(seen&&!still&&!frame){last=0;frame=requestAnimationFrame(tick)}}
 const press=v=>{hold=v;btn.textContent=v?'Let go to ride':'Press and hold'}
 for(const el of[btn,c]){el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);press(true)});for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,()=>press(false));el.addEventListener('contextmenu',e=>e.preventDefault())}
 btn.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();press(true)}});btn.addEventListener('keyup',()=>press(false));btn.addEventListener('blur',()=>press(false))
 if(still)btn.hidden=true
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;go()}).observe(c);new ResizeObserver(size).observe(c);size();document.fonts?.ready.then(draw)}
