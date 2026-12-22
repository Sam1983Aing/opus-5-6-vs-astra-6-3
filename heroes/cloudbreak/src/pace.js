import {speedAcross} from './flight.js'
import {line,track} from './trail.js'

// Downhill speed lives in trail coordinates. Only the authored camera
// path affects pacing. Dragging the view never accelerates the bike.
const {atan,sin,cos,PI,hypot,max,min,floor}=Math
export const lengthM=168
const rate=24,N=rate*lengthM,cycle=2*PI/lengthM
const ease=u=>(u=min(1,max(0,u)),u*u*(3-2*u))
export const heading=x=>.611+.383*sin(x*(3*cycle)-.5)+.033*sin(5*cycle*x)-.65*atan((line(x+1.5)-line(x-1.5))/3)
export function paceFactors(x){
 const slope=(track(x-3.45)-track(x+3.45))/6.9
 const yaw=atan((line(x+1.5)-line(x-1.5))/3)
 const azimuth=max(.105,min(1.32,heading(x)))+yaw
 return {slope,azimuth,flat:ease((.395-slope)/.151),chase:ease((.81-Math.abs(azimuth))/.59)}
}
const seconds=new Float64Array(N+1),metres=new Float64Array(N+1)
// Use a broad neighbourhood so a rock or a short step cannot cause a
// burst of acceleration. A small lead starts the push before the runout.
function target(x){
 const {flat,chase}=paceFactors(x)
 return 8.65+.51*sin(5*cycle*x)+.35*flat+.43*chase-2.9*Math.exp(-(((x-51)/5.4)**2))
}
const step=.25,radius=25
const speed=new Float64Array(N+1)
for(let i=0;i<=N;i++){
 const x=i/rate
 let v=0
 for(let j=1-radius;j<radius;j++)
  v+=target(x+.42+step*j)*(1+cos(j*PI/radius))
 const locked=ease((x-94)/7)*(1-ease((x-111)/7))
 speed[i]=v/(2*radius)*(1-locked)+locked*speedAcross
 if(i){
  const a=(i-1)/rate
  seconds[i]=seconds[i-1]+2/(rate*(speed[i]+speed[i-1]))
  metres[i]=metres[i-1]+hypot(1/rate,track(x)-track(a),line(x)-line(a))
 }
}
function split(x){return floor(x/lengthM)}
export function velocity(x){
 const t=min(N,(x-split(x)*lengthM)*rate),i=min(N-1,floor(t))
 return speed[i]+(speed[i+1]-speed[i])*(t-i)
}
function interpolate(data,x){
 const laps=split(x),t=min(N,(x-laps*lengthM)*rate),i=min(N-1,floor(t))
 return laps*data[N]+data[i]+(data[i+1]-data[i])*(t-i)
}
export const timeAt=x=>interpolate(seconds,x)
export const distanceAt=x=>interpolate(metres,x)
export const lapSeconds=seconds[N]
// Invert one monotone travel-time table. Seeking and 30/60/120 Hz
// playback give the same wheel phase at the same distance.
export function stationAt(t){
 const laps=floor(t/lapSeconds),u=t-laps*lapSeconds
 let lo=0,hi=N
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(seconds[mid]>u)hi=mid
  else lo=mid
 }
 return laps*lengthM+(lo+(u-seconds[lo])/(seconds[hi]-seconds[lo]))/rate
}
export const advance=(x,dt)=>dt>0?stationAt(timeAt(x)+dt):x
