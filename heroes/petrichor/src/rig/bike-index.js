import {BufferAttribute} from 'three'
// Weld only identical corners after the AO and footwork slices are in
// place. Repeated corners then share vertex work in the shadow and colour
// passes. No spatial rounding, so hard edges and printed seams survive.
export {indexBaked as indexBike}
export function indexBaked(root,sliders){
 let slots=new Uint32Array(0)
 const report={before:0,after:0,saved:0,meshes:0}
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position:p,normal:n,uv,localShade:ao}=g.attributes
  if(g.index||!n||!p||!uv||sliders?.(g)||p.count<300)return
  if(Object.keys(g.attributes).some(k=>!['position','normal','uv','localShade'].includes(k)))return
  let length=1
  while(length<p.count*1.7)length*=2
  if(slots.length<length)slots=new Uint32Array(length)
  else slots.fill(0,0,length)
  const mask=length-1,count=p.count
  const a=p.array,b=n.array,c=uv.array,d=ao?.array
  const f=new Uint32Array(a.buffer,a.byteOffset,a.length)
  const k=new Uint32Array(b.buffer,b.byteOffset,b.length)
  const ix=new Uint32Array(count)
  let size=0
  for(let i=0;i<count;i++){
   const j=i*3,t=i*2
   let h=Math.imul(f[j],31)^Math.imul(f[j+1],131)^Math.imul(f[j+2],739)^Math.imul(k[j],997)
   h=Math.imul(h^(h>>>16),0x7feb352d)
   let slot=(h^(h>>>15))&mask
   while(slots[slot]){
    const q=slots[slot]-1,l=q*3,z=q*2
    if(a[j]===a[l]&&a[j+1]===a[l+1]&&a[j+2]===a[l+2]&&
     b[j]===b[l]&&b[j+1]===b[l+1]&&b[j+2]===b[l+2]&&
     c[t]===c[z]&&c[t+1]===c[z+1]&&(!d||d[i]===d[q]))break
    slot=(slot+1)&mask
   }
   if(!slots[slot]){
    slots[slot]=size+1
    const l=3*size,z=2*size
    for(let m=0;m<3;m++){a[l+m]=a[j+m];b[l+m]=b[j+m]}
    c[z]=c[t];c[z+1]=c[t+1]
    if(d)d[size]=d[i]
    size++
   }
   ix[i]=slots[slot]-1
  }
  report.before+=count;report.after+=size;report.meshes++
  for(const attr of Object.values(g.attributes)){
   report.saved+=(count-size)*attr.itemSize*attr.array.BYTES_PER_ELEMENT
   attr.array=attr.array.slice(0,size*attr.itemSize)
   attr.count=size
  }
  const Index=size<65535?Uint16Array:Uint32Array
  const indices=new Index(ix)
  report.saved-=indices.byteLength
  // An integer BufferAttribute retains the exact original triangle order.
  g.setIndex(new BufferAttribute(indices,1))
 })
 return report
}
