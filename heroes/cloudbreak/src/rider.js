import {indexBaked} from './bike-index'
import {balance} from './balance'
import {spindle} from './footwork'
import {colours} from './colours'
import {collar} from './collar'
import {fitNape} from './nape'
import {response} from './reaction'
import {makeGloves} from './gloves'
import {jerseyCut,cloth} from './textile'
import {makeShoes} from './shoes'
import {tailoring,equipment} from './kit'
import {fitHelmet} from './helmet'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,sqrt}=Math,ta=2*PI
const v=(...a)=>new T.Vector3(...a),up=v(0,1,0)
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(p,g,m,x=0,y=0,z=0){
 const b=new T.Mesh(g,m);b.position.set(x,y,z);p.add(b);b.castShadow=b.receiveShadow=true;return b
}
function round(p,m,x,y,z,a,b,c,r=0){
 const o=mesh(p,new T.SphereGeometry(1,20,12),m,x,y,z)
 o.scale.set(a,b,c);o.rotation.z=r;return o
}
function bake(p){
 const sets=new Map()
 for(let o of p.children.slice()){
  if(!o.isMesh)continue
  o.updateMatrix()
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.applyMatrix4(o.matrix);p.remove(o);o.geometry.dispose()
  if(!sets.has(o.material))sets.set(o.material,[])
  sets.get(o.material).push(g)
 }
 for(const [m,gs] of sets)mesh(p,mergeGeometries(gs),m)
 // Compact the fixed equipment before assigning the wrist weights.
 indexBaked(p)
}
const mat=(color,r=.7,m=0)=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,side:T.DoubleSide})
function logo(){
 const c=document.createElement('canvas');c.width=c.height=512
 const d=c.getContext('2d');d.fillStyle='#ffebcb';d.translate(51,94);d.scale(7.3,7.3)
 d.fill(new Path2D('M0 34 22 2h10L10 34zm15 0L36 2l20 32H27l6-8h8l-5-9-11 17z'))
 d.resetTransform();d.font='950 62px Archivo, sans-serif';d.transform(1,0,-.18,1,0,0);d.textAlign='center';d.fillText('CLOUDBREAK',332,437)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map:t,alphaTest:.34,roughness:.8})
}
const dir=v(),perp=v()
function along(obj,a,b,rest){
 dir.subVectors(b,a)
 const length=dir.length()
 obj.position.copy(a)
 obj.quaternion.setFromUnitVectors(up,dir.multiplyScalar(1/length))
 obj.scale.y=length/rest
}
// Two-link IK, with an outward pole at each elbow and a forward pole at each knee.
function bend(j,a,b,la,lb,x,y,z){
 dir.subVectors(b,a)
 const d=dir.length(),proj=(d*d+la*la-lb*lb)/(2*d)
 dir.multiplyScalar(1/d);perp.set(x,y,z);perp.addScaledVector(dir,-perp.dot(dir)).normalize()
 j.copy(a).addScaledVector(dir,proj).addScaledVector(perp,sqrt(Math.max(.0005,la*la-proj*proj)))
}
export function makeRider(parent,plate,coast){
 const rider=group(parent),body=group(rider),head=group(rider),seat=group(rider)
 const jersey=jerseyCut(body,mesh),pants=cloth(),seam=mat(0x1d2021),rubber=mat(0x0f1011),guard=mat(0x2b2d2d),shell=mat(0xfff6da,.32,.09),patch=logo()
 const {pack}=equipment({group,mesh,bake,mat,seam,guard,rubber})
 const footwear=makeShoes({mesh,mat,bake,group,round})
 const gloves=makeGloves({group,mat,bake,mesh})
 const belt=pack(body)
 // Neck follows the shoulder line and runs into the liner under the helmet.
 const dress=collar({rider,head,body})
 const slide=v(),behind=new Float64Array(22),ahead=new Float64Array(22)
 const settle=new T.Euler(0,0,0,'YZX')
 round(seat,seam,.004,-.045,0,.104,.079,.114,-.16)
 head.scale.setScalar(.858)
 fitHelmet({p:head,plate,shell,dark:seam,rubber,patch,mat,mesh,bake,round})
 const sides=[-1,1].map(s=>{
  const leg=tailoring(rider,false,s,pants),arm=tailoring(rider,true,s,pants)
  const shoe=group(rider,-.192+.155*s,.347-.027*s,.159*s)
  shoe.rotation.z=-.05
  shoe.translateY(.0085)
  footwear(shoe,s)
  const ankle=v(-.091,.098,0).applyQuaternion(shoe.quaternion).add(shoe.position)
  const wrist=v(.276,1.063,.33*s)
  const hand=group(rider,.376-.132*.325,1.006+.027*.325,.325*s)
  const follow=gloves(hand,s),rest=wrist.clone()
  return {s,shoe,hand,rest,follow,ankle,wrist,leg,arm,hip:v(),knee:v(),shoulder:v(),elbow:v()}
 })
 const nape=fitNape(head,body)
 const hips=v(),shoulders=v(),span=v(),twist=new T.Quaternion(),sample=new Float64Array(22)
 const wristDelta=v(),palmAxis=v(),neutral=v()
 let model=1
 const isolate=balance()
 const heelBone=v(-.091,.098,0)
 const seamNormal=v(),opposite=v()
 function bindCentre(){
  const left=sides[0].leg.g.attributes.normal,right=sides[1].leg.g.attributes.normal
  for(let i=0;i<=64;i++){
   const f=(1.25-i/64)%1
   if(f>.1875&&f<.8125)continue
   seamNormal.fromBufferAttribute(left,i)
   opposite.fromBufferAttribute(right,64-i)
   seamNormal.add(opposite).normalize()
   left.setXYZ(i,seamNormal.x,seamNormal.y,seamNormal.z)
   right.setXYZ(64-i,seamNormal.x,seamNormal.y,seamNormal.z)
  }
 }
 function pose(d,lean,hit,grade,climb=0,phase=0,tuck=0,concealed=false){
  response(d,sample)
  const [pressure,sink,bounce,turn,ripple,echo,impact,drop,sight,roll,pitch,lift,fall,sway,air,brace,soften,press,heel,strike,release,open]=sample
  const a=d*ta/168,breath=sin(a*12+.42*sin(3*a)),beat=sin(21*a+.71*cos(7*a))
  const {dX,dY,dZ,turn:arc,hit:force}=isolate(d,model)
  const load=.105*(hit+force-.28)+.895*pressure
  const settled=grade+.94*arc
  const bank=.55*roll+.29*turn+.16*lean
  const error=settled-pitch,correction=.063*Math.tanh(8.6*error)
  const weight=bank*bank
  // Give the bike space to turn beneath the rider. The downhill foot
  // braces against the outside pedal, while the inside knee opens.
  // Rock the cranks as the rider weights the outside foot. Each heel
  // settles around its own pedal axle before solving hip reach.
  const landing=strike-release
  // The rider compresses the lip, extends, then draws the bike up under
  // the torso. A separate impulse reaches shoulders before hips on impact.
  const position=d-168*Math.floor(d/168)
  const pulse=(at,width)=>Math.exp(-(((position-at)/width)**2))
  const prepare=pulse(100.06,1.27),pop=pulse(102.55,1.05)
  const high=pulse(105.35,2.25),extend=pulse(108.69,1.44)
  const elbows=pulse(110.45,.76),knees=pulse(110.96,.96)
  const descent=pulse(86.7,5.38)
  const footAngle=.116+.206*press+.077*open+.055*soften+.024*landing
  const rock=footAngle*(1-climb)+.17*climb-phase
  const back=(.072+.069*heel+.033*press+.039*landing)*(1-climb)+climb*(.058-.104*cos(rock))
  const lead=(.085+.077*heel-.059*press-.016*open-.019*landing)*(1-climb)+climb*(.058+.104*cos(rock))
  coast?.(rock,back,lead)
  if(concealed)return
  for(const {s,shoe,ankle} of sides){
   shoe.rotation.z=-.05+(s<0?back:lead)
   spindle(shoe.position,s,rock);shoe.translateY(.0085)
   ankle.copy(heelBone).applyQuaternion(shoe.quaternion).add(shoe.position)
  }
  const sinkLeg=.066*brace+.021*soften+.043*load+.070*weight+.020*strike+.015*landing
  const shift=-.071*load-.16*drop-.058*weight+.37*correction+.006*beat+.019*brace-.011*soften-.011*landing
  const step=.007*press+.004*heel+.005*open+.003*landing
  hips.set(-.437+shift,1.137-.079*Math.tanh(sinkLeg/.079)+.005*breath+.006*sin(14*a-.81)+.058*error,
    -.216*bank-.036*lean+.013*sin(16*a+.36*beat)-.007*press-.009*open)
  // Express the mass transfer in bicycle coordinates. The hands and
  // feet are solved later against the actual bar and pedal positions.
  hips.x+=.36*(dX-1.13*arc)
  hips.y+=.52*(dY-.433*arc)
  hips.z+=.45*dZ
  hips.x+=.026*prepare-.032*pop-.009*high-.034*extend-.04*knees+.013*descent
  hips.y+=-.064*prepare+.039*pop-.032*high+.03*extend-.059*knees-.018*descent
  hips.z+=.037*high
  hips.x+=.165*climb
  hips.y+=climb*(-.093+.008*sin(2*rock))
  hips.z+=.022*climb*cos(rock)
  for(const {s,ankle} of sides){
   const x=hips.x+.022*s+.015*bank*s-ankle.x,z=hips.z+.098*s-ankle.z
   const limit=ankle.y+sqrt(.834**2-x*x-z*z)-s*(.047*bank-.006+step)
   const excess=hips.y-limit
   hips.y-=(excess+Math.hypot(excess,.014))*.5
  }
  const dive=.023*soften+.016*brace+.066*impact+.039*sink+.012*ripple+.004*release
  shoulders.set(-.012+.32*shift+.71*correction+.052*(pitch+.33)+.021*impact,
    1.426-dive-.142*weight-.051*(pitch+.33)+.009*breath+.004*sin(24*a+.85),
    -.339*bank-.042*lean-.041*sight+.014*sin(16*a-.83))
  shoulders.x+=.48*(dX-1.42*arc)
  shoulders.y+=.62*dY
  shoulders.z+=.51*dZ
  shoulders.x+=.024*prepare-.033*pop+.031*high+.028*extend+.013*elbows+.043*descent
  shoulders.y+=-.074*prepare+.064*pop-.063*high+.043*extend-.083*elbows-.064*descent
  shoulders.z-=.026*high
  shoulders.x+=climb*(.128+.008*cos(rock*2))
  shoulders.y-=climb*(.071+.014*sin(2*rock))
  shoulders.z-=.035*climb*cos(rock)
  // Project onto a soft reach limit. The thorax changes pitch before the
  // hands would slide. Shoulder and elbow lengths remain constant.
  // Counter the bike's roll from the upper back. Let the outside
  // shoulder reach down and the elbow bend before the head comes up.
  const fallLine=Math.tanh((-.73*settled-.27*pitch-.34)*6.2)
  const carry=.5+.5*fallLine
  // The inside shoulder reaches a little further into the turn.
  // Let the elbows solve to the same grips after the weight transfer.
  const followTurn=Math.tanh(4.2*(turn-bank)+.62*bank+.36*climb*cos(rock))
  const stance=-bank*(.188+.316*carry)-.41*turn-.14*sight-.022*sin(17*a-.7)+.037*(impact-pressure)+.016*landing
  // Solve the pelvis and spine with the original reach. Isolate the
  // shoulder motion from the belt, then solve both arms from the yoke.
  const rotation=stance-.063*tuck*followTurn
  twist.setFromAxisAngle(up,stance)
  for(let iter=0;iter<4;iter++){
   const length=shoulders.distanceTo(hips)
   if(iter<3){
    const delta=(.545+.014*Math.tanh((length-.545)*33))/length
    shoulders.sub(hips).multiplyScalar(delta).add(hips)
   }
   along(body,hips,shoulders,.542)
   if(iter===3)twist.setFromAxisAngle(up,rotation)
   span.set(0,0,.172).applyQuaternion(twist).applyQuaternion(body.quaternion)
   if(iter===3)break
   const l=dir.copy(shoulders).sub(span).distanceTo(sides[0].rest)
   const r=dir.copy(shoulders).add(span).distanceTo(sides[1].rest)
   const far=.5*(l+r+Math.hypot(l-r,.028))
   const excess=far-.548,compress=.89*(excess+Math.hypot(excess,.028))/(2*far)
   shoulders.x+=(.276-shoulders.x)*compress;shoulders.y-=(shoulders.y-1.063)*compress
  }
  body.updateMatrix()
  belt.follow(bounce,bank,load,sway,fall)
  seat.position.copy(hips)
  // Look through the switchback and keep the horizon steadier than the
  // bicycle. The shoulders can dip under the helmet at impact.
  head.position.copy(shoulders)
  // Brace at the base of the skull. The head leads by a little more
  // on the drop and floats as the front shoulder absorbs the hit.
  // Keep sight of the runout with the outside shoulder high in a
  // steep bank. Extend through the nape a little instead of lifting
  // the chest. Both sides of the trail use the same load response.
  const braceLook=carry*Math.tanh(17*weight)
  const tilt=.838+.056*fallLine+.024*drop-.013*breath+.053*braceLook
  const reach=.262+.008*braceLook+.017*fallLine+.009*impact+.004*sink+.002*breath
  head.position.x+=-.788*arc+.43*dX+reach*cos(tilt)+.012*drop+.048*weight
  head.position.y+=.195*arc+.55*dY+reach*sin(tilt)+.022*impact+.005*sink+.008*drop+.008*fallLine+.014*braceLook+.004*carry
  head.position.z+=.39*dZ-.079*sight-.068*bank-.019*turn
  // Look down the runout on a sustained pitch. Keep the head over the
  // hands during the first impact, then tuck into the return stroke.
  const lookAhead=.5+.5*Math.tanh((-pitch-.404)*22)
  head.position.y+=.009*lookAhead-.004*release
  head.position.x+=.0035*lookAhead
  // Only transmit slow changes in pitch to the line of sight. The
  // chassis filter returns the difference from the raw wheel angle.
  const nod=.024*arc+.011*sink-.015*lookAhead-.139*descent-.071*high-.054*pop-.044*extend
  head.position.y-=.022*descent+.016*elbows
  head.rotation.set(-.63*lean-.22*bank,-.91*sight-.14*turn+.096*high,-.042-.974*grade+.271*pitch+.012*breath+nod-.032*tuck,'YZX')
  // The eyes lead a corner and the skull settles after the elbows.
  // Drive this from the same distance-sampled springs as the chassis.
  const flex=Math.tanh(1.38*soften+.93*release+3*drop)
  const leadTurn=Math.tanh(1.6*sight+3.8*(sight-bank)+.24*climb*cos(rock))
  const rebound=Math.tanh(3.9*(impact-sink)+.91*(brace-soften))
  if(tuck)nape.fit(tuck,climb,flex,leadTurn,rebound)
  // The shoulder blades slide around the ribs as the hands load the
  // bars. The sockets lead the seam a little. Keep the original spine,
  // line of sight and arm lengths, then solve the elbows from here.
  slide.set(1,0,0).applyQuaternion(twist).applyQuaternion(body.quaternion)
  const phaseAtRim=jersey.shape(d,hit,rotation,ripple,echo,air,lift,fall,load,bank,tuck,nape,climb)
  for(const {s,ankle,wrist,rest,follow,hand,leg,arm,hip,knee,shoulder,elbow} of sides){
   hip.copy(hips);hip.z+=.098*s
   hip.y+=s*(.047*bank-.006+step);hip.x+=.022*s+.015*bank*s
   shoulder.copy(shoulders).addScaledVector(span,s)
   if(tuck){
    const forward=.024+.004*Math.tanh(1.15*brace+2*impact-2*s*bank)
    shoulder.addScaledVector(slide,tuck*forward*(1-.23*climb))
   }
   // Steer the inside knee around the saddle nose while retaining both
   // leg lengths and the same contact. Ease in before the clearance limit.
   let pole=s*(.211+.013*sin(19*a)+.052*load+.097*weight+.059*brace+.023*soften+.024*strike)-.296*bank-.033*press-.037*open
   bend(knee,hip,ankle,.434,.438,1,0,pole)
   const gap=.142+.006*strike-s*knee.z
   pole+=s*(gap+Math.hypot(gap,.013))*(s>0?2.87:2.19)
   bend(knee,hip,ankle,.434,.438,1,0,pole)
   // The knuckles stay on the bar. Settle the elbow once, rotate the
   // wrist towards the forearm and then resolve both segments. Always
   // start with the rest wrist, even when jumping to a new station.
   const outside=bank*s
   const flare=1+.034*cos(19*a)+.16*impact-.24*outside+.036*landing+.22*high+.19*elbows+.12*descent
   const ax=-.77-.15*load-.31*outside+.087*impact
   const ay=-.125-.081*load-.12*outside-.071*impact+.085*brace+.057*landing
   bend(elbow,shoulder,rest,.312,.276,ax,ay,s*flare)
   neutral.subVectors(rest,hand.position)
   const radius=neutral.length()
   palmAxis.subVectors(elbow,hand.position).setLength(radius)
   wristDelta.copy(palmAxis).sub(neutral)
   const gain=.46/Math.sqrt(1+wristDelta.lengthSq()/.00154)
   wrist.copy(neutral).lerp(palmAxis,gain).setLength(radius).add(hand.position)
   follow(wristDelta.subVectors(wrist,rest))
   bend(elbow,shoulder,wrist,.312,.276,ax,ay,s*flare)
   leg.link(hip,knee,ankle,hips,body,load+.24*brace+.065*s*press,bank,0,tuck)
   arm.link(shoulder,elbow,wrist,hips,body,impact,bank,fall+.35*echo+.39*s*air,tuck)
  }
  if(tuck){
   // Sight the exit before the bars turn. Compare the slower chest
   // response less than a wheelbase behind with the shoulder load now.
   // Sampling the trail keeps the same pose on pause and reverse.
   response(d-.68,behind)
   response(d+1.12,ahead)
   const exit=Math.tanh(4.1*(ahead[8]-roll)+.52*sight)
   const lag=Math.tanh(1.45*(behind[16]-.52*brace-.48*soften)+.72*(behind[20]-release))
   const crest=Math.tanh(5.8*(behind[10]-ahead[10]))
   const amount=tuck*(1-.45*climb)
   settle.set((.031*exit+.015*open)*amount,-.064*exit*amount,
     (.038*lag+.028*crest+.007*breath)*amount)
  }
  dress(twist,tuck,phaseAtRim,settle)
  bindCentre()
 }
 function select(i,j=i){
  model=i
  const dye=colours[j]
  jersey.paint(dye)
  for(const {arm,leg} of sides){arm.paint(dye);leg.paint(dye)}
  shell.color.set([0xf6f2e4,0xfff4da,0x737e85][j])
 }
 return {rider,pose,select,head,hips}
}
