import * as T from 'three'
import {waterView,pools} from './water.js'
import {loop,track,line} from './trail.js'
import {contact} from './contact.js'
import {timeAt} from './pace.js'

const {abs,min,max}=Math
const ease=T.MathUtils.smoothstep
// A second eye looks up through the local water plane. It draws the same
// bike and rider into a 320 pixel texture. Here a small square is sharper
// than a full-frame mirror because only the subject occupies this target.
export function reflection(gpu,world,bike,type=T.HalfFloatType){
 const view=new T.PerspectiveCamera(48,1,.055,24)
 const rt=new T.WebGLRenderTarget(320,320,{type,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const layer=6
 view.layers.set(layer)
 bike.updateMatrixWorld(true)
 bike.traverse(o=>{
  if(!o.isMesh)return
  // Small fasteners, knurled tire blocks and seams are subpixel in a
  // distorted water image. Keep the animated chassis, tires and cloth.
  const g=o.geometry
  if(!g.boundingSphere)g.computeBoundingSphere()
  const size=g.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()
  const dynamic=g.attributes.position.usage===T.DynamicDrawUsage
  if(dynamic&&g.attributes.position.count>950||size>.125&&g.attributes.position.count<45000)o.layers.enable(layer)
 })
 world.traverse(o=>{if(o.isLight)o.layers.enable(layer)})
 const aim=new T.Vector3(),normal=new T.Vector3(),plane=new T.Vector3(),tmp=new T.Color(),snap={}
 const {reflected,reflectionVP,mirrorControl,pitches,frontPatch,rearPatch}=waterView
 pools.forEach(([x],i)=>pitches.value.image.data[i]=i===7?0:(track(x-.46)-track(x+.46))/.92)
 pitches.value.needsUpdate=true
 reflected.value=rt.texture
 return function update(eye,x,inspect,quality){
  const y=track(x),z=line(x),u=loop(x)
  const t=timeAt(x)
  contact(t,true,snap);frontPatch.value.set(snap.x-x,snap.z-z,snap.wet,snap.load)
  contact(t,false,snap);rearPatch.value.set(snap.x-x,snap.z-z,snap.wet,snap.load)
  let index=0,best=Infinity,offset=0
  for(let i=0;i<pools.length;i++){
   const delta=loop(pools[i][0]-u+84)-84
   const score=abs(delta)-pools[i][2]
   if(score<best){index=i;best=score;offset=delta}
  }
  const [m,d,r]=pools[index],dist=abs(offset)
  const large=index===7
  const fade=(1-ease(dist,r+.34,r+.93))*(1-ease(inspect,.52,.96))
  mirrorControl.value.set(m,0,0,0)
  if(index===15||fade<=.001||(!large&&quality<.79))return
  const a=x+offset,k=large?0:(track(a+.46)-track(a-.46))/.92
  plane.set(offset,track(a)-y,line(a)+d-z)
  normal.set(-k,1,0).normalize()
  const h=view.position.copy(eye.position).sub(plane).dot(normal)
  if(h<.13)return
  view.position.copy(eye.position).addScaledVector(normal,-2*h)
  aim.set(0,.604,0).add(bike.position)
  const rad=view.position.distanceTo(aim)
  view.near=max(.035,rad-1.54);view.far=rad+1.56
  view.fov=360/Math.PI*Math.asin(min(.93,1.291/rad))
  view.lookAt(aim);view.updateProjectionMatrix();view.updateMatrixWorld()
  reflectionVP.value.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
  mirrorControl.value.set(m,fade*ease(h,.13,.4),-k,rad)
  const previousClear=gpu.getClearAlpha(),auto=gpu.shadowMap.autoUpdate
  gpu.getClearColor(tmp);gpu.setClearColor(0,0)
  gpu.shadowMap.autoUpdate=false
  gpu.setRenderTarget(rt)
  gpu.render(world,view)
  gpu.shadowMap.autoUpdate=auto;gpu.setClearColor(tmp,previousClear)
 }
}
