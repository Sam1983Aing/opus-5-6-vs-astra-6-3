// Travel time and distance live in tables, so the same station always gives the
// same pose, wheel angle and spray. Slow motion scales the clock, never the path.
import {track,line,L,k,toLip,smooth,AIR,carve} from './path.js'
const {sin,cos,PI,hypot,floor,min,max}=Math
const rate=24,N=L*rate
function target(x){
 const slope=(track(x-3)-track(x+3))/6
 const bend=Math.abs(line(x+2)+line(x-2)-2*line(x))/4
 const u=toLip(x)
 const free=7.9+3.1*(slope-.335)-5.5*min(.12,bend)+.3*sin(5*k*x+1)-1.7*carve(x+1)
 const near=smooth(-16,-5,u)*(1-smooth(AIR+3,AIR+14,u))
 return free+(9-free)*near
}
const speed=new Float64Array(N+1),seconds=new Float64Array(N+1),metres=new Float64Array(N+1)
for(let i=0;i<=N;i++){
 const x=i/rate;let v=0
 for(let j=-16;j<=16;j++)v+=target(x+.3*j)*(1+cos(j*PI/17))
 speed[i]=v/34
 if(i){
  const a=(i-1)/rate
  seconds[i]=seconds[i-1]+2/(rate*(speed[i]+speed[i-1]))
  metres[i]=metres[i-1]+hypot(1/rate,track(x)-track(a),line(x)-line(a))
 }
}
const at=(t,x)=>{const n=floor(x/L),u=min(N,(x-n*L)*rate),i=min(N-1,floor(u));return n*t[N]+t[i]+(t[i+1]-t[i])*(u-i)}
export const velocity=x=>{const u=min(N,(x-floor(x/L)*L)*rate),i=min(N-1,floor(u));return speed[i]+(speed[i+1]-speed[i])*(u-i)}
export const timeAt=x=>at(seconds,x),distanceAt=x=>at(metres,x),lapSeconds=seconds[N],lapMetres=metres[N]
export function stationAt(t){
 const n=floor(t/lapSeconds),u=t-n*lapSeconds
 let lo=0,hi=N
 while(hi-lo>1){const m=(lo+hi)>>1;if(seconds[m]>u)hi=m;else lo=m}
 return n*L+(lo+(u-seconds[lo])/(seconds[hi]-seconds[lo]))/rate
}
export const advance=(x,dt)=>dt>0?stationAt(timeAt(x)+dt):x
