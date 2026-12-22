import {freshNormals} from './normals.js'
import * as T from 'three'
// A short ribbed collar, then the shadowed skin inside the helmet.
function fabric(){
 const w=512,h=216,diffuse=new Uint8Array(4*w*h),bump=diffuse.slice()
 let state=672
 const rnd=()=>(state=Math.imul(state,1664525)+1013904223>>>0)/4294967296
 const smooth=T.MathUtils.smoothstep
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=2*Math.PI*i/w,v=j/h,k=4*(j*w+i)
  const rear=smooth(-cos(a),.18,.85)
  const hairline=v+.014*sin(7*a)+.051*(rnd()-.5)+.022*cos(2*a)+.011*sin(a*44+v*16)
  const hair=rear*smooth(hairline,.321,.514)
  const crease=v-.322-.042*sin(a)**2+.009*cos(5*a)
  const dim=rear*(.042*g(72*crease)-.018*g(48*crease-1.2))
  // A broad falloff under the foam edge. The finer short hairs
  // follow the nape, tapering toward each ear.
  const side=sin(a),line=v+.061*cos(a)-.021*side
  const shadow=1.022-.322*v-.32*smooth(line,.295,.606)-.155*g((v-.186)*31)-.088*cos(a)-dim
  const fuzz=rear*g((hairline-.401)*10)*(.48+.43*sin(197*a+28*v))*rnd()
  const t=(rnd()-.5)*8+2*Math.sin(14*a+v*27)+1.7*Math.sin(29*a+v*8)
  const bind=v<.185
  const knit=bind?4*Math.cos(i*Math.PI*.5)+4*Math.sin(j*.9):0
  let rgb
  if(bind){
   const b=(j>31&&j<35&&i%9<6?48:0)+knit+t
   rgb=[51+b,54+b,56+b]
  }else{
   const edge=hair*(.64+.30*rnd())+.19*fuzz,skin=shadow*(1-edge)
   const tone=1.7*sin(6*a+37*v)+2.1*cos(11*a-25*v)+2.5*sin(3*a-19*v)
   const mark=rnd()<.003?rnd()*34:0,source=t+tone-mark
   const warmth=4*side*side*g((v-.25)*6)+2.1*sin(a*4+v*7)
   // Petrichor: a knitted neck warmer instead of bare skin, it is an alpine morning after rain
   const rib=5*Math.cos(i*Math.PI*.5)+3*Math.sin(j*.9),roll=9*g((v-.30)*22)-8*g((v-.36)*26)+7*g((v-.47)*20),lit=.62+.38*shadow
   rgb=[(50+rib+roll+t*.5)*lit,(54+rib+roll+t*.5)*lit,(57+rib+roll+t*.5)*lit]
  }
  const nx=bind?33*Math.sin(Math.PI*i*.5):0,ny=bind?24*Math.cos(j*.85):0
  diffuse[k]=rgb[0];diffuse[k+1]=rgb[1];diffuse[k+2]=rgb[2];diffuse[k+3]=255
  bump[k]=128+nx+(rnd()-.5)*35;bump[k+1]=128+ny+(rnd()-.5)*34;bump[k+2]=252;bump[k+3]=255
 }
 const tex=data=>{
  const m=new T.DataTexture(data,w,h)
  m.generateMipmaps=true;m.anisotropy=4;m.wrapS=T.RepeatWrapping
  m.magFilter=T.LinearFilter;m.minFilter=T.LinearMipmapLinearFilter;m.needsUpdate=true
  return m
 }
 const map=tex(diffuse);map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,normalMap:tex(bump),vertexColors:true,roughness:.78,side:T.DoubleSide})
}
// Sew the whole lower edge to the moving jersey. The centreline arches
// from the base of the neck to a point inside the helmet liner. Rotate
// each section in place so a look into the turn never thins the fabric.
const {PI,sin,cos,exp,abs,max}=Math
const g=x=>exp(-x*x),vec=()=>new T.Vector3()
export function collar({rider,head,body}){
 const m=fabric(),ring=88,h=32,count=(h+1)*(ring+1),edge=96*(ring+1)
 m.normalScale.set(.41,.41)
 const t=new T.BufferGeometry(),p=new Float32Array(3*count),ink=[],uv=[],idx=[]
 const section=new Float32Array(count*2),contract=new Float32Array(count*2)
 const fold=(d,k)=>g(d*k)-.62*g(d*k-1.35)
 for(let j=0;j<=h;j++){
  const v=j/h,hem=g((v-.069)*28),neck=sin(PI*v)
  for(let k=0;k<=ring;k++){
   const f=k/ring,a=2*PI*f,b=cos(a),c=sin(a),i=j*(ring+1)+k
   // The pair of tendons pass diagonally from the collarbone to the
   // mastoid. The nape flares where it sits over the shoulder.
   const side=abs(c),back=max(-b,0),front=max(b,0)
   const path=b-.58+1.42*v-.023*c
   const cord=side*(.0097*g(path*5.1)-.0019*g((path-.235)*7.5))
   const nape=back*(.011+.0068*g((side-.38-.19*v)*5.9)-.0034*g(c*6.2)+.004*g((v-.19)*6))
   const throat=.0033*front*g(c*4.3)*g((v-.43)*5)
   const edge=g((v-.156)*36)
   const base=g(v*4.1)
   const napeLine=.00083*fold(v-.322-.042*c*c+.009*cos(5*a),25)*back
   const r=napeLine+.0026*fold(v-.074-.013*c,28)*back+.0013*fold(v-.287-.065*c,19)*front
   // Carry the paired trapezius into the back of the collar. Hold
   // width at the base and narrow the profile below the jaw.
   const flare=(.004+.009*back+.002*side)*g((v-.20)*5)
   const underJaw=.0025*front*g((v-.39)*6.6)
   const radius=.0840+.017*base+.003*neck+.003*hem+.0031*edge+r+neck*(cord+nape+throat+flare-underJaw)
   section[2*i]=(radius+.0021*neck)*b
   section[2*i+1]=(radius-.003*neck+.005*side*g((v-.13)*5.1))*c
   // Long muscle on the turning side and a short skin fold just
   // below the rim. Neither reaches the sewn part or moves the UVs.
   const free=T.MathUtils.smoothstep(v,.18,.31)*T.MathUtils.smoothstep(.8-v,.04,.27)
   const strain=free*(.0044*g(path*5.9)-.0013*g((path+.24)*6.1))
   contract[2*i]=back*free*(.0024*fold(v-.31+.042*side,21)*back+.002*g((side-.44)*4))
   contract[2*i+1]=strain*side*side
   const shade=.96+.07*g((v-.15)*24)-.11*front+25*r
   ink.push(shade,shade,shade)
   uv.push(f,v)
   if(j&&k)idx.push(i-ring-2,i-1,i-ring-1,i-ring-1,i-1,i)
  }
 }
 t.setIndex(idx);t.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
 t.setAttribute('uv',new T.Float32BufferAttribute(uv,2));t.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 const layer=new T.Mesh(t,m)
 layer.castShadow=layer.receiveShadow=true;layer.frustumCulled=false
 rider.add(layer)
 const v=vec(),end=vec(),base=vec(),centre=vec(),a=vec(),b=vec()
 const q=new T.Quaternion(),lo=q.clone(),hi=q.clone(),tip=q.clone().setFromAxisAngle(new T.Vector3(0,0,1),-.48)
 const baseAtRim=vec()
 const lip=Array.from({length:ring+1},()=>({edge:vec(),pad:vec(),arc:vec(),muscle:0,shade:0}))
 const seat=new Float64Array(h+1),roll=seat.slice(),round=seat.slice()
 // A narrow welt above the seam and a soft flare at the neck base.
 // Leave the rest of the span for skin and the insertion into the liner.
 for(let j=1;j<=h;j++){
  const u=j/h
  round[j]=g((u-.34)*9.5)*T.MathUtils.smoothstep(u,.18,.33)
  seat[j]=u*(.51+.49*u)
  roll[j]=.030*g((u-.056)*26)-.093*g((u-.36)*7.7)+.035*sin(PI*u)
 }
 const circle=Array.from({length:ring+1},(_,k)=>{
  const a=2*PI*k/ring
  return [cos(a),sin(a)]
 })
 // The foam is the ellipsoid inside fitHelmet, in unscaled helmet
 // coordinates. Shade the skin by its distance to that surface so the
 // join rolls into the liner as the head tilts, including at the nape.
 const lining=new T.Matrix4(),contact=vec(),tint=t.attributes.color
 tint.setUsage(T.DynamicDrawUsage)
 let shaded=false
 const jersey=body.children[0].geometry.attributes.position
 const swing=q.clone(),inverse=q.clone(),part=q.clone(),pivot=vec()
 const follow=Float64Array.from({length:h+1},(_,j)=>T.MathUtils.smoothstep(j,6,24))
 return function dress(twist,tuck,phase,settle){
  head.updateMatrix()
  if(!tuck&&shaded){tint.array.set(ink);tint.needsUpdate=true}
  shaded=!!tuck
  neckBase(base,body,twist,tuck)
  end.set(-.042,-.047,0).applyMatrix4(head.matrix)
  lo.multiplyQuaternions(body.quaternion,twist);hi.multiplyQuaternions(head.quaternion,tip)
  const length=base.distanceTo(end)
  a.set(0,length,0).applyQuaternion(lo);b.set(0,length,0).applyQuaternion(hi)
  const turn=Math.tanh(4.5*(head.rotation.y-2*twist.y))
  const compress=Math.tanh((length-.157)*17)
  // Transfer the seam to the moving jersey first. Ease the rib into
  // its final width as the shoulders settle into riding position.
  const attach=T.MathUtils.smoothstep(tuck,0,.19)
  const fold=T.MathUtils.smoothstep(tuck,.43,1)
  if(tuck)for(let k=0;k<=ring;k++){
   const point=lip[k],C=phase[0],S=phase[1],s=circle[k][0],t=circle[k][1]
   const ca=C*s-S*t,sa=S*s+C*t
   point.edge.fromBufferAttribute(jersey,edge+k).applyMatrix4(body.matrix)
   point.arc.set(.080*ca,-.034*ca,(.098+.002*max(0,-ca))*sa).applyQuaternion(head.quaternion)
   // A soft diagonal from the sternum towards the ear. The inside
   // shortens as the head turns, with a shallow hollow at the nape.
   point.shade=.46+.51*T.MathUtils.smoothstep(-ca,.28,.77)
   point.muscle=.051*g((ca-.38+.16*sa*turn)*5)-.038*g((ca+.8)*4)
   point.pad.copy(point.arc).add(end)
  }
  if(tuck){
   // Rotate about the point already seated inside the helmet. Keep
   // the rib sewn to the jersey and distribute the turn up the neck.
   inverse.copy(head.quaternion).invert()
   head.quaternion.multiply(part.setFromEuler(settle))
   swing.multiplyQuaternions(head.quaternion,inverse)
   pivot.subVectors(head.position,end).applyQuaternion(swing)
   head.position.copy(end).add(pivot)
   head.updateMatrix()
   lining.copy(head.matrix).invert()
  }
  for(let j=0;j<=h;j++){
   if(tuck&&j>6)part.identity().slerp(swing,follow[j])
   const u=j/h,w=1-u
   centre.lerpVectors(base,end,u*u*(1+2*w)).addScaledVector(a,u*w*w).addScaledVector(b,-u*u*w)
   q.slerpQuaternions(lo,hi,u*u*(3-2*u))
   for(let k=0;k<=ring;k++){
    const i=j*(ring+1)+k
    if(j===0)v.fromBufferAttribute(jersey,edge+k).applyMatrix4(body.matrix)
    else {
     if(attach!==1){
      const x=section[2*i]+compress*contract[2*i],z=section[2*i+1]+turn*contract[2*i+1]
      const rear=max(0,-x)*tuck,front=max(0,x)*tuck
      v.set(x,(.224*front-.515*rear)*w*w,z*(1+.028*tuck*w*w)).applyQuaternion(q).add(centre)
     }
     if(tuck){
      const point=lip[k]
      baseAtRim.lerpVectors(point.edge,point.pad,u*(1-fold)+seat[j]*fold).addScaledVector(point.arc,roll[j]+round[j]*point.muscle)
      if(attach===1)v.copy(baseAtRim)
      else v.lerp(baseAtRim,attach)
     }
    }
    // Rotate a whole cross section rigidly to preserve its width.
    if(tuck&&j>6)v.sub(end).applyQuaternion(part).add(end)
    if(tuck&&j>=6&&j<=23){
     contact.copy(v).applyMatrix4(lining)
     const x=(contact.x+.007)/.127,y=(contact.y+.039)/.117,z=contact.z/.11
     const light=T.MathUtils.smoothstep(x*x+y*y+z*z,.989,1.244)
     const shade=ink[3*i]*(1-tuck*lip[k].shade*(1-.96*light))
     tint.setXYZ(i,shade,shade,shade)
    }
    v.toArray(p,3*i)
   }
  }
  if(tuck)tint.needsUpdate=true
  t.attributes.position.needsUpdate=true;freshNormals(t)
  const n=t.attributes.normal
  for(let j=0;j<=h;j++){
   const l=j*(ring+1),r=l+ring
   v.fromBufferAttribute(n,l).add(a.fromBufferAttribute(n,r)).normalize()
   n.setXYZ(l,v.x,v.y,v.z);n.setXYZ(r,v.x,v.y,v.z)
  }
 }
}

// Anchor of the original collar as it transitions to the fitted rim.
function neckBase(p,body,twist,tuck){
 p.set(.016-.025*tuck,0,0).applyQuaternion(twist)
 p.y=.59-.022*tuck
 return p.applyMatrix4(body.matrix)
}
