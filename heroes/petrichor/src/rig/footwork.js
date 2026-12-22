// Neutral pedal coordinates in the bike frame. The trail
// crank rocks through a small arc while coasting. Each platform can turn
// about its spindle independently of the crank, with its shoe rigidly on it.
import * as T from 'three'
export const BX=-.192,BY=.347,dx=.155,dy=-.027
export function spindle(out,side,angle){
 const c=Math.cos(angle),s=Math.sin(angle)
 return out.set(BX+side*(dx*c-dy*s),BY+side*(dx*s+dy*c),side*.159)
}
const links=new WeakMap(),stage=new WeakMap()
let moving=0
export function markLink(id){moving=id}
export function tagLink(part){if(moving)links.set(part,moving)}
export function remember(group,part,start,count){
 const id=links.get(part)
 if(!id)return
 let items=stage.get(group)
 if(!items){items=[];stage.set(group,items)}
 const prior=items.at(-1)
 if(prior?.id===id&&prior.start+prior.count===start)prior.count+=count
 else items.push({id,start,count})
}
// Separate rigid parts AFTER the static occlusion bake has been assigned.
// All vertex attributes, including the baked field, stay paired.
export function coasting(bike){
 const crank=new T.Group(),holders=[new T.Group(),new T.Group()]
 crank.position.set(BX,BY,0)
 crank.name='Cranks'
 bike.add(crank)
 holders.forEach((obj,i)=>{
  const s=i*2-1
  obj.position.set(s*dx,s*dy,0)
  obj.name=s>0?'Lead pedal':'Rear pedal'
  crank.add(obj)
 })
 for(const o of bike.children.slice()){
  if(!o.isMesh||!stage.has(o.geometry))continue
  const g=o.geometry,groups=stage.get(g)
  if(groups.reduce((n,r)=>n+r.count,0)!==g.attributes.position.count)throw Error('A rigid pedal part shares a batch with the frame')
  // Combine platform faces and trim even when the two were authored
  // in separate batches. No extra draw calls for the moving inserts.
  for(const id of new Set(groups.map(a=>a.id))){
   const pieces=groups.filter(a=>a.id===id)
   const size=pieces.reduce((n,p)=>n+p.count,0)
   const part=new T.BufferGeometry()
   for(const [key,attr] of Object.entries(g.attributes)){
    const n=attr.itemSize
    const array=new attr.array.constructor(size*n)
    let cursor=0
    for(const {start,count} of pieces){
     array.set(attr.array.subarray(start*n,(start+count)*n),cursor)
     cursor+=count*n
    }
    part.setAttribute(key,new T.BufferAttribute(array,n,attr.normalized))
   }
   const dest=id===2?crank:holders[id>0?1:0]
   const item=new T.Mesh(part,o.material)
   item.position.set(-BX-(id===2?0:id*dx),-BY-(id===2?0:id*dy),0)
   item.castShadow=o.castShadow;item.receiveShadow=o.receiveShadow
   dest.add(item)
  }
  bike.remove(o);g.dispose()
 }
 return (angle=0,rear=0,lead=0)=>{
  crank.rotation.z=angle
  holders[0].rotation.z=rear-angle;holders[1].rotation.z=lead-angle
 }
}
