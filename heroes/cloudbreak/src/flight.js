// Velocities are metres per simulated second. The aerial path is straight
// in plan. A separate pitch, roll and yaw give the rider room to move.
export const launch=102.05,touchdown=109.95,mid=106,run=3.95
export const speedAcross=9.55,gravity=9.81
const grade=-.15,bias=.4
const slope=gravity*run/speedAcross**2
const square=t=>t*t
const shape=x=>1-square((x-mid)/run)
export const loft=x=>Math.max(0,shape(x))
export const parabola=x=>bias+grade*(x-mid)+.5*run*slope*shape(x)
const curve=(u,y0,d0,y1,d1)=>y0+u*(d0+u*(3*(y1-y0)-2*d0-d1+u*(d0+d1-2*(y1-y0))))
function join(x,left,right,a,b,da,db){
 const w=right-left,t=(x-left)/w
 // A quintic Hermite segment with zero curvature at both joins.
 const gap=b-a,entry=da*w,exit=db*w
 return a+t*entry+t**3*(10*gap-6*entry-4*exit+t*(8*entry+7*exit-15*gap+t*(6*gap-3*entry-3*exit)))
}
export function jumpBed(base){
 const entry=94,exit=120
 const y=base(mid)
 const slopeAt=x=>(base(x+.02)-base(x-.02))/.04
 const up=launch-entry,down=exit-touchdown
 const a=base(entry),b=base(exit)
 const rise=y+parabola(launch),fall=y+parabola(touchdown)
 const start=slopeAt(entry)*up,end=slopeAt(exit)*down
 return (x,air=false)=>{
  if(x<entry||x>exit)return base(x)
  if(x<launch)return curve((x-entry)/up,a,start,rise,(grade+slope)*up)
  if(x>touchdown)return curve((x-touchdown)/down,fall,(grade-slope)*down,b,end)
  if(air)return y+parabola(x)
  const q=shape(x)
  return y+bias+grade*(x-mid)-.61*q-.169*q*q
 }
}
export function jumpLine(original){
 const entry=91,exit=120,x0=101,x1=111
 const heading=-.146,axis=x=>1.07+heading*(x-mid)
 const tangent=x=>(original(x+.01)-original(x-.01))/.02
 const a=original(entry),b=original(exit),c=tangent(entry),d=tangent(exit)
 return x=>{
  if(x<=entry||x>=exit)return original(x)
  if(x<x0)return join(x,entry,x0,a,axis(x0),c,heading)
  if(x>x1)return join(x,x1,exit,axis(x1),b,heading,d)
  return axis(x)
 }
}
