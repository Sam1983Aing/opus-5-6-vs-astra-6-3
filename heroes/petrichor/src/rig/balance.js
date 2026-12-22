import {chassis} from './trail'
import {velocity} from './pace'
// Separate a line the body can follow from short hits under the tyres.
// Sampling on both sides of the current station avoids lag on a drop.
// Use absolute trail elevations here, before the camera recentres the map.
const w=[.24609375,.205078125,.1171875,.0439453125,.009765625,.0009765625]
export function balance(){
 const sample={},now={},out={}
 return (x,id)=>{
  chassis(x,id,now)
  const step=velocity(x)*.025
  let dy=0,angle=0,hit=0
  for(let i=1;i<w.length;i++)for(let sign=-1;sign<=1;sign+=2){
   chassis(x+sign*i*step,id,sample)
   dy+=w[i]*(sample.h+sample.depth-now.h-now.depth)
   angle+=w[i]*(sample.grade-now.grade)
   hit+=w[i]*(sample.hit-now.hit)
  }
  const e=.038*Math.tanh(dy/.038)
  const r=.038*Math.tanh(angle/.038)
  out.dX=e*Math.sin(now.grade)
  out.dY=e*Math.cos(now.grade)*Math.cos(now.lean)
  out.dZ=-e*Math.cos(now.grade)*Math.sin(now.lean)
  out.turn=r
  out.hit=hit
  return out
 }
}
