import * as T from 'three'
import {v,surface,mat,dark,black,gun,silver,paint,decal,alloy,add,pipe,axle,box,cable,cap,label,flush} from './parts'

import {saddle} from './saddle'
import {motor} from './motor'
import {sections} from './section'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function head(){
 const v0=v(.39,.808,0),v1=v(.333,.938,0)
 const point=t=>v0.clone().lerp(v1,t)
 // One wall with tangents running through both headset fillets. Closed
 // internal faces between stacked cylinders used to darken every join.
 const length=v1.distanceTo(v0)
 const section=[[0,.0418],[.005,.0437],[.016,.0456],[.03,.046],
  [.058,.04595],[.102,.04535],[.17,.044],[.42,.041],[.72,.04],
  [.939,.03766],[.97,.03747],[.983,.03719],[.995,.0363],[1,.035]]
 const profile=new T.CatmullRomCurve3(section.map(([t,r])=>v(r,t*length,0)))
 const rim=[new T.Vector2(.016,0),new T.Vector2(.04145,0)]
 for(let i=0;i<=3*(section.length-1);i++){
  const {x,y}=profile.getPoint(i/(3*(section.length-1)))
  rim.push(new T.Vector2(x,y))
 }
 rim.push(new T.Vector2(.0347,length),new T.Vector2(.016,length))
 const casting=new T.LatheGeometry(rim,56)
 casting.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),v1.clone().sub(v0).normalize()))
 add(casting.translate(...v0.toArray()),paint)
 // Slim relief on the front of the casting, on its actual curved face.
 const axis=v1.clone().sub(v0).normalize(),out=v(axis.y,-axis.x,0)
 const crest=(at,z,r=.0418)=>point(at).addScaledVector(out,Math.sqrt(r*r-z*z)).add(v(0,0,z))
 for(let j=-1;j<=1;j++){
  const line=[]
  for(let i=0;i<=8;i++){
   const t=i/8
   line.push(crest(.397+t*.218,j*.007+.010*(t-.5),.0415-.0013*t).toArray())
  }
  cable(line,.00235,black,10,6)
 }
}
function panel(top){
 const {pos,normal,height}=top.at(.184)
 const xAxis=v(normal.y,-normal.x,0)
 const angle=Math.atan2(xAxis.y,xAxis.x)
 function p(x,y,z){return pos.clone().addScaledVector(xAxis,x).addScaledVector(normal,height+y).add(v(0,0,z)).toArray()}
 const glass=surface(0x101315,.24,.155)
 box(...p(0,-.003,0),.098,.011,.038,mat,.005,angle)
 box(...p(0,.0023,0),.091,.0045,.033,gun,.0021,angle)
 box(...p(0,.0038,0),.087,.003,.031,glass,.0014,angle)
 const screen=new T.MeshBasicMaterial({map:label(512,144,c=>{
  c.fillStyle='#101517';c.fillRect(0,0,512,144)
  c.fillStyle='#fff8ea';c.font='800 87px Archivo, Arial';c.fillText('84',30,106)
  c.font='700 48px Archivo, Arial';c.fillText('%',147,104)
  for(let i=0;i<5;i++){
   c.fillStyle=i<4?'#ade0ac':'#445251';c.fillRect(227+i*50,36,35,72)
  }
 }),toneMapped:false})
 add(new T.PlaneGeometry(.054,.016).rotateX(-Math.PI/2).rotateZ(angle).translate(...p(.009,.0054,0)),screen)
 pipe(p(-.032,.0051,0),p(-.032,.006,0),.0083,gun,.0081,24)
 pipe(p(-.032,.006,0),p(-.032,.0064,0),.0066,black,.0066,24)
 for(const s of [-1,1])pipe(p(-.032,.0063,0),p(-.032+.003*s,.00645,.0025*s),.00055,silver,.00055,8)
}
// The tube profiles share the steer axis, saddle and linkage points.
// Additional battery capacity goes above the belly to preserve fork travel.
const lower=[
 [[-.25,.326,.018,.078],[-.204,.344,.114,.101],[-.149,.37,.139,.101],[-.086,.416,.126,.096],[.078,.564,.089,.079],[.262,.739,.087,.076],[.318,.793,.089,.08],[.345,.831,.081,.076],[.352,.857,.066,.066],[.348,.88,.035,.052]],
 [[-.25,.326,.018,.078],[-.204,.344,.114,.101],[-.149,.37,.14,.101],[-.086,.416,.134,.096],[.115,.601,.117,.094],[.272,.753,.104,.094],[.314,.794,.099,.091],[.34,.823,.094,.081],[.353,.844,.071,.067],[.362,.858,.046,.055]],
 [[-.25,.326,.018,.078],[-.204,.344,.114,.101],[-.149,.37,.14,.101],[-.086,.416,.134,.096],[.046,.547,.141,.105],[.115,.613,.143,.106],[.251,.742,.126,.102],[.292,.782,.11,.093],[.327,.815,.099,.088],[.344,.835,.086,.08],[.356,.85,.064,.069],[.362,.857,.045,.053]]
]
const upper=[
 [[-.28,.665,.022,.042],[-.259,.671,.043,.05],[-.225,.682,.036,.046],[-.125,.721,.034,.048],[.119,.819,.036,.05],[.257,.874,.044,.06],[.315,.893,.056,.066],[.34,.897,.057,.063],[.351,.897,.022,.039]],
 [[-.298,.689,.018,.04],[-.278,.699,.057,.054],[-.241,.704,.049,.056],[-.165,.726,.046,.058],[.12,.846,.046,.066],[.256,.896,.059,.071],[.309,.901,.071,.074],[.337,.9,.072,.07],[.355,.898,.016,.041]],
 [[-.314,.705,.015,.04],[-.29,.722,.048,.054],[-.246,.742,.057,.061],[-.162,.77,.053,.062],[.027,.838,.049,.068],[.206,.89,.065,.075],[.28,.9,.071,.078],[.338,.899,.069,.07],[.357,.895,.023,.039]]
]
function extra(i,top,down){
 if(i===0){
  // A compact thumb button and LEDs replace the larger glass display.
  const {pos,normal,height}=top.at(.19),theta=Math.atan2(-normal.x,normal.y)
  const pad=pos.addScaledVector(normal,height-.0016)
  box(...pad.toArray(),.067,.009,.029,mat,.004,theta)
  pipe(pad.clone().addScaledVector(normal,.003).toArray(),pad.clone().addScaledVector(normal,.006).toArray(),.0088,gun,.0081,24)
  for(let j=0;j<3;j++){
   const p=pad.clone().addScaledVector(normal,.0045).add(v(normal.y,-normal.x,0).multiplyScalar(.015+.005*j))
   box(...p.toArray(),.002,.001,.013,j<2?silver:gun,0,theta)
  }
  // Short fillets around the alloy junctions.
  for(const s of [-1,1]){
   const weld=Array.from({length:13},(_,i)=>top.skin(-.247-.007*i/12,-.014+.028*i/12,s,.0009).toArray())
   cable(weld,.0016,paint,14,6)
  }
 }else{
  panel(top)
 }
 if(i===2){
  // A broad seat-tube brace and a second rail stiffen the upper frame.
  const brace=sections([[-.286,.62,.018,.046],[-.267,.64,.048,.064],[-.232,.695,.039,.063],[-.177,.751,.043,.061],[-.137,.78,.038,.057]],.63)
  add(brace.tube(28,5),paint)
  for(const s of [-1,1]){
   const ribbon=Array.from({length:28},(_,j)=>{
    const x=-.066+.308*j/27
    return down.skin(x,-down.at(x).height*.61,s,.00034).toArray()
   })
   cable(ribbon,.0012,gun,28,5)
   for(let k=0;k<3;k++){
    const x=-.224+.009*k
    add(brace.graphic(x-.002,x+.002,.014,s,.95,4,6),black)
   }
  }
 }
}
export function chassis(bike,option){
 const seat=sections([[-.251,.352,.008,.069],[-.223,.373,.075,.092],[-.222,.454,.080,.086],[-.262,.586,.058,.076],[-.282,.67,.068,.067],[-.302,.746,.05,.052],[-.311,.776,.042,.042],[-.315,.788,.037,.038]],.658)
 add(seat.tube(),paint);head()
 // Forward anchor between the two trunnion faces.
 for(const sign of [-1,1]){
  const bridge=sections([
   [.048,.698,.009,.008,.024*sign],
   [.054,.693,.032,.014,.024*sign],
   [.066,.683,.041,.016,.024*sign],
   [.087,.658,.044,.02,.023*sign],
   [.107,.64,.058,.026,.021*sign],
   [.136,.617,.065,.03,.018*sign],
   [.15,.606,.038,.023,.016*sign]
  ],.71)
  add(bridge.tube(24,4),paint)
 }
 cap(.063,.686,.033,.011)
 saddle()
 for(const s of [-1,1]){
  for(const [x,y,z] of [[-.225,.451,.043],[-.233,.489,.042]]){
   axle(x,y,(z-.004)*s,(z+.0015)*s,.0064,black,20)
   axle(x,y,(z+.0015)*s,(z+.0025)*s,.00455,gun,16)
   axle(x,y,(z+.0025)*s,(z+.00295)*s,.00275,dark,6)
  }
 }
 flush(bike)
 // down tube type
 decal.map=label(2048,256,c=>{
  c.fillStyle='white';c.translate(1024,210);c.transform(1,0,-.14,1,0,0)
  c.font='800 210px Archivo, Arial'; c.textAlign='center'
  c.scale(1965/c.measureText('CLOUDBREAK').width,1);c.fillText('CLOUDBREAK',0,0)
 })
 const badges=[]
 for(const i of [0,1,2])option(bike,[i],()=>{
  const down=sections(lower[i],i===0?.69:i===2?.472:.54)
  const top=sections(upper[i],i===0?.76:.54)
  add(down.tube(36,6),paint)
  add(top.tube(36,6),paint)
  extra(i,top,down);motor(down)
  for(const s of [-1,1]){
   add(down.graphic(.006,.26,i===0?.02:.024,s,0,30,10),decal)
   for(let j=0;j<3;j++){
    const x=.281-.015*j
    add(top.graphic(x-.0045,x+.0045,i===0?.013:.018,s,.613,3,7),black)
   }
  }
  badges.push(mergeGeometries([-1,1].map(s=>top.graphic(-.014,.109,i===0?.0084:.0099,s,0,17,4))))
 })
 return badges
}
