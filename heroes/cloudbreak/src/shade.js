import {BufferAttribute} from 'three'
import fields from './shade-data.js'

// Keep generated data separate from authored geometry. Rebuilding a
// component invalidates only that component's precomputed visibility.
export function signature(g){
 const a=g.attributes.position.array
 let h=a.length
 for(let i=0;i<a.length;i+=23)h=Math.imul(h^Math.round(a[i]*100000),16777619)
 return a.length+'-'+(h>>>0).toString(36)
}
function ambient(m){
 if(m.userData.ambient)return
 const key=m.customProgramCacheKey()
 const apply=m.onBeforeCompile
 m.onBeforeCompile=function(program,renderer){
  apply.call(this,program,renderer)
  program.vertexShader='attribute float localShade;varying float vCavity;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCavity=localShade;')
  program.fragmentShader='varying float vCavity;\n'+program.fragmentShader.replace('#include <aomap_fragment>',`#include <aomap_fragment>
   float cavity=smoothstep(.015,.94,vCavity);
   reflectedLight.indirectDiffuse*=1.-.79*cavity;
   reflectedLight.indirectSpecular*=1.-.69*cavity;
   reflectedLight.directDiffuse*=1.-.51*cavity;
   reflectedLight.directSpecular*=1.-.41*cavity;`)
 }
 m.customProgramCacheKey=()=>key+'-local-shade'
 m.userData.ambient=true
}
export function shadeBike(bike){
 if(!Object.keys(fields).length)return
 bike.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return
  const g=o.geometry
  if(!g.hasAttribute('localShade')){
   const data=fields[signature(g)]
   const a=new Uint8Array(g.attributes.position.count)
   if(data){
    const s=atob(data)
    if(s.length===a.length)for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i)
   }
   g.setAttribute('localShade',new BufferAttribute(a,1,true))
  }
  ambient(o.material)
 })
}
