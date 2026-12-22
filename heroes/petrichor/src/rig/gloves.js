import {grain} from './fibres'
import * as T from 'three'
const pt=(...a)=>new T.Vector3(...a)
const {PI,sin,cos,pow,abs}=Math
const sp=(a,n)=>Math.sign(a)*pow(abs(a),n)
// Local millimetres, measured from the centreline of the swept handlebar.
// The palm and each digit have their own path and cross section.
export function makeGloves({group,mat,bake,mesh}){
 const shell=mat(0x292e30,.85),inside=mat(0x141719,.94),trim=mat(0x3d4140,.65)
 // The jersey and the gloves use the same dye process, with tighter
 // pores and a darker suede pad along the inside of each finger.
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.fillStyle='#d3d4ce';c.fillRect(0,0,256,512)
 for(let i=0;i<256;i+=6)for(let y=0;y<512;y+=8){
  const d=sin(i*213+y*2163)
  c.fillStyle=d>.51?'#110f113d':'#171d2229';c.fillRect(i+(y%16)*.31,y+d*1.5,2.5,2.5+.8*d)
 }
 c.fillStyle='#7d7776';c.fillRect(62,0,132,512)
 for(let i of [61,195]){
  c.fillStyle='#656360';c.fillRect(i-3,0,6,512)
  for(let j=0;j<512;j+=13){c.fillStyle='#e7dfcc';c.fillRect(i,j,2.5,7)}
 }
 for(let j of [164,286])for(let k=0;k<3;k++){
  c.fillStyle='#26232535';c.fillRect(0,j+k*12,256,5)
 }
 grain(c,256,512,562,2.78)
 shell.map=new T.CanvasTexture(canvas);shell.map.colorSpace=T.SRGBColorSpace;shell.map.anisotropy=4
 shell.color.set(0x3a4041)
 const cord=mat(0x8b8b7b,.78),accent=mat(0xd95e2d,.66)
 let template
 function make(parent){
  const glove=group(parent)
  function skin(m,rows,n=16,div=4,ex=.86,digit=false){
   const g=new T.BufferGeometry(),idx=[],p=[],uv=[]
   const path=new T.CatmullRomCurve3(rows.map(([x,y,z])=>pt(x,y,z)),false,'catmullrom',.43)
   const h=div*(rows.length-1)
   const dim=(i,r,u)=>{
    const a=rows[r][i],b=rows[r+1][i],prev=rows[Math.max(0,r-1)][i],next=rows[Math.min(r+2,rows.length-1)][i]
    return a+(b-a)*u*u*(3-2*u)+.5*u*(1-u)*((1-u)*(b-prev)-u*(next-a))
   }
   for(let j=0;j<=h;j++){
    const r=Math.min(rows.length-2,Math.floor(j/div)),u=j/div-r,t=j/h
    const a=path.getPoint(t),tangent=path.getTangent(t)
    const b=pt(-tangent.y,tangent.x,0).normalize(),c=pt().crossVectors(tangent,b)
    const w=dim(3,r,u),z=dim(4,r,u)
    for(let k=0;k<=n;k++){
     const v=2*PI*k/n
     // Press the flex grooves into the finger surface so the edges stay clean.
     const groove=(t,p)=>Math.exp(-(((t-p)*36)**2))
     const crease=groove(t,.35)+.76*groove(t,.406)+.95*groove(t,.615)+.52*groove(t,.65)
     const ridge=digit?Math.max(0,cos(v))**2*(-.84*crease+.53*groove(t,.386)+.74*groove(t,.56)):.23*sin(4*v+11*t)*sin(t*PI)
     const q=a.clone().addScaledVector(b,(w+ridge)*sp(cos(v),ex)).addScaledVector(c,z*sp(sin(v),ex))
     // Compress a thin layer of the palm against the swept rubber grip.
     const radius=Math.hypot(q.x,q.y),clear=16.99
     if(radius<clear&&radius>0){
      q.x*=clear/radius;q.y*=clear/radius
     }
     p.push(q.x-.132*q.z,q.y+.027*q.z,q.z);uv.push(k/n,t)
     const i=j*(n+1)+k
     if(j&&k)idx.push(i-n-2,i-n-1,i-1,i-n-1,i,i-1)
     if(j===h&&k>0&&k<n-1)idx.push(0,k+1,k,j*(n+1),i,i+1)
    }
   }
   g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
   const norm=g.attributes.normal,temp=pt(),second=pt()
   for(let j=0;j<=h;j++){
    const a=j*(n+1),b=a+n
    temp.fromBufferAttribute(norm,a).add(second.fromBufferAttribute(norm,b)).normalize()
    norm.setXYZ(a,temp.x,temp.y,temp.z);norm.setXYZ(b,temp.x,temp.y,temp.z)
   }
   mesh(glove,g,m)
  }
  skin(shell,[[-70,54,4,25,28],[-58,48,3,27,31],[-48,41,2,26,34],[-38,36,2,23,38],
   [-25,31,1,19,42],[-11,30,1,15,43],[0,29,1,13,42],[8,26,1,10,39],[13,23,1,5,34]],28,4,.76)
  // Opposed thumb under the grip. Taper the tip against the inside flange.
  skin(inside,[[-51,36,-15,12,12],[-39,24,-23,16,17],[-30,10,-28,15,16],[-27,-5,-33,12,14],
    [-18,-20,-37,11,13],[-2,-26,-38,10,12],[11,-23,-38,9,11],[17,-20,-37,6,8],[19,-18,-37,1,2]])
  for(let f=0;f<4;f++){
   const z=[-31,-10,11,30][f],r=[11,10.8,10.3,9.5][f],k=f===3?-3:0
   const finger=f===0?
    [[-14,30,z,11,12],[8,27,z,13.9,12.4],[24,22,z+2,11.7,11.7],[40,16,z+4,10.6,10.6],
      [55,7,z+7,10.1,10.4],[68,-4,z+12,10.5,10.5],[75,-17,z+16,9.1,9.7],
      [82.55,-32.34,z+18.58,8.9,9.65],[82.41,-42.45,z+21.45,8.5,9.0],[80.56,-51.32,z+23.58,6.7,7.8],[79,-54,z+25,2.7,4],[78,-55,z+25,.44,1.44]]:
    [[-9,29,z,12,r],[5,28,z,12,r],[19,20,z,11.3,r],[26,7,z,10,r*.98],
     [26,-6,z,9.6,r*.92],[20-k,-17+k*(-.6),z,9,r*.89],[9-k*2,-24-k,z-.4,8,r*.88],
     [-1-k*2.2,-25,z-.6,7,r*.77],[-6-k*2,-24,z-.7,4.1,5],[-7-k*2,-23,z-.7,1,1]]
   skin(shell,finger,18,6,.87,true)
   // Raised abrasion patches sit across the flex zones on the fingers.
   const o=f===0?2.5:-.57*f
   skin(trim,[[-17,43+o,z,.2,3],[-11,43+o,z,2,6],[-2,41.6+o,z,2.35,7],[6,39.1+o,z,2.1,6],[12,36+o,z,.3,4]],14,3)
   const strip=(points,m,r)=>mesh(glove,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>pt(x-.132*z,y+.027*z,z))),12,r,5),m)
   for(let j=0;j<2;j++){
    const x=-9+6.5*j,y=45.35+o-j*.89
    strip([[x-2,y-.9,z-4.8],[x-.8,y+.01,z],[x+1.3,y-.8,z+4.8]],inside,.62)
   }
   if(!f){
    for(let j=0;j<3;j++){
     const x=35+j*4.4,y=33.7-j*2.34
     strip([[x-1.1,y-3.9,z-.3],[x,y-2.88,z+4],[x+1.4,y-4,z+8]],j===2?accent:cord,1.29)
    }
   }
  }
  // Reinforced heel of the hand.
  skin(inside,[[-64,50,3,26,30],[-61,49,3,28.6,32.5],[-55,46,3,28.5,33],[-52,43,3,27,33]],24,3,.84)
  bake(glove)
  return glove
 }
 return (parent,s)=>{
  if(!template)template=make(parent)
  const glove=template.parent===parent?template:template.clone()
  if(glove!==template)parent.add(glove)
  glove.scale.set(.001,.001,.001*s)
  return wristFlex(glove,s)
 }
}

// Only the heel of the glove bends with the wrist. The palm round the bar
// and all five digits retain their original coordinates. Use the inverse
// transpose of the local shear to carry normals over the stretched panel.
function wristFlex(glove,s){
 const layers=[]
 for(const o of glove.children){
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal
  let data=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=T.MathUtils.clamp((-x+.35*y-35)/40,0,1)
   if(u<=0)continue
   const w=u*u*(3-2*u),d=6*u*(1-u)/40
   data.push(i,x,y,z,n.getX(i),n.getY(i),n.getZ(i),w,d)
  }
  if(!data.length)continue
  const part=g.clone()
  o.geometry=part
  const pos=part.attributes.position,normal=part.attributes.normal
  pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
  // Only a small island on the palm follows the wrist. Stream its
  // contiguous span, leaving the static fingers on the GPU.
  const start=3*data[0],length=3*(data[data.length-9]+1)-start
  layers.push({pos,normal,start,length,keys:Float32Array.from(data)})
  o.frustumCulled=false
 }
 return offset=>{
  const X=offset.x*1000,Y=offset.y*1000,Z=offset.z*1000*s
  for(const {pos,normal,start,length,keys:f} of layers){
   for(let j=0;j<f.length;j+=9){
    const i=f[j],nx=f[j+4],ny=f[j+5],nz=f[j+6],w=f[j+7],d=f[j+8]
    pos.setXYZ(i,f[j+1]+X*w,f[j+2]+Y*w,f[j+3]+Z*w)
    const a=d*(nx*X+ny*Y+nz*Z)/(1+d*(-X+.35*Y))
    const x=nx+a,y=ny-.35*a,l=1/Math.sqrt(x*x+y*y+nz*nz)
    normal.setXYZ(i,x*l,y*l,nz*l)
   }
   if(length<pos.array.length){
    pos.clearUpdateRanges();pos.addUpdateRange(start,length)
    normal.clearUpdateRanges();normal.addUpdateRange(start,length)
   }
   pos.needsUpdate=normal.needsUpdate=true
  }
 }
}
