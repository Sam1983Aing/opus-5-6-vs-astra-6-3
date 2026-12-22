import * as T from 'three'
import {pi,cos,sin,mat,gun,black,alloy,dark,add,pipe,axle,ring,box,label,flush} from './parts'
import {markLink} from './footwork'
import {tilt,E} from './kinematics'

// CNC relief around the through-axle. Both faces share the same pin
// pattern so either side can meet the shoe. All dimensions in metres.
export function pedalTrim(){
 for(const s of [-1,1]){
  markLink(s)
  const x=-.192+.155*s,y=.347-.027*s,z=.159*s
  const point=(a,b,c)=>[x+a*cos(.05)+b*sin(.05),y-a*sin(.05)+b*cos(.05),z+c]
  for(const face of [-1,1]){
   const seat=(dx,dz,a,b,r,m,r2=r,n=10)=>pipe(point(dx,face*a,dz),point(dx,face*b,dz),r,m,r2,n)
   for(const side of [-1,1]){
    for(const [u,w] of [[.031,-.044],[.043,-.025],[.043,0],[.043,.025],[.031,.044]]){
     seat(side*u,w,.00842,.00878,.00332,dark,.00312,12)
     seat(side*u,w,.00876,.00915,.00278,gun,.00243,6)
     seat(side*u,w,.0095,.00974,.00204,alloy,.00191,8)
     seat(side*u,w,.0101,.01032,.00204,gun,.00191,8)
    }
    for(const sign of [-1,1])for(let j=-1;j<2;j++){
     const pos=point(side*.043,face*.00856,sign*.0125+j*.0028)
     box(...pos,.0074,.00044,.00105,gun,0,-.05,0,.4*sign*side)
    }
   }
   // Scalloped ribbed insert. A small raised set of slashes on the bridge.
   const profile=[[-.009,-.04],[-.009,-.034],[-.006,-.025],[-.008,-.015],[-.008,.015],[-.006,.025],[-.009,.034],[-.009,.04]]
   const edge=profile.concat([...profile].reverse().map(([a,b])=>[-a,b]))
   const path=new T.Shape(edge.map(p=>new T.Vector2(...p)))
   const insert=new T.ExtrudeGeometry(path,{depth:.00045,bevelThickness:.00022,bevelSize:.00034,bevelSegments:1,steps:1,curveSegments:2})
   add(insert.rotateX(-pi/2*face).rotateZ(-.05).translate(...point(0,face*.00848,0)),black)
   for(let j=-1;j<=1;j++){
    box(...point(0,face*.00918,j*.004),.0114,.00039,.002,gun,0,-.05,0,-.353*face)
    for(const t of [-1,1])box(...point(0,face*.00919,(.031+j*.0035)*t),.011,.00051,.0011,mat,0,-.05)
   }
   for(const t of [-1,1])for(const k of [-1,1]){
    const pos=point(t*.017,face*.00855,k*.0447)
    box(...pos,.016,.00051,.0026,black,0,-.05)
   }
  }
  // Recessed end plug on the outboard face and the machined axle shoulder.
  ring(x,y,z+.0511*s,.00584,.00038,alloy,20,5)
  axle(x,y,z+.0513*s,z+.0515*s,.003,mat,6)
  axle(x,y,z+.0515*s,z+.0516*s,.002,dark,6)
  for(const side of [-1,1]){
   for(let j=-1;j<=1;j++)box(...point(side*(.023+j*.004),0,s*.05053),.0017,.0077,.00055,gun,0,-.42)
  }
 }
 markLink(0)
}
function remote(){
 // Switchgear is asymmetric. The left thumb controls assistance while
 // the right thumb acts on the shifter paddle.
 const key=(a,h,t)=>[.34+a*cos(.28)+h*sin(.28),.993-a*sin(.28)+h*cos(.28),-.2+t]
 for(const t of [-1,1]){
  const p=key(-.0181,t*.006,-.0025)
  box(...p,.0027,.0113,.0195,black,.00119,-.28)
  box(...key(-.01961,t*.006,-.0025),.0005,.001,.008,alloy,0,-.28)
  if(t===1)box(...key(-.019615,t*.006,-.0025),.0005,.0069,.001,alloy,0,-.28)
 }
 for(let j=-1;j<=1;j++){
  box(.3218,.9963+j*.003,.201,.00095,.00125,.017,gun,0,-.28)
 }
}
export function machining(parent){
 const group=new T.Group()
 group.name='machining';parent.add(group)
 remote();flush(group)
}
export function sleeve(){
 // Thin registration marks on the outside of the barrel, following
 // its machined radius and the moving damper axis.
 const map=label(512,512,c=>{
  c.fillStyle='#d1bfa5'
  c.translate(256,256);c.rotate(-pi/2);c.scale(.765,.86)
  for(let i=0;i<3;i++){
   c.beginPath()
   c.moveTo(-165+i*47,-69);c.lineTo(-136+i*47,-69)
   c.lineTo(-197+i*47,69);c.lineTo(-226+i*47,69);c.fill()
  }
  c.font='800 71px Archivo, Arial';c.fillText('AIR',-25,2)
  c.fillStyle='#c39156'
  c.fillRect(-24,28,184,11)
  c.fillStyle='#928578'
  for(let i=0;i<=12;i++)c.fillRect(-24+15*i,55,5,i%3===0?21:10)
 })
 const ink=new T.MeshStandardMaterial({map,color:0xffffff,metalness:.36,roughness:.44,transparent:true,depthWrite:false,alphaTest:.05})
 const [x,y]=E
 const length=.1325
 const g=new T.CylinderGeometry(.03004,.03004,.051,28,1,true,-.94,1.86)
 add(g.rotateZ(tilt-pi/2).translate(x+length*cos(tilt),y+length*sin(tilt),0),ink)
}
