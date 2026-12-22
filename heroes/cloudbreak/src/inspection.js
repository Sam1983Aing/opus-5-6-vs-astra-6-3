import * as T from 'three'
import {solve} from './kinematics.js'

// Local centre, visible span in metres, angle, elevation and a short
// tracking move. Work along the chain, around the rear wheel and back
// on the brake side. Each lens is positioned relative to the chassis.
export const stops=[
 ['Suspension\nfork','Watch the gold stanchions slide into the lowers as the front wheel hits a bump.',.466,.689,.057,.524,2.013,.109],
 ['Rear\nshock','The rear wheel pushes the linkage up, driving the piston into the shock.',-.062,.635,.022,.361,1.284,.106],
 ['Drivetrain','Trace the chain from the front ring to the stack of sprockets on the rear hub.',-.534,.341,.068,.475,1.032,.063],
 ['Mid-drive\nmotor','The motor sits low around the crank. A ribbed guard takes the hits from below.',-.163,.365,-.059,.351,-1.565,.076],
 ['Disc\nbrake','The rotor turns with the wheel. The caliper stays fixed to the fork.',.63,.377,-.066,.358,-1.824,.047],
 ['Cockpit','The wide bar puts both brake levers within reach of the rider’s index fingers.',.371,1.008,0,.862,3.466,.459]
]
const {sin,cos,atan2,abs,max,min,PI}=Math
const wrap=x=>atan2(sin(x),cos(x)),mix=T.MathUtils.lerp
export function inspection(){
 const pivot=new T.Vector3(),start=new T.Vector3(),goal=new T.Vector3()
 const v=new T.Vector3(),spring={}
 let prev=-1,zoom=0,clock=0,progress=1,duration=1
 let span=1,az=0,el=0,oldAz=0,oldEl=0,oldSpan=1,arc=0
 let join=1,joinFrom=0,joinTo=0
 const out={pivot}
 return (part,dt,paused,hold,reduce,guide,bike,m)=>{
  const active=part>=0,change=prev!==part
  const entering=change&&active&&prev<0,leaving=change&&!active
  if(change){
   clock=0
   if(entering||leaving){
    join=0;joinFrom=zoom;joinTo=active?1:0
    if(leaving&&zoom===1)arc=wrap(arc)
   }
   if(active){
    progress=entering&&zoom<.002?1:0
    start.copy(pivot);oldAz=az;oldEl=el;oldSpan=span
    duration=.69+.184*abs(wrap(stops[part][6]-az))
   }
  }
  if(!active&&zoom===0&&joinTo===0){
   prev=-1
   out.span=1;out.zoom=0;out.arc=0;out.el=0;out.active=false
   return out
  }
  if(!paused&&!reduce&&!hold&&active)clock+=dt
  join=reduce?1:min(1,join+dt/(joinTo?.997:1.12))
  zoom=mix(joinFrom,joinTo,join*join*(3-2*join))
  progress=reduce?1:min(1,progress+dt/duration)
  const u=progress*progress*(3-2*progress)
  const cross=4*u*(1-u)
  if(active){
   const [,,x,y,z,width,b,f]=stops[part]
   const t=clock
   const sway=sin(.708*t),lift=sin(.936*t),push=.5-.5*cos(.969*t)
   let a=b,h=f,scale=1
   goal.set(x,y,z)
   if(part===0){
    // Slide down the shaft. Split the front travel between the fixed
    // stanchion and the moving lower to keep the wiper seal in focus.
    const travel=(m.travel-.048)*.48+sway*.055
    goal.x-=.491*travel;goal.y+=.871*travel
    a+=.298*sway;h+=.113*lift;scale-=.148*push
   }else if(part===1){
    solve(m.compression,spring)
    goal.x-=.068*sway;goal.y-=.017*sway
    goal.x+=.5*spring.stroke;goal.y+=.14*spring.stroke
    a+=.287*lift;h-=.101*sway;scale-=.181*push
   }else if(part===2){
    solve(m.compression,spring)
    goal.x-=.077*sway;goal.y+=.69*(m.compression-.025)
    goal.x+=spring.ax+.63
    a+=.284*sway;h+=.086*lift;scale-=.14*push
   }else if(part===3){
    goal.x+=.034*sway;goal.y+=.018*lift
    a-=.172*sway;h+=.108*lift;scale-=.162*push
   }else if(part===4){
    goal.x-=.491*m.travel+.014*sway;goal.y+=.871*m.travel+.022*lift
    a+=.263*sway;h-=.135*lift;scale-=.202*push
   }else{
    goal.z-=.042*sway;goal.x+=.015*lift
    a-=.412*sway;h+=.246*lift;scale-=.076*push
   }
   // Give the camera room to travel outside the rear tire as it
   // changes sides. The same bridge works for non-adjacent stops.
   const turn=wrap(b-oldAz)+a-b
   const clearance=cross*T.MathUtils.smoothstep(abs(turn),.69,2.48)
   pivot.lerpVectors(start,goal,u)
   span=mix(oldSpan,width*scale,u)+clearance*.498
   az=oldAz+turn*u
   el=mix(oldEl,h,u)+clearance*.329
  }
  // Carry part of the chassis bank into the move. The eye is never
  // parented to the wheel, which is spinning and translating.
  v.set(-cos(el)*cos(az),sin(el),cos(el)*sin(az))
  v.applyEuler(orient.set(m.lean*.62,-Math.atan(m.bank),m.grade*.39,'YZX'))
  const angle=atan2(v.z,-v.x)
  if(entering&&zoom<.008||zoom===0)arc=wrap(angle-guide)
  else arc+=wrap(angle-guide-arc)
  prev=part
  out.span=span;out.zoom=zoom;out.arc=arc;out.el=Math.asin(v.y)
  out.active=join<1||active&&progress<1
  return out
 }
}
const orient=new T.Euler()

