import {lapSeconds,stationAt} from './pace.js'
import {line,track,air,chassis,height,loop} from './trail.js'
import {solve} from './kinematics.js'
import {puddle} from './water.js'

const {floor,min,abs,sin,cos,sqrt}=Math
// Precompute the paths of both tire patches in simulation time. Controls can
// stop time anywhere. Looking up an earlier contact never mutates the rig.
const count=4608,stride=9
const data=new Float32Array((count+1)*2*stride)
const rig={},rear={}
const fall=track(0)-track(168)
for(let i=0;i<=count;i++){
 const x=stationAt(i*lapSeconds/count)
 const {lean,grade,travel,compression,bank}=chassis(x,1,rig)
 const tx=1/sqrt(1+bank*bank),tz=tx*bank
 solve(compression,rear)
 for(let j=0;j<2;j++){
  const along=(j?.63-.491*travel:rear.ax)*cos(grade)
  const lift=j?.871*travel:compression
  const d=along-lift*cos(lean)*sin(grade),side=lift*sin(lean)
  const X=x+d*tx-side*tz,Z=line(x)+d*tz+side*tx
  const z=Z-line(X),a=air(x)
  const wet=a>.001?0:puddle(X,z)
  const h=height(X,z)
  const onBend=abs(loop(X)-51)<3.42
  const k=(2*i+j)*stride
  data[k]=X;data[k+1]=h;data[k+2]=Z
  data[k+3]=tx;data[k+4]=tz;data[k+5]=wet
  data[k+6]=a>.003?0:1
  data[k+7]=onBend?wet:0
  data[k+8]=lean
 }
}
export function contact(t,front,p){
 const laps=floor(t/lapSeconds),u=(t/lapSeconds-laps)*count
 const i=min(count-1,floor(u)),f=u-i,A=(2*i+Number(front))*stride,B=A+2*stride
 const get=j=>data[A+j]+f*(data[B+j]-data[A+j])
 p.x=get(0)+168*laps;p.y=get(1)-fall*laps;p.z=get(2)
 // Treat an interval touching the gap as airborne so a linear blend
 // cannot start a spray emitter a fraction of a frame before touchdown.
 p.tx=get(3);p.tz=get(4);p.load=min(data[A+6],data[B+6]);p.wet=get(5)*p.load
 p.bend=get(7)*p.load;p.lean=get(8)
 return p
}
