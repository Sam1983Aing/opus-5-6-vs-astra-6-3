// The same sums as three's computeVertexNormals, straight on the number arrays. The clothes are reshaped every frame, and going through
// the library's vector objects took more than half of the page's time. Every value comes out identical, tools/normals-check.mjs proves it.
export function freshNormals(g){
 if(!g.attributes.normal)return g.computeVertexNormals() // the first time
 const n=g.attributes.normal,P=g.attributes.position.array,N=n.array,I=g.index.array;N.fill(0)
 for(let i=0,l=I.length;i<l;i+=3){
  const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,bx=P[b],by=P[b+1],bz=P[b+2]
  const ux=P[c]-bx,uy=P[c+1]-by,uz=P[c+2]-bz,vx=P[a]-bx,vy=P[a+1]-by,vz=P[a+2]-bz
  const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
  N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z}
 for(let i=0,l=N.length;i<l;i+=3){const x=N[i],y=N[i+1],z=N[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1);N[i]=x*k;N[i+1]=y*k;N[i+2]=z*k}
 n.needsUpdate=true
}
