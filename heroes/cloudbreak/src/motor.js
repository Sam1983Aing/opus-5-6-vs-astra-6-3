import * as T from 'three'
import {sin,cos,tau,mat,rubber,gun,black,dark,alloy,add,pipe,axle,box,cable,ring,ball,label,surface} from './parts'
import {sections} from './section'

const shield=surface(0x232526,.18,.56)
export function motor(down){
 const cx=-.192,cy=.347
 ball(-.184,.349,0,.08,.076,.061,mat,.5)
 const shell=sections([[-.261,.34,.008,.079],[-.254,.307,.017,.095],[-.225,.283,.022,.108],[-.192,.276,.027,.112],[-.152,.284,.028,.117],[-.105,.314,.026,.11],[-.039,.372,.019,.095],[.007,.418,.015,.078],[.041,.458,.005,.067]],.62)
 add(shell.tube(32,6),shield)
 // Fitted ribs carry the shape of the skid shoe up the battery housing.
 for(let i=-2;i<=2;i++){
  const route=[]
  for(let j=0;j<=16;j++){
   const part=shell.at(-.225+j*.0145)
   route.push(part.pos.addScaledVector(part.normal,-part.height*(i===0?1:.948)).setZ(i*.015).toArray())
  }
  cable(route,i===0?.0039:.003,black,24,6)
 }
 for(const s of [-1,1]){
  const at=(t,r,z)=>[cx+r*cos(t),cy+r*sin(t),s*z]
  axle(cx,cy,.047*s,.057*s,.0664,gun,56)
  axle(cx,cy,.057*s,.061*s,.064,mat,64)
  ring(cx,cy,.0608*s,.0585,.0013,gun,64,6)
  // Face plate reaches the outside of the concentric rear pivot.
  axle(cx,cy,.0637*s,.065*s,.0439,black,56)
  ring(cx,cy,.0652*s,.043,.00072,alloy,64,5)
  axle(cx,cy,.064*s,.0662*s,.018,gun,36)
  ring(cx,cy,.0665*s,.017,.00075,black,36,5)
  for(let j=0;j<8;j++){
   const a=1.98+j*.278
   pipe(at(a,.021,.065),at(a+.09,.037,.065),.00172,mat,.00086,8)
  }
  for(let i=0;i<8;i++){
   const a=(i+.25)*tau/8
   pipe(at(a,.0555,.06),at(a,.0555,.0625),.00386,gun,.0038,12)
   pipe(at(a,.0555,.0625),at(a,.0555,.0631),.003,alloy,.0029,12)
   pipe(at(a,.0555,.0631),at(a,.0555,.0634),.00185,dark,.00185,6)
  }
  const border=Array.from({length:37},(_,i)=>{
   const x=-.079+i*.0089
   return down.skin(x,-down.at(x).height*.735,s,.00042).toArray()
  })
  cable(border,.00124,mat,44,6)
  for(const x of [-.067,.23]){
   const c=down.skin(x,-down.at(x).height*.735,s,.0012)
   axle(c.x,c.y,c.z-.002*s,c.z+.0012*s,.0044,dark,18)
   axle(c.x,c.y,c.z+.0012*s,c.z+.0018*s,.0028,gun,12)
   axle(c.x,c.y,c.z+.0018*s,c.z+.0022*s,.00155,black,6)
  }
 }
 // The charging door is only on the drive side. The opposite case is
 // vented instead of duplicating the port.
 const hatch=(x,y,z)=>[-.074+.733*x-.68*y,.425+.68*x+.733*y,z]
 box(...hatch(0,0,.046),.065,.037,.012,black,.005,.748)
 box(...hatch(0,0,.052),.058,.032,.004,gun,.002,.748)
 box(...hatch(0,0,.0542),.055,.029,.0033,rubber,.0016,.748)
 for(let k=0;k<5;k++)box(...hatch(-.0005+.0046*k,0,.056),.0018,.017,.0016,mat,.0007,.748)
 for(const y of [-.009,.009])pipe(hatch(-.021,y,.0554),hatch(-.021,y,.0563),.002,gun,.002,12)
 box(...hatch(-.014,0,.056),.004,.017,.001,gun,.0004,.748)
 const bolt=new T.MeshBasicMaterial({map:label(96,128,c=>{
  c.fillStyle='#b2aca2';c.beginPath();c.moveTo(62,8);c.lineTo(17,74);c.lineTo(45,74);c.lineTo(31,121);c.lineTo(80,54);c.lineTo(51,54);c.fill()
 }),depthWrite:false,transparent:true,alphaTest:.03})
 add(new T.PlaneGeometry(.011,.014).rotateZ(.748).translate(...hatch(-.006,.0005,.0561)),bolt)
 for(let j=0;j<7;j++){
  const x=-.018+j*.006
  box(...hatch(x,-.017,-.0463),.0037,.027,.008,rubber,.0017,.29)
  box(...hatch(x,-.017,-.0503),.0028,.024,.0006,black,.00027,.29)
 }
}
