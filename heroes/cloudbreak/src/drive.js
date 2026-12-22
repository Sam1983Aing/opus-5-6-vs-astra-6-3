import {markLink} from './footwork'
import * as T from 'three'
import {pi,tau,sin,cos,v,rubber,mat,dark,black,gun,steel,silver,alloy,add,pipe,axle,ring,box,cable,cap,flush} from './parts'

import {pedalTrim} from './machining'
import {chainPath,pitchRadius,guide,tension,frontPlane,rearPlane} from './chain'

export function drive(arm){
 const x=-.63,y=.358,bx=-.192,by=.347
 const {pins,count:N,wheels}=chainPath(x,y,bx,by)
 function contour(rows){return rows.map(([a,b])=>new T.Vector2(a,b))}
 function plate(outline,windows,thick,edge=0){
  const shape=new T.Shape(contour(outline))
  for(const hole of windows)shape.holes.push(new T.Path(contour(hole)))
  return new T.ExtrudeGeometry(shape,{depth:thick-2*edge,bevelEnabled:edge>0,bevelSize:edge,bevelThickness:edge,bevelSegments:1}).translate(0,0,edge-thick/2)
 }
 // Six swept carriers leave a clear line of sight through the freewheel.
 function gear(X,Y,Z,count,inner,m,t=.00155,phase=0){
  const r=pitchRadius(count),root=r-.0037,tip=r+.0031
  const polar=(a,d)=>[d*cos(a),d*sin(a)]
  const rim=[],cut=[]
  for(let i=0;i<count;i++)for(const [k,d] of [[-.41,root],[-.255,root+.0012],[-.115,tip],[.105,tip],[.24,root+.0016],[.42,root]])
   rim.push(polar(phase+(i+k)*tau/count,d))
  if(root-inner>.01){
   for(let j=0;j<6;j++){
    const a=j*tau/6,w=root-.005
    cut.push([[.06,inner],[.31,w-.004],[.39,w],[.62,w],[.87,w],[1.04,w-.002],[.73,inner+.003],[.62,inner]].map(([k,d])=>polar(a+k,d)))
   }
  }
  cut.push(Array.from({length:18},(_,j)=>polar(j*tau/18,Math.min(.014,inner-.003))))
  add(plate(rim,cut,t).translate(X,Y,Z),m)
 }
 const cassette=[52,42,36,32,28,24,21,18,16,14,12,10]
 const zCog=i=>rearPlane+(i-2)*.0037
 cassette.forEach((n,i)=>gear(x,y,zCog(i),n,.014,i===2||i===10?silver:i===0||i===6?black:gun,.00155,i===2?wheels[0].phase:i*.381))
 axle(x,y,.024,.076,.0123,gun,24)
 axle(x,y,.075,.077,.0156,black,24)
 ring(x,y,.077,.014,.00085,steel,24,4)
 for(let j=0;j<6;j++)axle(x+.086*cos(.203+j*tau/6),y+.086*sin(.203+j*tau/6),.0328,.0353,.0024,alloy,8)
 const rz=frontPlane
 gear(bx,by,rz,36,.033,black,.0024,wheels[1].phase)
 axle(bx,by,-.096,.096,.019,gun,32)
 ring(bx,by,rz+.0005,.065,.001,gun,72,5)
 for(let j=0;j<6;j++){
  const a=j*tau/6
  axle(bx+.025*cos(a),by+.025*sin(a),.071,.077,.0042,steel,12)
  axle(bx+.025*cos(a),by+.025*sin(a),.077,.0775,.0026,dark,6)
 }
 // Inboard jockey wheels and a slotted two-piece cage.
 const gz=rearPlane
 for(const [a,b] of [guide,tension]){
  gear(a,b,gz,12,.009,black,.0024,wheels[a===guide[0]?3:2].phase)
  axle(a,b,gz-.009,gz+.011,.0075,gun,16)
  axle(a,b,gz+.011,gz+.012,.0048,alloy,12)
  axle(a,b,gz+.012,gz+.0125,.0028,dark,6)
 }
 const ca=Math.atan2(tension[1]-guide[1],tension[0]-guide[0])
 const L=Math.hypot(tension[1]-guide[1],tension[0]-guide[0])
 const cage=plate([[-.013,-.007],[-.006,-.014],[.018,-.014],[L,-.0115],[L+.009,-.007],[L+.012,0],[L+.009,.008],[L,.012],[L-.03,.008],[.013,.012],[-.005,.014],[-.013,.008]],
  [[[.015,-.005],[L-.018,-.005],[L-.013,-.002],[L-.018,.003],[.016,.005]]],.003,.0007).rotateZ(ca)
 for(const s of [-1,1])add(cage.clone().translate(...guide,gz+s*.007),s===1?gun:mat)
 // The parallelogram joins the hanger to the upper pulley pivot.
 const upper=[-.655,.35],lower=[-.69,.294]
 box(-.647,.353,.082,.052,.026,.019,black,.006,.31)
 for(let s of [-1,1]){
  box(-.672+s*.011,.322,.084,.013,.064,.021,s>0?black:gun,.003,-.56)
  box(-.672+s*.017,.322+s*.027,.083,.031,.026,.022,black,.005)
 }
 axle(...guide,gz+.009,.078,.011,black,18)
 box(-.677,.273,.082,.031,.063,.027,mat,.007,.54)
 for(const [a,b] of [upper,lower,guide]){
  axle(a,b,.072,.098,.0105,black,16)
  axle(a,b,.098,.1,.0072,alloy,16)
  axle(a,b,.1,.1006,.004,mat,6)
 }
 pipe([-.524,.378,.078],[-.543,.389,.085],.0057,rubber,.0037,12)
 cable([[-.539,.387,.084],[-.634,.398,.093],[-.717,.37,.091],[-.698,.298,.088]],.0023,rubber)
 pipe([-.698,.3,.088],[-.690,.287,.087],.0047,gun,.0054,12)
 // Pressed outer plates sit either side of both neighbouring links. Their
 // silhouette narrows at the waist, and the rivets have recessed centres.
 const stamped=plate([[-.00995,0],[-.0092,.00225],[-.0076,.0036],[-.0057,.0038],[-.0025,.00285],[.0025,.00285],[.0057,.0038],[.0076,.0036],[.0092,.00225],[.00995,0],[.0092,-.00225],[.0076,-.0036],[.0057,-.0038],[.0025,-.00285],[-.0025,-.00285],[-.0057,-.0038],[-.0076,-.0036],[-.0092,-.00225]],[],.00066)
 // Keep a local coordinate chart through batching and suspension travel.
 // This untextured metal uses the fourth UV tile for the pressed plates.
 const {position,uv}=stamped.attributes
 for(let i=0;i<position.count;i++)uv.setXY(i,4+position.getX(i)*50,position.getY(i)*50)
 for(let j=0;j<N;j++){
  const p=pins[j],q=pins[(j+1)%N],d=q.clone().sub(p),c=p.clone().lerp(q,.5)
  const a=Math.atan2(d.y,d.x),b=-Math.atan2(d.z,Math.hypot(d.x,d.y))
  for(const s of [-1,1])add(stamped.clone().translate(0,0,s*(j%2?.00163:.00237)).rotateY(b).rotateZ(a).translate(...c.toArray()),j%2?alloy:silver)
  // Captive roller in the 2.60 mm space between the two inner plates.
  // The body ends inside the links. A rolled lip catches the studio key.
  const sleeve=new T.CylinderGeometry(.00353,.00353,.00264,12,1,true)
  add(sleeve.rotateX(pi/2).translate(...p.toArray()),steel)
  axle(p.x,p.y,p.z-.00292,p.z+.00292,.00192,gun,10)
  axle(p.x,p.y,p.z-.00299,p.z+.00299,.00134,steel,10)
  axle(p.x,p.y,p.z-.003,p.z+.003,.0009,black,8)
 }
 flush(arm)
 // Crank arms and cutout flat pedals share the rider's contact transform.
 markLink(2)
 cap(bx,by,.102,.018)
 for(const s of [-1,1]){
  markLink(2)
  const px=bx+.155*s,py=by-.027*s,z=.159*s
  const arm=plate([[-.016,.012],[-.007,.019],[.033,.016],[.153,.011],[.166,.007],[.169,0],[.166,-.007],[.153,-.011],[.033,-.016],[-.007,-.019],[-.016,-.012]],
   [[[.023,.006],[.13,.003],[.136,-.002],[.03,-.006]]],.017,.0017)
  add(arm.rotateZ((s<0?pi:0)-Math.atan2(.027,.155)).translate(bx,by,.092*s),black)
  axle(px,py,.082*s,.197*s,.0076,gun,16)
  axle(px,py,.081*s,.083*s,.0045,mat,6)
  markLink(s)
  const cut=[1,-1].map(i=>[[.012,-.04],[.033,-.038],[.038,-.03],[.038,.03],[.033,.038],[.012,.04]].map(([a,b])=>[i*a,b]))
  const body=plate([[-.047,-.035],[-.036,-.049],[.036,-.049],[.047,-.035],[.047,.035],[.036,.049],[-.036,.049],[-.047,.035]],cut,.017,.0015)
  add(body.rotateX(-pi/2).rotateZ(-.05).translate(px,py,z),mat)
  const pad=(dx,dh,dz)=>v(dx,dh,dz).applyAxisAngle(v(0,0,1),-.05).add(v(px,py,z)).toArray()
  for(const u of [-1,1]){
   pipe(pad(-.006,.006,.034*u),pad(.006,.006,.034*u),.00095,gun,.00095,8)
   pipe(pad(-.006,.006,.029*u),pad(.006,.006,.029*u),.00095,gun,.00095,8)
   for(let k=-1;k<=1;k++){
    const [a,b,c]=pad(.025*u+.005*k,.001,.049*s)
    box(a,b,c,.0017,.007,.0014,gun,.0005,-.28)
   }
  }
  axle(px,py,z+.048*s,z+.051*s,.0072,gun,18)
  axle(px,py,z+.051*s,z+.0514*s,.0038,black,6)
  axle(px,py,z-.059*s,z-.051*s,.0084,black,20)
  axle(px,py,z-.054*s,z-.052*s,.0088,alloy,20)
  for(const side of [-1,1])for(const [u,w] of [[.031,-.044],[.043,-.025],[.043,0],[.043,.025],[.031,.044]]){
   const point=h=>v(side*u,h,w).applyAxisAngle(v(0,0,1),-.05).add(v(px,py,z)).toArray()
   pipe(point(-.0108),point(.0108),.00185,alloy,.00185,8)
   pipe(point(-.011),point(.011),.00106,black,.00106,6)
  }
 }
 // Keep the trim in the same moving batches as the platforms.
 pedalTrim()
 markLink(0)
}
