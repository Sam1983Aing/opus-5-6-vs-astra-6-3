import * as T from 'three'
// Keep a single draw per material. The hardware gets a contiguous interval
// of whole triangles. Build the intervals once in local coordinates. Bounds
// include all three corners of each triangle, including overhanging leaves.
function slices(mesh,bed,origin){
 const g=mesh.geometry,p=g.attributes.position,src=g.index.array
 const n=bed?32:12,count=new Uint32Array(n),buckets=new Uint8Array(src.length/3)
 for(let i=0,j=0;i<src.length;i+=3,j++){
  // Bed columns are ordered by measured distance from the rut.
  const k=bed?((j>>1)%64)>>1:Math.max(0,Math.min(n-1,Math.floor(p.getX(src[i])-origin)))
  buckets[j]=k;count[k]+=3
 }
 const spans=[],dst=new src.constructor(src.length),at=new Uint32Array(n)
 let total=0
 for(let k=0;k<n;k++){
  at[k]=total
  spans.push({box:new T.Box3(),start:total,end:total+count[k]})
  total+=count[k]
 }
 const pt=new T.Vector3()
 for(let j=0,i=0;j<buckets.length;j++){
  const k=buckets[j],b=spans[k].box
  for(let l=0;l<3;l++){
   const u=src[i++]
   dst[at[k]++]=u;b.expandByPoint(pt.fromBufferAttribute(p,u))
  }
 }
 g.index.array=dst
 for(const s of spans)s.box.expandByScalar(.006)
 return spans.filter(s=>s.start<s.end)
}
export function trimTrail(trail){
 const vp=new T.Matrix4(),clip=new T.Matrix4(),frustum=new T.Frustum()
 const blocks=trail.children.map((part,block)=>{
  const children=part.children
  const packs=children.slice(0,-1).map((mesh,i)=>{
   if(i===0||i===children.length-3)return {mesh,spans:slices(mesh,!i,12*block)}
   if(mesh.isInstancedMesh)mesh.computeBoundingBox()
   else mesh.geometry.computeBoundingBox()
   const box=(mesh.boundingBox||mesh.geometry.boundingBox).clone().expandByScalar(.006)
   return {mesh,box}
  })
  return {part,packs}
 })
 return eye=>{
  eye.updateMatrixWorld()
  vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  for(const {part,packs} of blocks){
   if(!part.visible)continue
   frustum.setFromProjectionMatrix(clip.multiplyMatrices(vp,part.matrix))
   for(const {mesh,spans,box} of packs){
    if(!mesh.visible)continue
    if(!spans){mesh.visible=frustum.intersectsBox(box);continue}
    let first=0,last=spans.length-1
    while(first<=last&&!frustum.intersectsBox(spans[first].box))first++
    while(last>=first&&!frustum.intersectsBox(spans[last].box))last--
    if(first>last)mesh.geometry.setDrawRange(0,0)
    else mesh.geometry.setDrawRange(spans[first].start,spans[last].end-spans[first].start)
   }
  }
 }
}
