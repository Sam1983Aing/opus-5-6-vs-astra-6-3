import {coasting} from './footwork'
import * as T from 'three'
import {tau,black,gun,gold,paint,decal,add,ring,label,flush} from './parts'

import {machining} from './machining'
import {chassis} from './chassis'
import {wheel} from './wheel'
import {linkage} from './linkage'
import {shadeBike} from './shade'
import {cockpit} from './cockpit'

export function makeBike({staticBatches=false}={}){
 const bike=new T.Group(),lowers=new T.Group()
 lowers.name='lowers';bike.add(lowers)
 // Each module owns its attachment point. Changing a build only toggles
 // preassembled meshes. Wheel rotations and the rider remain continuous.
 const choices=[]
 function option(parent,ids,build){
  const part=new T.Group()
  parent.add(part);choices.push({part,ids});build(part);flush(part)
  return part
 }
 function rolling(x,r,front){
  const hub=new T.Group(),parts=new T.Group()
  hub.name=front?'front':'rear'
  hub.position.set(x,r,0);parts.position.copy(hub.position).negate()
  hub.add(parts);(front?lowers:bike).add(hub)
  wheel(x,r,front);flush(parts)
  option(parts,[2],()=>{
   // Deeper carbon-section rims on the flagship. A fine reveal at
   // the outer lip reads as a continuous highlight during wheelspin.
   const rim=r-.087
   const outer=new T.Shape();outer.absarc(0,0,rim+.0035,0,tau,false)
   const voidRing=new T.Path();voidRing.absarc(0,0,rim-.010,0,tau,true)
   outer.holes.push(voidRing)
   const g=new T.ExtrudeGeometry(outer,{depth:.021,curveSegments:66,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:1})
   add(g.translate(x,r,-.0105),black)
   for(const s of [-1,1]){
    ring(x,r,.0116*s,rim-.0076,.00074,gold,128,4)
    ring(x,r,.0115*s,rim-.001,.00082,gun,128,4)
   }
  })
  return hub
 }
 const rear=rolling(-.63,.358,false),front=rolling(.63,.377,true)
 cockpit(lowers,option)
 const badgeGeometry=chassis(bike,option);flush(bike)
 const {pose,spring,state}=linkage(bike,rear,option)
 machining(bike)
 function ride(path,travel,compression=0){
   pose(compression,path)
   front.rotation.z=-path/.377
   lowers.position.set(-.491*travel,.871*travel,0)
 }
 const badges=['DRIFT  140','CARVE  160','SURGE  170'].map((name,id)=>{
  const map=label(640,96,c=>{
   c.fillStyle='#fff';c.font='800 78px Archivo, Arial';c.textAlign='center'
   c.translate(327,75);c.transform(1,0,-.16,1,0,0);c.fillText(name,0,0)
  })
  const overlay=decal.clone();overlay.map=map;overlay.color=decal.color
  const marker=new T.Mesh(badgeGeometry[id],overlay)
  bike.add(marker);return marker
 })
 function configure(i){
  for(const {part,ids} of choices)part.visible=ids.includes(i)
  spring.visible=i===2
  badges.forEach((b,id)=>b.visible=id===i)
 }
 configure(1)
 shadeBike(bike)
 return {coast:staticBatches?null:coasting(bike),configure,bike,ride,state,paint,decal,gold,spring,badges}
}
