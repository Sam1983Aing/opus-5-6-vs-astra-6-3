import * as T from 'three'
import {tau,cos,sin,v,mat,black,paint,gun,silver,alloy,rubber,gold,blue,add,box,pipe,axle,cap,ring,flush,surface} from './parts'
import {sections} from './section'
import {P,A,O,D,E,B,tilt,shockLength,solve} from './kinematics'
import {rearBrake} from './wheel'
import {sleeve} from './machining'
import {drive} from './drive'

function swingArm(){
 for(const s of [-1,1]){
  const beam=sections([[-.644,.356,.014,.018,.059*s],[-.628,.357,.039,.022,.06*s],[-.536,.368,.039,.026,.071*s],[-.382,.372,.037,.028,.065*s],[-.286,.374,.042,.028,.057*s],[-.242,.371,.043,.021,.055*s],[-.204,.347,.023,.014,.056*s]])
  add(beam.tube(24,4),s===1?mat:paint)
  axle(...A,s*.041,s*.068,.0187,black,24)
  axle(...P,s*.048,s*.064,.052,gun,40)
  ring(...P,s*.063,.049,.0018,black,40,5)
 }
 cap(...A,.068,.015)
 // A low, scalloped elastomer protector spreads the load along the stay.
 for(let i=0;i<11;i++){
  const x=-.546+i*.023,h=.0077+.003*cos(i*.88)
  box(x,.387+.00064*i,.068-.00053*i,.019,h,.028,rubber,.003,.044)
  box(x+.0004,.386+.00064*i,.079-.00053*i,.016,h+.004,.005,black,.002,.044)
 }
}
function upperStay(){
 for(const s of [-1,1]){
  const stay=sections([[-.638,.352,.018,.016,.063*s],[-.609,.38,.037,.022,.065*s],[-.516,.447,.032,.025,.067*s],[-.365,.553,.032,.027,.054*s],[-.321,.578,.039,.022,.041*s],[-.307,.58,.017,.019,.041*s]])
  add(stay.tube(24,4),paint)
  for(let j=0;j<3;j++){
   const x=-.48+.019*j
   add(stay.graphic(x-.004,x+.004,.0115,s,1.01,3,6),mat)
  }
 }
 rearBrake()
}
function rocker(){
 // Paired rocker plates with open triangular webs. The three bushings
 // correspond to the seat stay, frame pivot and shock eye respectively.
 const point=([x,y])=>new T.Vector2(x,y)
 const path=new T.Shape()
 path.moveTo(-.318,.595)
 path.quadraticCurveTo(-.341,.581,-.318,.565)
 path.lineTo(-.258,.517)
 path.quadraticCurveTo(-.244,.503,-.229,.521)
 path.lineTo(-.182,.602)
 path.quadraticCurveTo(-.172,.632,-.205,.624)
 path.lineTo(-.278,.602);path.closePath()
 const cut=new T.Path([[-.283,.577],[-.248,.546],[-.239,.549],[-.215,.596],[-.274,.586]].map(point))
 path.holes.push(cut)
 const slab=new T.ExtrudeGeometry(path,{steps:1,depth:.007,bevelEnabled:true,bevelSize:.0017,bevelThickness:.0017,bevelSegments:2,curveSegments:10})
 for(const s of [-1,1]){
  add(slab.clone().translate(0,0,.053*s-.0035),gun)
  for(const [p,r] of [[O,.019],[D,.013],[E,.012]]){
   axle(...p,.038*s,.058*s,r,black,24)
   ring(...p,.058*s,r*.79,.001,alloy,24,5)
  }
 }
 axle(...O,-.044,.044,.016,black,24)
 axle(...E,-.045,.045,.009,silver,20)
 for(const [p,r] of [[O,.016],[D,.012],[E,.011]])cap(...p,.058,r)
}
function damper(barrel,shaft,option){
 const point=(u,h=0,z=0)=>[E[0]+u*cos(tilt)-h*sin(tilt),E[1]+u*sin(tilt)+h*cos(tilt),z]
 const seg=(a,b,r,m,t=r,H=0)=>pipe(point(a,H),point(b,H),r,m,t,36)
 // The polished shaft slides into a rigid sleeve. The gold sag ring
 // terminates before the wiper at full compression in the ride.
 axle(...E,-.032,.032,.0156,gun,32)
 seg(0,.016,.013,gun,.018);seg(.016,.057,.0184,black,.0216)
 seg(.048,.052,.0215,gun);seg(.057,.154,.0139,gold)
 seg(.062,.064,.0155,rubber)
 flush(shaft)
 option(barrel,[0],()=>{
  seg(.114,.125,.018,gun,.023)
  seg(.123,.219,.023,black,.022)
  seg(.131,.138,.0235,gun);seg(.193,.195,.023,alloy)
  seg(.21,.223,.023,mat,.017)
  seg(.222,shockLength,.013,gun,.0095)
  axle(...B,-.034,.034,.0152,black)
  const [x,y]=point(.205)
  axle(x,y,.016,.027,.005,alloy,10)
  axle(x,y,.027,.030,.004,black,12)
 })
 option(barrel,[1],()=>{
  sleeve()
  seg(.102,.113,.026,gun,.030);seg(.099,.105,.0185,rubber)
  seg(.108,.181,.0298,black);seg(.112,.115,.0301,gun)
  seg(.173,.181,.0302,gold);seg(.18,.222,.028,mat,.025)
  for(let i=0;i<7;i++)seg(.181+i*.005,.183+i*.005,.029,gun)
  seg(.214,.232,.024,black,.02);seg(.232,shockLength,.0157,gun,.011)
  axle(...B,-.034,.034,.0152,black)
  // Offset reservoir, compression dial and bleed cap.
  const h=-.044
  seg(.135,.209,.0168,black,.0168,h);seg(.133,.141,.0174,gun,.0174,h)
  seg(.132,.134,.014,mat,.015,h);seg(.195,.218,.0184,gun,.018,h)
  pipe(point(.203,h),point(.205,0),.0135,black,.016,24)
  seg(.216,.223,.0123,blue,.013,h);seg(.222,.225,.009,black,.009,h)
  for(let k=0;k<12;k++){
   const off=h+.0125*sin(k*tau/12),z=.0125*cos(k*tau/12)
   pipe(point(.216,off,z),point(.222,off,z),.0013,blue,.0013,6)
  }
  const [x,y]=point(.153)
  axle(x,y,.026,.034,.0058,gun,16)
  axle(x,y,.033,.035,.0044,black,10)
 })
 option(barrel,[2],()=>{
  // Slim piggyback shock core fits inside the enduro coil.
  seg(.1,.211,.0195,gun,.021);seg(.094,.102,.021,black)
  for(let i=0;i<8;i++)seg(.178+i*.004,.18+i*.004,.0217,black)
  seg(.212,.222,.038,black,.037);seg(.221,.227,.034,gold,.03)
  seg(.225,shockLength,.0185,mat,.013)
  axle(...B,-.034,.034,.016,black)
  for(const s of [-1,1]){
   const [x,y]=point(.237)
   axle(x,y,.012*s,.025*s,.0078,gun)
   axle(x,y,.025*s,.03*s,.0067,s>0?blue:gold,12)
  }
 })
 option(shaft,[2],()=>{
  seg(.044,.052,.025,black,.037);seg(.052,.057,.037,gun)
 })
}
function setAxis(o,p,x,y,t){
 o.rotation.z=t
 o.position.set(x-p[0]*cos(t)+p[1]*sin(t),y-p[0]*sin(t)-p[1]*cos(t),0)
}
export function linkage(bike,rear,option){
 function group(name){
  const g=new T.Group()
  g.name=name;bike.add(g);return g
 }
 const arm=group('swing'),upper=group('stay'),lever=group('rocker'),barrel=group('barrel'),shaft=group('shaft')
 arm.add(rear)
 swingArm();drive(arm);flush(bike)
 upperStay();flush(upper)
 rocker();flush(lever)
 damper(barrel,shaft,option)
 option(arm,[2],()=>{
  const rail=sections([[-.271,.323,.012,.012,.068],[-.26,.292,.017,.014,.068],[-.204,.265,.018,.014,.068],[-.142,.279,.018,.014,.068],[-.114,.318,.011,.014,.068]])
  add(rail.tube(20,4),mat)
  for(const [x,y] of [[-.254,.287],[-.145,.278]]){
   axle(x,y,.046,.0758,.005,gun,20)
   axle(x,y,.0758,.0763,.003,black,6)
  }
 })
 const coil=new T.CatmullRomCurve3(Array.from({length:265},(_,i)=>{
  const u=i/264,a=u*tau*11
  return v(.053+.166*u,.034*cos(a),.034*sin(a))
 }))
 const spring=new T.Mesh(new T.TubeGeometry(coil,286,.0044,10,false),surface(0xd18039,.78,.24))
 bike.add(spring);spring.visible=false
 const state={},coilDirection=new T.Vector3()
 function pose(travel,path){
  const a=solve(travel,state)
  setAxis(arm,P,...P,a.swing)
  setAxis(upper,A,a.ax,a.ay,a.stay)
  setAxis(lever,O,...O,a.rocker)
  setAxis(barrel,B,...B,a.shock)
  setAxis(shaft,E,a.ex,a.ey,a.shock)
  spring.position.set(a.ex,a.ey,0)
  spring.rotation.z=tilt+a.shock
  spring.scale.x=1-a.stroke/.166
  spring.position.addScaledVector(coilDirection.set(cos(spring.rotation.z),sin(spring.rotation.z),0),.053*(1-spring.scale.x))
  rear.rotation.z=-path/.358-a.swing
 }
 pose(0,0)
 return {spring,pose,state}
}
