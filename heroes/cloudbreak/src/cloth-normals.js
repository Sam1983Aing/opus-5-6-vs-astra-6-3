import {BufferAttribute,DynamicDrawUsage} from 'three'

// Area-weighted indexed vertex normals, exactly the same face order as
// BufferGeometry.computeVertexNormals. This fast path is for the dense,
// contiguous, repeatedly deformed cloth buffers only.
export function clothNormals(g){
 const position=g.attributes.position.array
 if(!g.attributes.normal)g.setAttribute('normal',new BufferAttribute(new Float32Array(position.length),3))
 const attr=g.attributes.normal.setUsage(DynamicDrawUsage)
 const faces=g.index.array,normal=attr.array
 normal.fill(0)
 for(let k=0;k<faces.length;k+=3){
  const i=3*faces[k],j=3*faces[k+1],l=3*faces[k+2]
  const bx=position[j],by=position[j+1],bz=position[j+2]
  const cx=position[l]-bx,cy=position[l+1]-by,cz=position[l+2]-bz
  const ax=position[i]-bx,ay=position[i+1]-by,az=position[i+2]-bz
  const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax
  normal[i]+=x;normal[i+1]+=y;normal[i+2]+=z
  normal[j]+=x;normal[j+1]+=y;normal[j+2]+=z
  normal[l]+=x;normal[l+1]+=y;normal[l+2]+=z
 }
 for(let i=0;i<normal.length;i+=3){
  const x=normal[i],y=normal[i+1],z=normal[i+2]
  const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
  normal[i]=x*inv;normal[i+1]=y*inv;normal[i+2]=z*inv
 }
 attr.needsUpdate=true
}
