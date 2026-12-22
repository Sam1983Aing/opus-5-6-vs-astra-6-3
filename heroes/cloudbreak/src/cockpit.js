import * as T from 'three'
import {pi,tau,sin,cos,v,surface,rubber,mat,dark,black,gun,steel,silver,gold,blue,alloy,add,pipe,axle,ring,box,cable,cap,label,flush} from './parts'

import {finish} from './finishes'
// Sections of the reservoir-side pivot, finger bed and returned tip.
// Coordinates and half-widths are in millimetres across the handlebar.
export function brakeBlade(s){
 const stations=[
  [239,405,980,6.4,7.8],[249,419,968.4,7.8,7.3],
  [254,422,966,7.6,6.9],[268,423.4,964.6,6.1,5.7],
  [283,420.3,963.9,5.55,5.55],[290,419,963,5.5,5.5],
  [305,412.8,958.8,5.35,5.6],[318,405,953.9,5.14,5.98],
  [326,401.3,951.2,5.18,6.4],[330,400.9,950,6.47,6.73],
  [333.5,403.4,948.8,8.2,6.56],[336,406.6,947.6,7.5,5.84],
  [339,409.1,946.9,4.5,4.32],[340.35,409.8,946.8,2.2,2.76],
  [340.8,409.9,946.8,.12,.19]]
 const n=16,p=[],uv=[],idx=[]
 const spine=new T.CatmullRomCurve3(stations.map(([z,x,y])=>v(x,y,z)))
 const widths=new T.CatmullRomCurve3(stations.map(([z,x,y,w,h])=>v(w,h,z)))
 const power=x=>Math.sign(x)*Math.pow(Math.abs(x),.79)
 for(let i=0;i<=42;i++){
  const t=i/42,o=spine.getPoint(t),size=widths.getPoint(t)
  for(let j=0;j<n;j++){
   const a=j*tau/n,u=power(cos(a)),w=power(sin(a))
   const q=p.length/3,r=i*n+(j+1)%n
   p.push((o.x+size.x*u-.65*w)*.001,(o.y+size.y*w)*.001,s*o.z*.001)
   uv.push(t,j/n)
   if(i>0)idx.push(q-n,r-n,q,r-n,r,q)
  }
 }
 for(let j=1;j<n-1;j++){
  const k=42*n
  idx.push(k,k+j,k+j+1,0,j+1,j)
 }
 if(s===-1)idx.reverse()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
const grip=surface(0x272729,0,.588)
finish(grip,'grip')
export function cockpit(lowers,option){
 // All fork parts use the same centreline as the suspension movement.
 const point=(s,t)=>[.63-.236*t,.377+.419*t,s*.065]
 const leg=(s,a,b,r,m,r2=r,n=28)=>pipe(point(s,a),point(s,b),r,m,r2,n)
 function bolt(a,b,r=.004){
  const p=v(...a),u=v(...b).sub(p).normalize()
  pipe(a,b,r,steel,r*.9,12)
  pipe(b,v(...b).addScaledVector(u,.00045).toArray(),r*.49,dark,r*.49,6)
 }
 const mark=new T.MeshStandardMaterial({map:label(256,512,c=>{
  c.fillStyle='#ebded0';c.font='900 110px Archivo, Arial';c.translate(125,247);c.rotate(-Math.PI*.5);c.textAlign='center';c.fillText('AIR',0,44)
  c.fillStyle='#ef6928';c.fillRect(-176,-84,352,18)
 }),transparent:true,depthWrite:false,alphaTest:.03,roughness:.6})
 for(const s of [-1,1]){
  const z=.065*s
  // Wrap the marking around the casting, including its slight taper.
  const print=new T.CylinderGeometry(.02495,.0228,.101,24,1,true,-.925,1.85)
  add(print.rotateY(s<0?pi:0).rotateZ(.513).translate(...point(s,.255)),mark)
  leg(s,-.02,.6,.021,mat,.027)
  leg(s,.038,.145,.023,black,.022)
  leg(s,.555,.59,.027,black,.029)
  leg(s,.59,.61,.029,black)
  leg(s,.61,.626,.027,gun,.026)
  leg(s,.625,.64,.026,rubber,.022)
  leg(s,.64,.644,.022,dark,.020)
  for(const t of [.379,.416,.453])leg(s,t,t+.013,.0267,t===.379?gun:black)
  leg(s,.49,.496,.0268,alloy)
  leg(s,.546,.556,.0275,gold)
  leg(s,.62,.624,.027,alloy)
  cable([[.51,.589,z],[.511,.641,z],[.508,.724,z*.83],[.51,.76,z*.49],[.513,.765,0]],.0115,mat,16,10)
  axle(.63,.377,.046*s,.082*s,.0215,mat,24)
 }
 flush(lowers)
 option(lowers,[0],()=>{
  // Shallower 150 mm fork. Long seals meet the black stanchions higher up.
  for(const s of [-1,1]){
   leg(s,.595,.663,.027,mat,.0255)
   leg(s,.659,.679,.026,rubber,.021)
  }
 })
 for(const id of [1,2])option(lowers,[id],()=>{
 // Arched guard, rolled lip and two recessed stay bolts.
 const skin=[],uv=[],ix=[]
 function guard(u,v){
  const t=(id===2?1.21+u*.917:1.35+u*.75)+.09*v*v*(1-2*u),r=.402-.014*v*v-.018*(1-Math.pow(1-u,2))
  return [.63+r*cos(t),.377+r*sin(t),v*(.047-.01*u)]
 }
 for(let i=0;i<=28;i++)for(let j=0;j<=10;j++){
  const u=i/28,v=j/5-1
  skin.push(...guard(u,v));uv.push(u,j/10)
  const b=i*11+j
  if(i&&j)ix.push(b-12,b-1,b,b-12,b,b-11)
 }
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(skin,3));shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 shell.setIndex(ix);shell.computeVertexNormals();const mud=mat.clone();mud.side=T.DoubleSide;add(shell,mud)
 for(const s of [-1,1]){
  cable(Array.from({length:12},(_,i)=>guard(i/11,s)),.0019,rubber,22,6)
  const end=guard(.58,s)
  pipe(end,[.51,.62,.065*s],.008,black,.006,12)
  bolt(end,[end[0],end[1],end[2]+.011*s],.0057)
 }
 if(id===2){
  for(const s of [-1,1]){
   leg(s,.055,.143,.0264,mat,.0277)
   leg(s,.138,.146,.028,gun)
   leg(s,.368,.378,.0274,gold)
   leg(s,.46,.529,.0275,black,.0285)
   leg(s,.5,.505,.0288,gold)
   const edge=Array.from({length:17},(_,k)=>guard(k/16,s*.64))
   cable(edge,.0028,gun,24,6)
  }
 }
 })
 cap(.63,.377,.081,.015)
 // Caliper and hose guide. The last section slides through the guide as
 // the fork compresses. Both ends follow the dropout.
 box(.554,.434,-.048,.041,.076,.032,mat,.006,-.66)
 box(.553,.438,-.068,.036,.066,.014,black,.005,-.66)
 for(const [x,y] of [[.541,.424],[.565,.453]]){
  axle(x,y,-.068,-.077,.0135,gun,18)
  bolt([x,y,-.077],[x,y,-.079],.005)
 }
 cable([[.549,.452,-.065],[.537,.472,-.092],[.514,.531,-.094],[.484,.607,-.094],[.454,.662,-.094]],.0028,rubber,14,8)
 box(.502,.571,-.089,.034,.009,.013,gun,.002,.513)
 box(.479,.612,-.089,.034,.009,.013,gun,.002,.513)
 flush(lowers)

 // Paired shoulders, turned stanchions, sag ring and knurled top dials.
 for(const s of [-1,1]){
  const z=.065*s
  leg(s,.18,1,.0189,gold,.0189,40)
  if(s===1)leg(s,.86,.866,.0204,rubber)
  leg(s,.956,.969,.020,gun,.024)
  leg(s,.969,1.038,.024,black,.025)
  leg(s,1.038,1.046,.025,black,.022)
  leg(s,1.046,1.054,.0208,gun,.0208,12)
  leg(s,1.054,1.067,.0158,s===1?blue:gold,.0165,20)
  leg(s,1.067,1.072,.012,black,.011,16)
  leg(s,1.072,1.075,.0051,silver,.0047,12)
  leg(s,1.075,1.076,.0027,dark,.0027,6)
  for(let i=0;i<12;i++){
   const x=.0156*cos(tau*i/12),dz=.0156*sin(tau*i/12)
   const knurl=t=>{const [a,b]=point(s,t);return [a+.871*x,b+.491*x,z+dz]}
   pipe(knurl(1.055),knurl(1.066),.0016,s===1?blue:gold,.0016,6)
  }
  box(.391,.804,z*.55,.046,.023,.078,black,.005,.513)
 }
 pipe([.391,.806,0],[.318,.977,0],.018,gun)
 pipe([.391,.806,0],[.394,.8,0],.0365,black)
 pipe([.335,.931,0],[.328,.948,0],.036,black,.025)
 pipe([.328,.948,0],[.315,.98,0],.024,mat)
 pipe([.325,.955,0],[.324,.957,0],.0244,gun)
 // Steerer cap and split faceplate.
 box(.339,.976,0,.078,.034,.048,black,.005,.25)
 pipe([.32,.968,0],[.309,.995,0],.021,black)
 pipe([.309,.995,0],[.308,.997,0],.0192,gun,.0182)
 bolt([.308,.997,0],[.307,.999,0],.0062)
 axle(.365,.983,-.031,.031,.024,mat)
 box(.384,.983,0,.014,.043,.055,gun,.004)
 for(const s of [-1,1]){
  for(const y of [.968,.998])bolt([.389,y,.019*s],[.394,y,.019*s],.0044)
  bolt([.327,.977,.022*s],[.327,.977,.026*s],.0043)
  // Riser and lock-on grip. Contact matches the rider's palm and thumb.
  const pos=t=>[.376-.132*t,1.006+.027*t,s*t]
  cable([[.365,.983,0],[.365,.983,.06*s],[.37,.996,.10*s],pos(.173),pos(.254),pos(.385)],.014,black,24,16)
  pipe(pos(.262),pos(.39),.0172,grip,.0172,32)
  pipe(pos(.272),pos(.277),.0183,rubber,.01735,28)
  pipe(pos(.375),pos(.386),.01725,grip,.0185,28)
  pipe(pos(.26),pos(.27),.0185,gun)
  pipe(pos(.268),pos(.27),.0189,alloy)
  for(const j of [.277,.282,.287,.368,.373,.378])pipe(pos(j),pos(j+.0019),.01784,mat,.01784,28)
  pipe(pos(.388),pos(.397),.018,black)
  pipe(pos(.385),pos(.389),.0185,gun)
  pipe(pos(.397),pos(.399),.0148,gun,.0126,28)
  pipe(pos(.399),pos(.4004),.0112,mat,.0103,24)
  pipe(pos(.399),pos(.401),.0045,black,.0045,6)
  pipe(pos(.40096),pos(.40128),.00268,gun,.00244,6)
  pipe(pos(.40123),pos(.40132),.00197,dark,.00197,6)
  pipe(pos(.3898),pos(.3907),.01818,gun,.01818,36)
  pipe(pos(.3955),pos(.3965),.01819,gun,.01805,36)
  bolt([.342,1.029,.264*s],[.342,1.034,.264*s],.0036)
  // Reservoir, pivot, reach screw and hooked lever blade.
  pipe(pos(.226),pos(.25),.018,gun)
  pipe(pos(.227),pos(.233),.0186,mat)
  box(.373,.996,s*.24,.077,.026,.024,black,.005,-.42)
  box(.377,1.005,s*.24,.046,.008,.026,gun,.002,-.42)
  box(.405,.979,s*.24,.027,.028,.026,mat,.005,-.42)
  bolt([.406,.985,.24*s],[.411,.994,.24*s],.0055)
  axle(.391,.978,.242*s,.261*s,.0047,gun,14)
  add(brakeBlade(s),black)
  // Reach adjustment at the knuckle, tucked under the pivot.
  axle(.405,.978,.251*s,.254*s,.0064,gun,24)
  axle(.405,.978,.254*s,.25442*s,.00438,alloy,18)
  axle(.405,.978,.25442*s,.25468*s,.0024,dark,6)
  // A shift paddle and an assist switch sit inboard of the brake clamps.
  pipe(pos(.193),pos(.208),.0164,gun)
  box(.34,.993,.2*s,.036,.03,.032,mat,.005,-.28)
  box(.319,.984,.215*s,.03,.009,.029,gun,.003,-.3,0,.34*s)
  pipe([.334,.989,.211*s],[.319,.984,.222*s],.0055,gun,.0041,12)
  box(.319,.984,.24*s,.023,.011,.025,rubber,.003,-.3)
  // Recessed adjuster, paddle texture and cable-stop hardware.
  for(let j=0;j<4;j++){
   const t=.2334+j*.004
   box(.307,.988,t*s,.002,.007,.00135,mat,.0006,-.33)
  }
  axle(.333,.994,.214*s,.217*s,.006,gun,18)
  axle(.333,.994,.217*s,.218*s,.003,black,6)
  bolt([.36,1.011,.239*s],[.363,1.016,.239*s],.0031)
  bolt([.391,.998,.239*s],[.393,1.002,.239*s],.0028)
  for(const y of [.983,.997])pipe([.336,y,.193*s],[.323,y,.193*s],.0041,gun,.0032,14)
  // Two hose ends. A hexagonal nut seats in the reservoir, followed
  // by a slim crush collar and an elastomer boot along the actual hose.
  const base=v(.412,.971,.223*s)
  const aim=v(...(s===1?[.458,.94,.166]:[.483,.921,-.156])).sub(base).normalize()
  const swage=(a,b,r,R,m,n=14)=>pipe(base.clone().addScaledVector(aim,a).toArray(),base.clone().addScaledVector(aim,b).toArray(),r,m,R,n)
  swage(-.008,.0005,.0068,.0068,gun,6)
  swage(.0005,.002,.0063,.005,alloy)
  swage(.0019,.0098,.0052,.004,rubber)
  swage(.0097,.0108,.0042,.00365,black)
  // Narrow control leads enter the shoulder of the head tube.
  const g=[.342,.905,.036*s],f=[.358,.911,.044*s]
  pipe(g,f,.0085,mat,.0053,14)
  pipe([.349,.993,.2*s],[.367,.988,.19*s],.0055,gun,.0043,12)
  cable([[.36,.99,.194*s],[.416,.97,.149*s],[.421,.938,.093*s],[.39,.921,.063*s],f],.00225,rubber,24)
  pipe([.395,.982,.24*s],[.419,.967,.217*s],.0053,gun,.0043,12)
 }
 // Single rear hose. The front hose passes a guide below the crown, then
 // overlaps the moving lower section along the axis of fork travel.
 pipe([.336,.834,.035],[.354,.837,.051],.009,mat,.0058,14)
 cable([[.412,.971,.223],[.458,.94,.166],[.466,.882,.103],[.433,.843,.083],[.354,.837,.051]],.0029,rubber,30)
 cable([[.412,.971,-.223],[.483,.921,-.156],[.487,.85,-.111],[.424,.773,-.096],[.411,.738,-.094]],.0029,rubber,28)
 pipe([.411,.738,-.094],[.464,.644,-.094],.0032,rubber,.0032,12)
}
