import * as T from 'three'
// Coordinates run down the tube centreline, in metres. Sampling the same
// sections for the frame and graphics keeps the print in contact during orbit.
export function sections(rows,power=.54){
 const span=rows.length-1
 const path=new T.CatmullRomCurve3(rows.map(([x,y,h,d,z=0])=>new T.Vector3(x,y,z)))
 function section(u){
  u=T.MathUtils.clamp(u,0,span)
  const j=Math.min(span-1,Math.floor(u)),v=u-j
  const pos=path.getPoint(u/span),dir=path.getTangent(u/span)
  const normal=new T.Vector3(-dir.y,dir.x,0).normalize()
  function extent(k){
   const l=rows[Math.max(0,j-1)][k],a=rows[j][k],b=rows[j+1][k],r=rows[Math.min(span,j+2)][k]
   const slope=(a,b)=>a*b<=0?0:2*a*b/(a+b)
   return (a+(b-a)*v*v*(3-2*v)+v*(1-v)*((1-v)*slope(a-l,b-a)-v*slope(b-a,r-b)))*.5
  }
  return {pos,normal,height:extent(2),depth:extent(3)}
 }
 const sq=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
 function tube(n=32,sectionsPerSpan=5){
  const p=[],idx=[],last=span*sectionsPerSpan
  for(let i=0;i<=last;i++){
   const {pos,normal,height,depth}=section(i/sectionsPerSpan)
   for(let j=0;j<n;j++){
    const angle=j*Math.PI*2/n
    const point=pos.clone().addScaledVector(normal,sq(Math.cos(angle))*height)
    p.push(point.x,point.y,point.z+sq(Math.sin(angle))*depth)
    const l=i*n+j,k=i*n+(j+1)%n
    if(i>0)idx.push(l-n,k-n,l,k-n,k,l)
   }
  }
  for(const i of [0,last]){
   const start=p.length/3
   for(let j=0;j<n;j++)p.push(...p.slice((n*i+j)*3,(n*i+j)*3+3))
   for(let j=1;j<n-1;j++){
    if(i===0)idx.push(start,start+j+1,start+j)
    else idx.push(start,start+j,start+j+1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx)
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.length/3*2),2))
  g.computeVertexNormals()
  return g
 }
 // X is monotone between the two ends on the portions used for labelling.
 function at(x){
  let a=0,b=span
  for(let i=0;i<20;i++){
   const t=(a+b)/2
   if(path.getPoint(t/span).x<x)a=t;else b=t
  }
  return section((a+b)/2)
 }
 function skin(x,offset,sign=1,raised=.00038){
  const {pos,normal,height,depth}=at(x)
  const v=Math.min(.997,Math.abs(offset/height))
  pos.addScaledVector(normal,offset)
  pos.z+=sign*(raised+depth*Math.pow(1-Math.pow(v,2/power),power*.5))
  return pos
 }
 function graphic(x0,x1,half,sign,slant=0,n=16,rows=6){
  const p=[],uv=[],idx=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=rows;j++){
   const u=i/n,v=j/rows,h=(v*2-1)*half,x=x0+(x1-x0)*u+slant*h
   p.push(...skin(x,h,sign).toArray());uv.push(sign>0?u:1-u,v)
   const k=i*(rows+1)+j,b=k-rows-1
   if(i&&j){
    if(sign>0)idx.push(b-1,k-1,b,b,k-1,k)
    else idx.push(b-1,b,k-1,b,k,k-1)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 return {tube,at,skin,graphic}
}
