import {tagLink,remember} from './footwork'
import {finish,tread} from './finishes'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos, v=(...a)=>new T.Vector3(...a)
const surface=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness})
const rubber=surface(0x1c1c1e,0,.68),lug=surface(0x2d2b29,0,.71)
const mat=surface(0x191c1e,.34,.35),dark=surface(0x0d0f10,.25,.3),black=surface(0x222528,.59,.29)
const gun=surface(0x444346,.65,.31),steel=surface(0xc9cbd1,1,.275),silver=surface(0xbbbfc3,.98,.30)
const gold=surface(0xc98b39,.94,.22),blue=surface(0x1975b4,.68,.31)
const paint=new T.MeshPhysicalMaterial({color:0xf0641a,metalness:.43,roughness:.295,clearcoat:.68,clearcoatRoughness:.22})
const decal=new T.MeshStandardMaterial({color:0x191715,roughness:.4,transparent:true,depthWrite:false,alphaTest:.024,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1})
const alloy=surface(0xb9b7af,.78,.31)
finish(paint,'enamel')
finish(gold,'stanchion')
for(const m of [steel,silver,alloy,gun,black])finish(m,'alloy')
for(const m of [mat,rubber])finish(m,'casing')
finish(lug,'lug')
steel.color.setRGB(.56,.57,.58)
silver.metalness=1;alloy.metalness=.95
const pooled=new Map(),up=v(0,1,0)
// Preserve part boundaries across material batching for movable fittings.
const slides=new WeakSet(),ranges=new WeakMap()
let sliding=false
export function markSlider(value){sliding=value}
export function sliderRanges(geometry){return ranges.get(geometry)}
function add(g,m){
 if(!pooled.has(m))pooled.set(m,[])
 const item=g.index?g.toNonIndexed():g
 if(sliding)slides.add(item)
 tagLink(item)
 pooled.get(m).push(item)
}
function pipe(a,b,r,m=mat,r2=r,n=20){
 const A=v(...a),B=v(...b),dir=B.clone().sub(A)
 const g=new T.CylinderGeometry(r2,r,dir.length(),n)
 g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 add(g.translate(...A.lerp(B,.5).toArray()),m)
}
function axle(x,y,z0,z1,r,m,n=32){pipe([x,y,z0],[x,y,z1],r,m,r,n)}
function ring(x,y,z,r,w,m,n=72,k=8){
 add(new T.TorusGeometry(r,w,k,n).translate(x,y,z),m)
}
function ball(x,y,z,w,h,d,m,rot=0){
 add(new T.SphereGeometry(1,24,14).scale(w,h,d).rotateZ(rot).translate(x,y,z),m)
}
function box(x,y,z,w,h,d,m,r=.002,rz=0,rx=0,ry=0){
 let g=m===lug?tread().scale(w,h,d):r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)
 add(g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z),m)
}
function cable(points,r,m=dark,n=20,k=8){
 const cv=new T.CatmullRomCurve3(points.map(p=>v(...p)))
 add(new T.TubeGeometry(cv,n,r,k,false),m)
}
// Turned flange and a broached socket. Each band is a real shoulder,
// with a flat hexagonal well behind the small bare-metal chamfer.
function cap(x,y,z,r=.016){
 const n=36,phase=(x+y)*9
 function loop(rad,h,hex=false){
  return Array.from({length:n},(_,j)=>{
   const k=j%6,d=hex?rad*cos(pi/6)/cos((k-3)*pi/18):rad,a=j*tau/n+phase
   return [d*cos(a),d*sin(a),h]
  })
 }
 const bands=[loop(.75*r,.0034),loop(.75*r,.0052),loop(.682*r,.0062),
  loop(.386*r,.0062,true),loop(.314*r,.00565,true),loop(.314*r,.00412,true)]
 for(const s of [-1,1]){
  axle(x,y,z*s,(z+.004)*s,r,gun,36)
  ring(x,y,(z+.00392)*s,r*.87,.00068,alloy,36,6)
  for(let k=0;k<bands.length-1;k++){
   const a=bands[k],b=bands[k+1],p=[],uv=[]
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    for(const q of [a[i],a[j],b[j],a[i],b[j],b[i]]){
     p.push(...q);uv.push(q[0],q[1])
    }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.computeVertexNormals()
   if(s<0)g.rotateY(pi)
   add(g.translate(x,y,s*z),[black,gun,black,silver,gun][k])
  }
  axle(x,y,(z+.004)*s,(z+.00418)*s,r*.355,dark,18)
 }
}
function label(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const ctx=c.getContext('2d');draw(ctx)
 let t=new T.CanvasTexture(c);t.anisotropy=8;t.colorSpace=T.SRGBColorSpace
 return t
}
function flush(target){
 for(let [m,gs] of pooled){
  const g=mergeGeometries(gs),o=new T.Mesh(g,m)
  o.castShadow=!m.transparent;o.receiveShadow=!m.transparent;target.add(o)
  let cursor=0,list
  for(const part of gs){
   const length=part.attributes.position.array.length
   remember(g,part,cursor/3,length/3)
   if(slides.has(part)){
    list??=[]
    list.push({start:cursor,rest:part.attributes.position.array.slice()})
   }
   cursor+=length
   part.dispose()
  }
  if(list)ranges.set(g,list)
 }
 pooled.clear()
}

export {pi,tau,sin,cos,v,surface,rubber,lug,mat,dark,black,gun,steel,silver,gold,blue,paint,decal,alloy,add,pipe,axle,ring,ball,box,cable,cap,label,flush}
