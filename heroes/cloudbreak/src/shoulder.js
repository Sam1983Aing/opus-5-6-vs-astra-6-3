import * as T from 'three'
// Two elliptical raglan openings. Remap the surrounding rings gradually,
// so the texture follows the sleeve without square corners or clipped caps.
const {sin,cos,PI,abs,max,min,hypot,exp}=Math
const vec=()=>new T.Vector3()
const centre=78,r=12
export const rings=8*r
export function opening(j,k){
 return j>centre-r&&j<=centre+r&&((k>22-r&&k<=22+r)||(k>66-r&&k<=66+r))
}
export function remap(j,k){
 const x=k-(k<44?22:66),y=j-centre,d=max(abs(x),abs(y))
 if(d<r||d>18)return [j,k]
 const q=1-T.MathUtils.smoothstep(d,r,18),curve=(d/hypot(x,y)-1)*q
 return [j+curve*y*1.01+.038*y*q,k+curve*x+.05*x*q]
}
export function ringIndex(k,side){
 const n=(side*k+5+rings)%rings
 let x,y
 if(n<=r){x=n;y=-r}
 else if(n<=3*r){x=r;y=n-2*r}
 else if(n<=5*r){x=4*r-n;y=r}
 else if(n<=7*r){x=-r;y=6*r-n}
 else{x=n-8*r;y=-r}
 return (centre+y)*89+(side===1?22:66)+x*side
}
export function inset(side,p,g,colour){
 const row=rings+1,last=20
 const O=vec(),D=vec(),N=vec(),A=vec(),B=vec(),E=vec(),F=vec(),P=vec(),Q=vec(),V=vec(),T0=vec()
 const mat=new T.Matrix3(),inv=new T.Matrix3()
 const stitches=Int32Array.from({length:row},(_,i)=>ringIndex(i,side))
 const controls=[],drag=[],returning=[]
 const u=v=>exp(-v*v)
 for(let j=0;j<last;j++)for(let k=0;k<=rings;k++){
  const at=j*row+k,f=j/last,arc=2*PI*k/rings
  const outside=sin(arc)*side
  const angled=f-.78+.18*cos(arc)-.12*outside
  const tension=.0037*u(angled*14)-.0028*u((angled-.084)*17)
  const grain=.0015*sin(arc*7+6*f+.35*side)+.0009*cos(arc*4-14*f)
  const roll=-.0013*u((f-.06)*26)+.0015*u((f-.115)*26)
  const d=j===0?0:(grain+tension)*sin(PI*f)**.94+roll
  // Only the loose cloth between the armhole and hem can collect.
  // Keep the deltoid rounded and vary the two sides independently.
  const pull=f-.61+.19*cos(arc)-.148*outside+.056*side
  const lower=sin(PI*f)**2*(.67-.33*outside)
  const crease=u(pull*9)-.6*u((pull-.128)*11)
  drag[at]=.0054*lower*crease
  returning[at]=.0046*lower*(u((pull+.186)*10)-.71*u((pull+.084)*11))
  controls[at]=d+.0023*lower*crease
  const ao=max(.59,.94+.035*outside-.18*max(-outside,0)-.109*u((f-.052)*22)+30*d)
  colour[at*3]=colour[at*3+1]=colour[at*3+2]=ao
 }
 const lead=vec(),from=vec(),to=vec(),edge=vec()
 // A short relaxation across the diagonal weave removes the point
 // where the rows of the ellipse compress in a heavily loaded turn.
 const temp=new Float32Array(25*row*3),width=3*row
 function smooth(tuck){
  for(let iteration=0;iteration<(tuck>0?7:3);iteration++){
   for(let j=2;j<=22;j++){
    const weight=(j===2||j===22?.51:.86)*(iteration<3?1:tuck)
    for(let k=0;k<rings;k++){
     const i=3*(j*row+k),left=k?i-3:i+3*(rings-1),right=k===rings-1?i-3*(rings-1):i+3
     for(let ax=0;ax<3;ax++){
      const n=i+ax
      const normal=.21*(p[n-width]+p[n+width])+.29*(p[left+ax]+p[right+ax])
      temp[n]=p[n]+weight*(normal-p[n])
     }
    }
    const head=j*width
    temp[head+width-3]=temp[head];temp[head+width-2]=temp[head+1];temp[head+width-1]=temp[head+2]
   }
   p.set(temp.subarray(2*width,23*width),2*width)
  }
 }
 function fit(body,start,middle,impact,bank,slip,tuck){
  const tension=Math.tanh(2.8*impact-.94*side*bank)
  const relax=Math.tanh(2.2*slip+.6*side*bank)
  const cloth=body.children[0].geometry.attributes
  mat.getNormalMatrix(body.matrix);inv.copy(mat).invert()
  D.subVectors(middle,start).normalize()
  O.copy(start).addScaledVector(D,.312*(last/76-.103)/(.542-.103))
  for(let k=0;k<=rings;k++){
   const l=stitches[k],m=3*(last*row+k),outer=sin(2*PI*k/rings)*side
   A.fromBufferAttribute(cloth.position,l).applyMatrix4(body.matrix)
   N.fromBufferAttribute(cloth.normal,l).applyMatrix3(mat).normalize()
   B.fromArray(p,m)
   Q.subVectors(B,O).normalize()
   const distance=A.distanceTo(B)
   // The sleeve leaves the yoke along the shoulder blade and turns over
   // the deltoid to meet a circle perpendicular to the upper arm.
   from.fromBufferAttribute(cloth.position,stitches[(k+rings-3)%rings]).applyMatrix4(body.matrix)
   to.fromBufferAttribute(cloth.position,stitches[(k+3)%rings]).applyMatrix4(body.matrix)
   T0.subVectors(to,from).cross(N).normalize()
   edge.subVectors(B,A)
   edge.addScaledVector(N,-edge.dot(N))
   T0.addScaledVector(edge,4).normalize()
   E.copy(A).addScaledVector(T0,min(.049,.012+distance*.235))
   F.copy(B).addScaledVector(D,-min(.093,.013+distance*.40))
   // In the riding tuck the cloth stretches over the leading shoulder.
   // Let it leave the seam tangentially, without a second padded crown.
   const arch=.017+.010*outer+.004*impact+tuck*(.002-.002*outer)
   F.addScaledVector(Q,arch*.45)
   E.addScaledVector(N,arch*(.35-.285*tuck))
   if(tuck){
    // Reduce the loft where the elbow folds toward the ribs. Loosen the
    // underarm by feeding the cloth along the line from seam to arm.
    const flex=tuck*(.50+.50*T.MathUtils.smoothstep(.52-outer,0,.80))
    const ax=lead.subVectors(B,A).dot(D)
    const mix=flex*(.58+.32*T.MathUtils.smoothstep(.09-ax,0,.069))
    const cramped=T.MathUtils.smoothstep(.088-distance,0,.068)
    E.lerp(lead.lerpVectors(A,B,.32),mix*(1-.83*cramped))
    F.lerp(lead.lerpVectors(A,B,.68),mix)
    F.addScaledVector(T0,.001*cramped*tuck)
   }
   lead.copy(N).add(Q).normalize()
   for(let j=0;j<last;j++){
    const i=j*row+k,t=j/last,q=1-t
    V.copy(A).multiplyScalar(q*q*q).addScaledVector(E,3*q*q*t)
      .addScaledVector(F,3*t*t*q).addScaledVector(B,t*t*t).addScaledVector(lead,(controls[i]+tension*drag[i]+relax*returning[i])*(1-tuck*(.50+.23*max(0,min(1,.68-outer)))))
    V.toArray(p,3*i)
   }
  }
  smooth(tuck)
 }
 function join(body){
  const cloth=body.children[0].geometry.attributes
  const norm=g.attributes.normal,k0=cloth.normal
  for(let k=0;k<rings;k++){
    const i=stitches[k]
    N.fromBufferAttribute(k0,i).applyMatrix3(mat).normalize()
    P.fromBufferAttribute(norm,k)
    P.add(N).normalize()
    norm.setXYZ(k,P.x,P.y,P.z)
    if(k===0)norm.setXYZ(rings,P.x,P.y,P.z)
    P.applyMatrix3(inv).normalize()
    k0.setXYZ(i,P.x,P.y,P.z)
  }
 }
 return {fit,join,stitches}
}
