import {Vector3} from 'three'
// Millimetre-scale chain fitted in metres. On a seated arc the chord
// between two neighbouring pins, not the arc length, defines the pitch.
const tau=Math.PI*2
export const pitch=.0127
export const pitchRadius=n=>pitch/(2*Math.sin(Math.PI/n))
export function pathFor(wheels){
 const wheelsAndGaps=wheels.map(([x,y,z,n])=>({p:new Vector3(x,y,z),r:pitchRadius(n),n}))
 for(let i=0;i<wheels.length;i++){
  const a=wheelsAndGaps[i],b=wheelsAndGaps[(i+1)%wheels.length],d=b.p.clone().sub(a.p)
  const alpha=Math.atan2(d.y,d.x)+Math.acos((a.r-b.r)/Math.hypot(d.x,d.y))
  const dir=new Vector3(Math.cos(alpha),Math.sin(alpha),0)
  a.end=a.p.clone().addScaledVector(dir,a.r)
  b.start=b.p.clone().addScaledVector(dir,b.r)
  a.exit=b.entry=alpha
  a.run=a.end.distanceTo(b.start)
 }
 let length=0
 for(const a of wheelsAndGaps){
  a.sweep=((a.entry-a.exit)*Math.sign(a.n)+tau*2)%tau
  a.arc=a.sweep*Math.abs(a.n)*pitch/tau
  a.offset=length
  length+=a.arc+a.run
 }
 const count=2*Math.round(length/(pitch*2)),step=length/count
 for(const a of wheelsAndGaps){
  a.phase=a.entry+(a.n<0?Math.PI:0)+(a.offset/step-.5)*tau/a.n
 }
 function point(i){
  const u=i*step
  const j=wheelsAndGaps.findIndex(a=>u<a.offset+a.arc+a.run)
  const a=wheelsAndGaps[j],t=u-a.offset
  if(t>a.arc)return a.end.clone().lerp(wheelsAndGaps[(j+1)%wheels.length].start,(t-a.arc)/a.run)
  const f=a.entry-t*tau/(pitch*a.n)
  return new Vector3(Math.cos(f)*a.r,Math.sin(f)*a.r,0).add(a.p)
 }
 return {length,count,wheels:wheelsAndGaps,pins:Array.from({length:count},(_,i)=>point(i))}
}
export const rearPlane=.0414,frontPlane=.072
export const guide=[-.665,.25],tension=[-.603,.18019]
export function chainPath(x=-.63,y=.358,bx=-.192,by=.347,lower=tension){
 return pathFor([[x,y,rearPlane,36],[bx,by,frontPlane,36],[...lower,rearPlane,12],[...guide,rearPlane,-12]])
}
