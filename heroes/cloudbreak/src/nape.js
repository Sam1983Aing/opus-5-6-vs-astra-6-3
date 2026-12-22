import * as T from 'three'
const {sqrt,cos,sin,PI,max,min,abs}=Math
const vec=()=>new T.Vector3()
// Let the neckline follow the underside of the full-face shell. In the
// helmet frame, U runs from nape to chin and V from neck into the liner.
// Cache a support envelope once. Each sample is the highest safe V from
// a set of planes tangent to the actual shell, strap and cheek pads.
const c=Math.SQRT1_2,step=.004,w=121,h=43
function envelope(head){
 const data=new Float32Array(w*h).fill(-.3)
 const v=vec()
 const hull=[]
 for(const part of head.children){
  if(!part.isMesh)continue
  part.updateMatrix()
  const p=part.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(part.matrix).multiplyScalar(head.scale.x)
   hull.push((v.x-v.y)*c,(v.x+v.y)*c,abs(v.z))
  }
 }
 // Tilt the clearance planes both lengthwise and across the cheeks.
 for(const a of [-2.8,-1.6,-1,-.7,-.48,-.3,-.15,0,.18,.32,.48,.64,.8,1,1.25,1.6,2.2,3.4]){
  for(const b of [0,.23,.48,.8,1.25,2,3.5]){
   let z=Infinity
   for(let i=0;i<hull.length;i+=3)z=min(z,hull[i+1]-a*hull[i]-b*hull[i+2])
   z-=.004*sqrt(1+a*a+b*b)
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i
    data[k]=max(data[k],z+step*((i-50)*a+j*b))
   }
  }
 }
 return data
}
// Centre the helmet from the shoulders. Retain the line of sight and
// the slower part of the original lead, roll and weight transfer.
export function fitNape(head,body){
 const anchor=vec(),local=new T.Matrix4(),toHead=local.clone()
 const n=vec(),edge=vec(),p=vec(),offset=vec(),direction=vec()
 const front=vec(),side=vec(),inv=new T.Quaternion()
 // Relax tension across the shoulder blades. At an armhole, smooth
 // along the seam alone. Keep the ring at the neck fixed.
 const links=[],cache=new Float32Array(97*89*3)
 for(let j=72;j<96;j++)for(let k=0;k<88;k++){
  const x=k-(k<44?22:66),y=j-78,m=max(abs(x),abs(y))
  if(m<12)continue
  const i=(j*89+k)*3,l=k?i-3:i+87*3,r=k===87?i-87*3:i+3
  const up=i+267,down=i-267
  const f=.81*T.MathUtils.smoothstep(j,72,87)
  if(m===12){
   const a=abs(x)===12?up:l,b=abs(y)===12?r:down
   const corner=abs(x)===12&&abs(y)===12
   const u=corner?(x<0?r:l):a,v=corner?down:b
   links.push(i,u,v,u,v,f)
  }else links.push(i,l,r,up,down,f)
 }
 const stencil=new Float32Array(links)
 function relax(buf,tuck){
  for(let pass=0;pass<7;pass++){
   for(let j=0;j<stencil.length;j+=6){
    const i=stencil[j],l=stencil[j+1],r=stencil[j+2],u=stencil[j+3],d=stencil[j+4],f=tuck*stencil[j+5]
    for(let k=0;k<3;k++){
     const mean=.28*(buf[l+k]+buf[r+k])+.22*(buf[u+k]+buf[d+k])
     cache[i+k]=buf[i+k]+(mean-buf[i+k])*f
    }
   }
   for(let j=0;j<stencil.length;j+=6){
    const i=stencil[j]
    buf[i]=cache[i];buf[i+1]=cache[i+1];buf[i+2]=cache[i+2]
   }
  }
  for(let i=72*267;i<96*267;i+=267){
   buf[i+264]=buf[i];buf[i+265]=buf[i+1];buf[i+266]=buf[i+2]
  }
 }
 const phase=new Float64Array(2),target=[],delta=new Float32Array(89*3),bounds=envelope(head)
 for(let k=0;k<=88;k++){
  const angle=k*2*PI/88,C=cos(angle),S=sin(angle)
  target.push([C,S])
 }
 // Preserve the shoulder-driven neckline while the skull balances
 // above it. The extra motion pivots inside the base of the helmet.
 const socket=new T.Quaternion(),pivot=vec(),counter=new T.Euler(0,0,0,'YZX'),swing=socket.clone()
 function fit(tuck,climb,flex,lead,rebound){
  socket.copy(head.quaternion)
  local.copy(body.matrix).invert()
  offset.copy(head.position).applyMatrix4(local)
  anchor.set(-.077+.008*Math.tanh((offset.x+.065)*10),
    .675+.007*Math.tanh((offset.y-.775)*22),.024*Math.tanh(offset.z*18))
  // Roll the head around the base of the skull. Looking up the trail
  // should not drag the back of the shirt or raise a ridge at the seam.
  p.set(-.060,-.103,0).applyQuaternion(head.quaternion).add(body.position).applyMatrix4(local).add(anchor)
  anchor.x+=.82*(-.020-p.x)-.002*climb
  anchor.y+=.59*(.570-p.y)+.020*climb
  anchor.z+=.78*(offset.z*.18-p.z)
  // The seam follows the base of the neck. Let the skull sit above it
  // along the sight frame so the jaw stays clear through a steep turn.
  anchor.applyMatrix4(body.matrix)
  p.set(.012-.003*climb,.031-.002*climb,0).applyQuaternion(head.quaternion)
  pivot.set(-.054,-.071,0).applyQuaternion(socket)
  p.add(anchor).add(pivot)
  counter.set(-.036*lead*tuck,.064*lead*tuck,(.049*flex-.026*rebound)*tuck)
  head.quaternion.multiply(swing.setFromEuler(counter))
  pivot.set(-.054+.005*flex,-.071+.0045*rebound,-.006*lead).applyQuaternion(head.quaternion)
  head.position.lerp(p.sub(pivot),tuck)
 }
 function seat(buf,weights,tuck,turn){
  // Use the moving shirt seam as the boundary. Transfer only a fraction
  // of its movement down the upper back and around each armhole.
  const q=socket
  inv.copy(q).invert()
  // The neckline slides around the rim as the rider looks into a turn.
  // Align the two ellipses with the smallest in-plane rotation.
  front.set(cos(turn),0,-sin(turn)).applyQuaternion(body.quaternion).applyQuaternion(inv)
  side.set(sin(turn),0,cos(turn)).applyQuaternion(body.quaternion).applyQuaternion(inv)
  const a=.914*front.x-.406*front.y+side.z,b=front.z-.914*side.x+.406*side.y
  const r=1/Math.hypot(a,b),C=a*r,S=b*r
  for(let k=0;k<=88;k++){
   const s=target[k][0],t=target[k][1],u=C*s-S*t,v=S*s+C*t
   p.set(-.047+.055*u-.007*max(u,0)**2,
     -.108-.026*u+.014*max(-u,0)**2+.006*max(u,0)**2,
     (.060-.004*max(u,0))*v)
   p.applyQuaternion(q).add(anchor).applyMatrix4(local)
   edge.fromArray(buf,(96*89+k)*3)
   p.sub(edge).multiplyScalar(tuck).toArray(delta,3*k)
  }
  inv.copy(head.quaternion).invert()
  toHead.makeRotationFromQuaternion(inv)
  direction.set(c,c,0).applyQuaternion(head.quaternion)
  n.copy(direction).add(body.position).applyMatrix4(local)
  offset.subVectors(body.position,head.position)
  toHead.multiply(body.matrix)
  offset.applyQuaternion(inv)
  const e=toHead.elements
  for(let j=59;j<=96;j++)for(let k=0;k<=88;k++){
   const r=j*89+k,i=3*r,l=3*k,f=weights[r]
   const x=buf[i]+f*delta[l],y=buf[i+1]+f*delta[l+1],z=buf[i+2]+f*delta[l+2]
   const X=x*e[0]+y*e[4]+z*e[8]+offset.x,Y=x*e[1]+y*e[5]+z*e[9]+offset.y
   const u=(X-Y)*c/step+50,v=abs(x*e[2]+y*e[6]+z*e[10]+offset.z)/step
   let move=0
   if(u>=0&&u<w-1&&v<h-1){
    const a=u|0,b=v|0,m=b*w+a,t=u-a,s=v-b
    const limit=(bounds[m]*(1-t)+bounds[m+1]*t)*(1-s)+(bounds[m+w]*(1-t)+bounds[m+w+1]*t)*s
    const d=(X+Y)*c-limit
    const radius=.023
    if(d>-radius)move=tuck*(d>radius?d:(d+radius)**2/(4*radius))
   }
   buf[i]=x-n.x*move;buf[i+1]=y-n.y*move;buf[i+2]=z-n.z*move
  }
  relax(buf,tuck)
  phase[0]=C;phase[1]=S
  return phase
 }
 return {fit,seat}
}
