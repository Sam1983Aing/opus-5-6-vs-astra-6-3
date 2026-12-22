import * as T from 'three'
import {tau,sin,cos,surface,rubber,lug,black,gun,add,ring,label} from './parts'
import {finish,tread} from './finishes'

export const widthScale=.852
// The profile uses millimetres measured back from the nominal rolling
// radius. A pair of revolutions gives the bead, sidewalls and crown the
// same centreline. UV follows distance around the rim on each face.
function revolve(cx,R,profile,material,steps=152){
 for(const s of [-1,1]){
  const p=[],uv=[],idx=[],count=profile.length
  for(let i=0;i<=steps;i++){
   const t=tau*i/steps
   for(let j=0;j<count;j++){
    const [d,z]=profile[j],r=R-d*.001
    p.push(cx+cos(t)*r,R+sin(t)*r,z*s*.001*widthScale)
    uv.push(.5+s*(.25-i/steps),(68-d)/64)
    if(i>0&&j>0){
     const b=i*count+j,a=b-count
     if(s===1)idx.push(a-1,a,b-1,a,b,b-1)
     else idx.push(a-1,b-1,a,a,b-1,b)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const n=g.attributes.normal
  // The first and last rings have the same position and different UVs.
  for(let j=0;j<count;j++){
   const k=steps*count+j,vec=new T.Vector3().fromBufferAttribute(n,j).add(new T.Vector3().fromBufferAttribute(n,k)).normalize()
   n.setXYZ(j,vec.x,vec.y,vec.z);n.setXYZ(k,vec.x,vec.y,vec.z)
  }
  add(g,material)
 }
}
function tyreInk(front){
 const face=surface(0xffffff,0,.635)
 const ink=label(4096,128,c=>{
  c.fillStyle='#242323';c.fillRect(0,0,4096,128)
  // Moulded ribs over the reinforcing strip and twin witness marks
  // just above the bead. The low contrasts stay quiet at riding scale.
  c.fillStyle='#2e2b29';c.fillRect(0,51,4096,45)
  c.fillStyle='#292726';c.fillRect(0,55,4096,29)
  for(let j=0;j<4096;j+=4){
   c.fillStyle=(j%8)?'#383432':'#332f2e'
   c.beginPath();c.moveTo(j,55);c.lineTo(j+10,83);c.lineTo(j+12,83);c.lineTo(j+2,55);c.fill()
  }
  for(const y of [48,51,87,94,101,104,109,114]){
   c.fillStyle='#47413d';c.fillRect(0,y,4096,1.2)
   c.fillStyle='#181818';c.fillRect(0,y+1.3,4096,1.4)
  }
  function word(str,x,y,px,color,w=900,italic=true){
   c.save();c.translate(x,y);c.fillStyle=color;c.font=w+' '+px+'px Archivo, Arial'
   if(italic)c.transform(1,0,-.19,1,0,0)
   c.textAlign='center';c.fillText(str,0,0);c.restore()
  }
  function chevrons(x,y,color,n=3){
   c.save();c.fillStyle=color;c.translate(x,y);c.transform(1,0,-.38,1,0,0)
   for(let j=0;j<n;j++)c.fillRect(j*11,0,6.5,18)
   c.restore()
  }
  for(let j=0;j<32;j++){
   c.fillStyle='#3b3734';c.fillRect(j*128,20,1.5,23)
   if(j%2)chevrons(j*128,30,'#363230',2)
  }
  const bone='#e6dbc7',sunset='#de632b'
  word('RIDGELINE',1450,82,36,bone)
  word(front?'29 × 2.5':'27.5 × 2.5',1638,78,18,'#c1b8a4')
  chevrons(1284,61,sunset)
  word('CLOUDBREAK',3498,81,32,bone)
  chevrons(3629,61,sunset)
  word(front?'FRONT':'REAR',2693,78,19,'#c9bda6')
  word('TRAIL   /   TLR',646,76,14,'#aa9f8b',800)
  for(const dx of [490,2538]){
   c.fillStyle='#887f71';c.fillRect(dx,68,61,3)
   c.beginPath();c.moveTo(dx,62);c.lineTo(dx-24,69.5);c.lineTo(dx,77);c.fill()
  }
 })
 ink.wrapS=T.RepeatWrapping
 face.map=ink;finish(face,'sidewall')
 return face
}
export function tire(x,R,front){
 const r=R-.039
 revolve(x,R,[[67,15.35],[65.6,18.9],[62,22.5],[57,26.3],[50,30.3],[44,32.1],[38,32.6],[33,32.05],[26,29.95],[20,26.4],[14.3,21.2],[10.4,15.45],[7.9,9.33],[6.65,3.6],[6.5,0]],tyreInk(front))
 // Three staggered rows. Recess the block bases in the carcass and aim
 // each crown away from the rounded tread, including the outer shoulders.
 const pairs=front?64:62
 for(let i=0;i<pairs;i++)for(const b of [-1,1]){
  const alt=i%2===0
  const row=alt?[[.24,.015,.0134,.125],[.689,.016,.0122,-.33],[1.074,.021,.014,-.19]]:
                 [[.268,.019,.0126,-.23],[.66,.0144,.012,.28],[1.024,.023,.0145,.24]]
  for(let j=0;j<3;j++){
   const [u,len,w,sweep]=row[j],a=(i+(j===1?.48:j===2?.1:0)+.041*b)*tau/pairs
   const rad=.0331,rr=r+rad*cos(u)
   const thick=j===0?.0116:j===1?.0118:.01365
   const pad=tread(j,b*(alt?1:-1)).scale(thick,len,w).rotateX(b*sweep).rotateY(-b*u).rotateZ(a)
   pad.translate(x+cos(a)*rr,R+sin(a)*rr,b*rad*sin(u)).scale(1,1,widthScale)
   add(pad,lug)
  }
 }
 // A returned edge on the rim, two bead seats and a shallow convex wall.
 revolve(x,R,[[88,0],[87.5,10],[86.5,13.3],[84.5,15.25],[78,16.1],[69,17.4],[65.8,18.2],[64.6,17.75],[63.9,16],[64,14],[66,0]],black,140)
 for(const s of [-1,1]){
  ring(x,R,widthScale*s*.018,R-.066,.00086,gun,128,4)
  ring(x,R,widthScale*s*.0169,R-.072,.00056,gun,128,4)
  ring(x,R,widthScale*s*.0187,R-.065,.00112,rubber,128,5)
 }
}
