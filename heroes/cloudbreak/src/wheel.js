import * as T from 'three'
import {pi,tau,sin,cos,v,mat,dark,black,gun,steel,silver,alloy,rubber,add,pipe,axle,ring,box,cable} from './parts'
import {tire} from './tire'
import {finish} from './finishes'

// Form the ventilated band separately from the six-arm anodised carrier.
// The outer edge, worn track, rivets and backing spider occupy different
// planes. Slots, scallops and windows are true openings on either face.
const track=new T.MeshStandardMaterial({color:new T.Color(.47,.485,.50),metalness:1,roughness:.345})
finish(track,'track')
function disc(x,y,r){
 const at=(a,d)=>new T.Vector2(d*cos(a),d*sin(a))
 const outer=[],cut=[],arms=[],gaps=[]
 for(let j=0;j<6;j++){
  const a=j*pi/3
  for(let i=0;i<4;i++){
   const u=a+pi/12*i
   for(let k=0;k<6;k++)outer.push(at(u+k*pi/72,r-.00125*(.5-.5*cos(k*pi/3))))
   const A=at(u+.038,r-.0095),B=at(u+.12,r-.0055)
   const axis=Math.atan2(B.y-A.y,B.x-A.x),slot=[]
   for(const [p,t] of [[A,axis+.5*pi],[B,axis-.5*pi]])for(let k=0;k<=4;k++)
    slot.push(p.clone().add(at(t+k*pi/4,.00205)))
   cut.push(new T.Path(slot))
   const p=at(u+.19,r-.01),hole=new T.Path()
   hole.absarc(p.x,p.y,.0023,0,tau,true);cut.push(hole)
  }
  for(const [a0,d] of [[.0,20],[.1,22],[.18,13.8],[.31,13.8],[.42,14.3],[.56,14.4],[.68,14.3],[.81,14],[.96,13.8],[1.0,18]])
   arms.push(at(a+a0,r-.001*d))
  const window=[[.24,.026],[.30,.024],[.56,.025],[.85,.057],[.89,r-.023],[.85,r-.019],[.65,r-.02],[.39,r-.022],[.297,r-.028],[.254,.046]]
  gaps.push(new T.Path(window.map(([angle,d])=>at(a+angle,d))))
 }
 const circle=(R,n)=>new T.Path(Array.from({length:n},(_,j)=>at(tau*j/n,R)))
 function part(outline,holes,z,thickness,m){
  const s=new T.Shape(outline);s.holes.push(...holes)
  add(new T.ExtrudeGeometry(s,{depth:thickness,curveSegments:4,bevelEnabled:false}).translate(x,y,z),m)
 }
 part(outer,[new T.Path(arms),...cut],-.0501,.002,track)
 part(arms,[circle(.014,32),...gaps],-.0494,.0028,gun)
 ring(x,y,-.0502,r-.0132,.00032,steel,96,4)
 ring(x,y,-.0494,.02,.00075,gun,40,4)
 for(let j=0;j<6;j++){
  const a=j*pi/3
  const bolt=at(a+.1,.019)
  axle(x+bolt.x,y+bolt.y,-.047,-.052,.00425,black,12)
  axle(x+bolt.x,y+bolt.y,-.052,-.0526,.00215,silver,6)
  axle(x+bolt.x,y+bolt.y,-.0526,-.0529,.0014,dark,6)
  const rivet=at(a+.092,r-.0184)
  axle(x+rivet.x,y+rivet.y,-.051,-.046,.00465,alloy,12)
  axle(x+rivet.x,y+rivet.y,-.05115,-.04585,.00263,black,12)
 }
}
function hub(x,y,front){
 axle(x,y,-.023,.023,.0165,mat,28)
 for(const s of [-1,1]){
  const edge=s>0&&!front?.026:.032
  axle(x,y,.017*s,(edge-.004)*s,.0165,black,28)
  axle(x,y,(edge-.004)*s,(edge-.0015)*s,.026,gun,32)
  axle(x,y,(edge-.0025)*s,(edge+.002)*s,.029,black,40)
  ring(x,y,(edge+.002)*s,.0235,.00078,gun,40,4)
  axle(x,y,(edge+.002)*s,.041*s,.0155,mat,24)
  axle(x,y,.041*s,.054*s,.0136,gun,24)
  axle(x,y,.054*s,.067*s,.0104,alloy,24)
 }
 axle(x,y,-.038,-.047,.0225,gun,32)
 axle(x,y,-.047,-.054,.0138,black,24)
 axle(x,y,-.054,-.056,.014,steel,24)
 // The spoke bend meets a small flange eyelet, with thicker ends at the
 // nipple and a short hex collar. Shift the pattern to clear the valve.
 for(let i=0;i<32;i++){
  const s=i%2?1:-1,t=(i+.5)*tau/32,q=t+(i%4>=2?.94:-.94)
  const z=s>0&&!front?.026:.032
  const A=v(x+.024*cos(q),y+.024*sin(q),s*z),B=v(x+(y-.087)*cos(t),y+(y-.087)*sin(t),s*.0035)
  pipe(A.toArray(),B.toArray(),.00102,gun,.00094,6)
  const end=f=>B.clone().lerp(A,f).toArray()
  pipe(end(0),end(.012),.00275,gun,.0024,8)
  pipe(end(.012),end(.047),.00235,black,.0017,6)
  pipe(end(.045),end(.058),.0017,alloy,.00118,6)
  axle(A.x,A.y,A.z-.0032,A.z+.0032,.00228,gun,8)
 }
 const below=(a,b,r,m,k=12)=>pipe([x,.088+a,0],[x,.088+b,0],r,m,r,k)
 below(-.003,.004,.0051,rubber);below(.004,.007,.0049,gun,6)
 below(.006,.027,.00275,mat);below(.024,.026,.0033,alloy)
 below(.026,.033,.00348,black);below(.033,.034,.00267,gun)
}
export function wheel(x,R,front){
 tire(x,R,front)
 hub(x,R,front)
 disc(x,R,front?.1015:.100)
}
export function rearBrake(){
 // Rear brake mount sits between the two stays, over the braking band.
 const at=(x,y,z)=>[-.63+.4*x-.9165*y,.358+.9165*x+.4*y,z]
 const pad=(x,y,z,w,h,d,m,r)=>box(...at(x,y,z),w,h,d,m,r,1.159)
 pad(.095,0,-.051,.036,.069,.032,mat,.008)
 pad(.093,0,-.068,.032,.062,.011,black,.004)
 pad(.084,-.014,-.066,.024,.044,.022,gun,.004)
 for(const u of [-.016,.016]){
  const p=at(.095,u,0)
  axle(p[0],p[1],-.068,-.077,.0118,gun,20)
  axle(p[0],p[1],-.077,-.0788,.0053,silver,12)
  axle(p[0],p[1],-.0788,-.0791,.003,black,6)
 }
 for(let j=-3;j<=3;j++)pad(.113,j*.0043,-.055,.015,.002,.022,gun,.0007)
 const a=at(.085,-.024,-.055)
 pipe([-.565,.405,-.065],a,.007,black,.009)
 pipe([-.606,.386,-.066],at(.089,.019,-.066),.008,black,.006)
 const start=at(.111,-.022,-.061)
 cable([start,[-.503,.458,-.065],[-.46,.47,-.058],[-.408,.5,-.057],[-.354,.527,-.056]],.0026,rubber)
 pipe(start,[-.543,.451,-.062],.0054,gun,.0043,12)
 pipe([-.355,.527,-.057],[-.341,.535,-.055],.0042,black,.0056,12)
}
