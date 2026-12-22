import {jumpBed,jumpLine,loft} from './flight.js'
import {understory} from './verge.js'
import {shale,stoneSurface} from './stone.js'
import {earth,soilRelief} from './earth.js'
import {stoneBed} from './stone-bed.js'
import {wetGround,waterClock,waterLoad,puddle} from './water.js'
import {nursery} from './pine.js'
import {loam,tread} from './loam.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {PI,sin,cos,atan2,exp,abs,sqrt,pow,min,max,floor}=Math,TAU=2*PI
const block=12,L=168,k=TAU/L,grade=.335
const clamp=T.MathUtils.clamp,mod=T.MathUtils.euclideanModulo
const bell=(x,m,r)=>exp(-(((x-m)/r)**2))
export const loop=x=>x-168*floor(x/168)
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export const air=x=>loft(loop(x))
const winding=x=>2.14*bell(loop(x),50.9,4.47)+1.83*sin(4*k*x-.88)+.48*sin(8*k*x+1.4)+.135*sin(14*k*x-1.9)
const gapLine=jumpLine(winding)
export const line=x=>gapLine(loop(x))
const yaw=x=>(line(x+.24)-line(x-.24))/.48
const turn=x=>(yaw(x+.5)-yaw(x-.5))
// Ease through the last few degrees of lean. A hard clamp here used to
// abruptly stop the head's lateral velocity even on a smooth curve.
export function bankAt(x){
 const v=turn(x)*4.45,q=abs(v),knee=.228,end=.402
 const extra=-.223*bell(loop(x),51,3.2)-.211*air(x)**2
 if(q<=knee)return v+extra
 if(q>=end)return extra+Math.sign(v)*.315
 return extra+Math.sign(v)*(.315-(end-q)**2/(2*(end-knee)))
}
export function trailPressure(x){
 const at=loop(x)
 const merge=ease(at,95,99)*(1-ease(at,113,117))
 const land=bell(at,110.74,.71)
 const p=.255*(1-ease(at,100.18,102.45))+.441*bell(at,100.35,1.08)+.07+.74*land+.205*ease(at,110.65,113.04)
 const q=.28+waterLoad(x+.594)+3.4*(track(x+.68)+track(x-.68)-2*track(x))+.12*sin(67*k*x)
 const u=q+(p-q)*merge
 const h=.058
 if(u<h)return u<=-h?0:(u+h)**2/(4*h)
 return u>1-h?u>=1+h?1:1-(1+h-u)**2/(4*h):u
}
function steps(a,r){return atan2(r*sin(a),1-r*cos(a))}
function base(x){
 const a=x*k
 return -grade*x+.61*sin(3*a+1.17)+.225*cos(8*a+.19)+.068*sin(23*a-.54)-.173*steps(9*a-.89,.785)-.071*steps(22*a+.42,.74)+.015*sin(72*a+.32)*cos(26*a)+.004*sin(154*a)
}
const flightSurface=jumpBed(base)
// A shallow bowl through the corner. A matched pair of dirt lips on the far ridge.
export function track(x){
 const u=loop(x),v=base(x),shift=-grade*(x-u)
 if(u>44&&u<58){
   const dx=u-51
   return v+(base(51)+shift-v)*(1-ease(abs(dx),2.71,6.99))
 }
 if(u>94&&u<120)return flightSurface(u)+shift
 return v
}
export function rolling(x){
 const u=loop(x)
 return u>94&&u<120?flightSurface(u,true)-grade*(x-u):track(x)
}
export const clearing=x=>max(bell(loop(x),106,16),exp(-((1-cos(x*k)) * 15)),.66*bell(loop(x),49,10))
function light(x,d){return .64+.36*sin(x*1.07+d*.81+.6*sin(3*x+d*1.6))*cos(.29*x-d*1.2)}
function profile(x,d,h,b){
 const u=abs(d),lip=max(0,u-.48),side=d>0?1:-1
 const a=k*x
 const granular=.043*sin(a*187+d*12)*cos(a*348+d*.9)+.061*sin(a*86-d*5)*cos(a*51+d*6)+.08*sin(a*22+d*3)
 const station=loop(x)
 const sw=ease(station,76,94)*(1-ease(station,123,143))
 const ledge=ease(station,92,98)*(1-ease(station,121,128))
 const bank=d<0?-.62+.73*sw-.29*ledge:.13-.83*sw
 const bowl=(1-ease(abs(station-51),2.7,3.79))*(1-ease(u,1.18,1.59))
 const water=max(bowl,.67*puddle(x,d))
 const undulation=(.061*min(lip,1.2)*cos(a*40+d)+.01*sin(d*19)*sin(a*58)*min(1,u*4))*(1-ease(u,.75,1.91))
 const ridge=soilRelief(x,d,h,b,lip,bank,granular)+undulation
 const vistas=max(1-ease(1-cos(a),.032,.147),ease(station,142,151))
 const approach=ease(station,32,39)*(1-ease(station,57,66))
 const clear=d>0?max(vistas,approach):ledge
 const cutoff=.249*(1.21-u)+granular*.18
 const delta=ridge-cutoff
 const bench=(.5*(delta+sqrt(delta*delta+.029)))*clear*ease(u,.64,1.73)*(1-ease(u,5.23,12.76))
 return h+(1-water)*(ridge-bench)
}
export function height(x,d){return profile(x,d,track(x),-.98*turn(x))}
function random(seed){let z=seed;return ()=>{z=Math.imul(z,1664525)+1013904223|0;return(z>>>0)/4294967296}}
function noise(n,N,r){
 const a=Float32Array.from({length:n*n},()=>r()-.5),f=n/N
 return (i,j)=>{
  const x=i*f,y=j*f,ix=floor(x),iy=floor(y)
  let p=x-ix,q=y-iy;p=p*p*(3-2*p);q=q*q*(3-2*q)
  const b=(ix+1)%n,c=((iy+1)%n)*n,t=iy*n
  return (1-q)*(a[t+ix]*(1-p)+a[t+b]*p)+q*(a[c+ix]*(1-p)+a[c+b]*p)
 }
}
// A periodic mineral texture with separate grit, aggregate and fracture scales.
function dirt(){
 const N=512,r=random(614),a=new Uint8Array(N*N*4),layers=[4,10,19,44,91,180].map(n=>noise(n,N,r))
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=4*(y*N+x)
  let v=167+(r()-.5)*67
  for(let j=0;j<6;j++)v+=layers[j](x,y)*[55,42,51,50,62,80][j]
  const t=abs(layers[1](x,y)+.26*layers[3](x,y))
  v=clamp(v-(t<.015?52:0),35,255)
  a[i]=v;a[i+1]=v;a[i+2]=v;a[i+3]=255
 }
 const map=new T.DataTexture(a,N,N);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true
 return map
}
function bed(parent,start,surface,r){
 const verts=[],colors=[],uv=[],path=[],idx=[],rows=150,side=[0,.08,.16,.25,.34,.43,.52,.61,.7,.8,.91,1.02,1.16,1.31,1.49,1.7,1.94,2.22,2.56,2.96,3.4,4,4.75,5.65,6.67,8,10,13,17,22,30,42,59]
 const offsets=side.slice(1).reverse().map(x=>-x).concat(side),n=offsets.length
 const c=new T.Color(),dirt=new T.Color(0x695142),dry=new T.Color(0x886445),humus=new T.Color(0x3a3122),lichen=new T.Color(0x566034),moss=new T.Color(0x243c24),straw=new T.Color(0x766039)
 for(let i=0;i<=rows;i++){
  const x=start+block*i/rows,h=track(x),z=line(x),b=-.98*turn(x)
  for(let j=0;j<n;j++){
   const D=offsets[j],d=D+(i&&i<rows?(r()-.5)*min(.076,abs(D)*.1):0),u=abs(d)
   const y=profile(x,d,h,b)
   verts.push(x,y,z+d);uv.push(x/1.2,(z+d)/1.2);path.push(x,d)
   const a=x*k
   const width=.675+.13*sin(40*a)+.119*cos(14*a)+.14*sin(22*a+d*5)+.081*cos(a*107+d*8)
   const verge=clamp((u-width)*2.6+.25,0,1),center=exp(-d*d*11)
   const tuft=earth(x,d,1)+.6*earth(x,d,3)+.33*earth(x,d,8)
   const macro=earth(x,d,.25)+.56*earth(x,d,.5)
   const patch=ease(tuft+.51*macro,-.32,.29)
   c.copy(dirt).lerp(dry,center*.28+.17).lerp(humus,verge)
   c.lerp(moss,verge*(.25+.71*patch))
   c.lerp(lichen,verge*ease(tuft+.33*macro,-.16,.52))
   c.lerp(straw,.78*verge*ease(macro-tuft,.15,.72))
   // Keep the PRNG sequence unchanged at block edges. The two mesh
   // sections share vertex colours and metric UVs across their join.
   const salt=r()
   const rut=.921+.094*sin(27*d+sin(43*a+.4))+.036*sin(17*d+sin(80*a))
   const mix=i===0||i===rows?.5:salt
   const needles=.34*verge+.16
   const shade=.74+.29*sin(a*29+d*.81+.6*sin(80*a+d*1.6))*cos(8*a-d*1.2)
   c.multiplyScalar((.754+mix*.46)*shade*(1+(rut-1)*(1-verge))*(1+needles*macro+.32*tuft))
   colors.push(c.r,c.g,c.b)
   if(i&&j){const b=i*n+j;idx.push(b-n-1,b-n,b,b,b-1,b-n-1)}
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,data,stride] of [['position',verts,3],['uv',uv,2],['pathCoord',path,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,stride))
 g.setIndex(idx);g.computeVertexNormals()
 const o=new T.Mesh(g,surface);o.receiveShadow=true;parent.add(o)
}
function scatter(parent,start,geo,material,r,contact){
 const model=new T.Object3D(),col=new T.Color(),packs=[[],[]],chips=[]
 const stoneAxis=new T.Vector3(0,0,1)
 const roots=[],ao=[],shade=[]
 function shadow(x,z,R){
  if(R<.075)return
  const base=ao.length/3
  for(let j=0;j<9;j++){
   let a=(j-1)*PI*.25
   const xx=x+(j?cos(a)*R*1.36:0),d=z+(j?sin(a)*R:0),l=j?1:.26
   ao.push(xx,height(xx,d)+.013,line(xx)+d);shade.push(l,l,l)
  }
 }
 function rock(x,d,R,wide=1,flat=1){
  // Leave a shoulder of bedrock visible, even on the highest banks.
  // Seat large stones in the slope instead of standing them on a corner.
  if(abs(x-51)<2.12&&abs(d)<1.12)return
  const ledge=R>.15&&d>0&&d<2.78
  const bank=height(x,d)-track(x)
  const exposed=ledge?T.MathUtils.smoothstep(bank,.14,.42):0
  if(ledge)d+=exposed*R*.34
  const y=height(x,d)
  model.position.set(x,y-R*.19,line(x)+d);model.scale.set(R*(1+r()*.66)*wide,R*(.63+r()*.65)*flat,R*(.86+r()*.55))
  model.rotation.set(r()*.8-.42,r()*TAU,r()*.68-.6)
  if(ledge){
   const pitch=Math.atan((track(x+.48)-track(x-.48))/.96)
   const inset=1-T.MathUtils.smoothstep(d,.8,1.83)
   model.rotation.x*=.68
   model.rotation.z*=.43
   model.rotateOnWorldAxis(stoneAxis,pitch*.81)
   model.position.y-=R*(.101*inset+.192*exposed)
  }
  model.updateMatrix()
  col.set([0x89796b,0xb3a18d,0x7e756d,0xa39d91,0x645447][floor(r()*5)])
  col.multiplyScalar((.84+r()*.5)*light(x,d))
  // A clear shoulder on the inside of the runout. Bed large rocks deeper
  // near a low camera line and leave the central standing water clear.
  if(puddle(x,d)>.08||abs(x-51)<2.7&&abs(d)<1.18)return
  const runout=d<0?ease(x,88,96)*(1-ease(x,124,128)):max(1-ease(1-cos(x*k),.048,.132),ease(x,144,150),ease(x,36,41)*(1-ease(x,55,61)))
  const shallow=runout*(1-ease(abs(d),3.85,5.3))
  if(shallow>0&&R>.1){
   model.scale.y*=1-shallow*.59
   model.rotation.x*=1-.66*shallow
   model.rotation.z*=1-.42*shallow
   model.position.y-=shallow*(.134*R+.012)
   model.updateMatrix()
  }
  packs[R>.15?1:0].push([model.matrix.clone(),col.clone()])
  if(R>.15)shadow(x,d,R*1.38)
  else contact.stone(x,d,R)
 }
 for(let i=0;i<740;i++){
  const x=start+block*r(),s=r()>.5?1:-1,d=s*(.075+2.05*r()**1.44),R=.012+(.021+min(.105,abs(d)*.092))*r()**3
  rock(x,d,R)
 }
 for(let i=0;i<56;i++){
  const x=start+block*r(),s=r()>.6?1:-1,R=.095+(s>0?.34:.57)*r()**2
  rock(x,s*(.77+R*1.42+r()*2.7),R,1,s>0?.56:.96)
 }
 for(let i=0;i<5;i++){
  const x=start+block*r(),s=r()>.34?1:-1
  rock(x,s*(.53+r()*.58),.17+r()*.25,1.3,.31)
 }
 // Keep the rock and root sequence independent from the new chips.
 // Clusters break up on the outside of turns. Use the same terrain height
 // function to seat each fragment, without perturbing the wheel line.
 const grit=random(1089+start*187),slope=new T.Vector3(),up=new T.Vector3(0,1,0)
 for(let group=0;group<138;group++){
  const side=grit()>.5?1:-1
  const pos=start+.09+(block-.18)*grit(),edge=side*(.064+grit()**1.2*.94)
  const n=2+grit()*10,flint=grit()
  const base=flint<.25?0xb9a58c:flint<.67?0x96816a:0x846b59
  for(let j=0;j<n;j++){
   const x=pos+(grit()-.5)*.174,d=edge+(grit()-.5)*.152
   const R=(.0039+grit()**2*(j?.012:.023))*(.57+.84*min(abs(d)*2,1))
   if(abs(x-51)<2.56&&abs(d)<1.21||puddle(x,d)>.11)continue
   const y=height(x,d),e=.016
   slope.set(height(x-e,d)-height(x+e,d),2*e,height(x,d-e)-height(x,d+e)).normalize()
   model.position.set(x,y-.091*R,line(x)+d)
   model.quaternion.setFromUnitVectors(up,slope)
   model.rotateY(grit()*PI*2);model.rotateX((grit()-.5)*.27)
   model.scale.set(R*(.81+.68*grit()),R*(.32+.39*grit()),R*(.55+.46*grit()))
   model.updateMatrix()
   col.set(base).multiplyScalar((.9+.93*grit())*light(x,d))
   chips.push([model.matrix.clone(),col.clone()])
  }
 }
 for(const [i,arr] of packs.entries()){
  const o=new T.InstancedMesh(geo[i],material,arr.length)
  arr.forEach(([m,c],j)=>{o.setMatrixAt(j,m);o.setColorAt(j,c)})
  o.receiveShadow=true;parent.add(o)
 }
 const near=new T.InstancedMesh(geo[5],material,chips.length)
 near.receiveShadow=true
 chips.forEach(([m,c],i)=>{near.setMatrixAt(i,m);near.setColorAt(i,c)})
 parent.add(near)
 // Tapered, broken roots protrude across the riding line.
 for(let i=0;i<4;i++){
  let x0=start+r()*block,s=i%2?-1:1,phase=r()*7
  if(abs(x0-50.55)<3.38)continue
  for(let j=0;j<2;j++){
   const pts=[]
   for(let k=0;k<=16;k++){
    let t=k/16,d=s*(1.5-t*(j?1.06:2.26)),x=x0+.53*t+.057*sin(12*t+phase)+.013*sin(36*t)+j*.7*t*t
    pts.push(new T.Vector3(x,height(x,d)-.029+.013*sin(t*9)-.087*puddle(x,d),line(x)+d))
   }
   const path=new T.CatmullRomCurve3(pts),tube=new T.TubeGeometry(path,36,j?.034:.045,9)
   const axis=new T.Vector3()
   const pos=tube.attributes.position
   for(let ix=0;ix<pos.count;ix++){
    const t=floor(ix/10)/36,b=ix%10*TAU/9,a=(1-.84*t*t)*(.95+.086*sin(5*b+2*t)+.063*sin(37*t+phase))
    path.getPointAt(t,axis)
    const v=new T.Vector3().fromBufferAttribute(pos,ix).lerp(axis,1-a)
    pos.setXYZ(ix,v.x,v.y,v.z)
    tube.attributes.uv.setXY(ix,t*.75,b*.113)
   }
   tube.computeVertexNormals()
   roots.push(tube)
  }
 }
 if(roots.length){const root=new T.Mesh(mergeGeometries(roots),geo[2]);root.receiveShadow=true;parent.add(root)}
 const growth=understory(start,r,random(4432+start),contact,height,line,light,clearing)
 function surface(pos,cols,mat,indices){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  if(indices)g.setIndex(indices)
  const obj=new T.Mesh(g,mat);parent.add(obj)
 }
 surface(growth.positions,growth.colors,geo[3],growth.index)
 const ix=[]
 for(let i=0;i<ao.length/3;i+=9)for(let j=0;j<8;j++)ix.push(i,i+j+1,i+(j+1)%8+1)
 surface(ao,shade,geo[4],ix)
}

// Draw an original subalpine fir, down to the outermost branchlets.
function forest(parent,start,pine,r){
 const batch=[],limbs=[],obj=new T.Object3D(),tint=new T.Color(),flex=[],anchors=[],rects=[],rnd=random(3411+start)
 for(let i=0;i<55;i++){
  const x=start+r()*block,open=clearing(x)
  const sign=i%2?1:-1
  const raw=(i<11?4.7+r()*4.6:8.7+r()*32)
  const reserve=sign<0&&x>85&&x<130||sign>0&&x>=37&&x<=60?6.5:4.1
  const d=sign*(raw+max(0,reserve+2.6-raw)*.98)
  const val=(sign===1)===(x>85&&x<134)
  if(val&&r()<open*.94)continue
  const frame=sign>0?ease(x,94,99)*(1-ease(x,114,119)):0
  const h=(i<11?10+r()*12:5+r()*15)*(1-(val?.53:.28)*open)*(1-frame*.78)
  obj.position.set(x,height(x,d)-.83,line(x)+d)
  obj.scale.set(h*(.29+.15*r()),h,1)
  tint.set(0x9ff5ee).multiplyScalar(.48+r()*.7)
  const id=rnd()>.48?1:0,phase=.28*x+.33*d
  if(i<11)limbs.push({x,d,pt:obj.position.clone(),width:obj.scale.x,h,tint:tint.clone(),phase})
  for(let side=0;side<(i<11?2:1);side++){
   anchors.push(x,obj.position.y);rects.push((id?640:0)/2048,.001,640/2048,.998);flex.push(phase,-1)
   obj.rotation.set(.045*r(),-.77+(side?PI*.5:0)+r()*.44,.06*r()-.03)
   obj.updateMatrix();batch.push([obj.matrix.clone(),tint.clone()])
  }
 }
 // Projecting whorls on nearby trees sit in 3D, independent of the
 // distant silhouette. Give them a little downward sag and irregular roll.
 for(const {x,d,pt,width,h,tint,phase} of limbs){
  for(let j=0;j<17;j++){
   const f=(j+.57*rnd())/17,u=.176+f*.69,azimuth=j*2.39996+phase
   const span=width*(.29+.158*rnd())*(1-f*.74),layer=span*(.45+.27*rnd())
   const tilt=.099+f*.13-.265*rnd()
   const roll=(rnd()-.5)*2.72
   obj.position.copy(pt);obj.position.y+=u*h
   obj.rotation.set(roll,azimuth,tilt,'YZX')
   obj.translateX(span*.5);obj.translateY(-layer*.5);obj.scale.set(span,layer,1)
   obj.updateMatrix()
   const hue=tint.clone().multiplyScalar(.76+.49*rnd()+.25*max(0,sin(azimuth)))
   batch.push([obj.matrix.clone(),hue]);flex.push(phase+u+.21*rnd(),1)
   anchors.push(x,pt.y);rects.push(1283/2048,(floor(rnd()*3)*512+4)/1536,762/2048,504/1536)
  }
 }
 // Younger firs fill the middle distance. Group them loosely around a
 // shared patch of ground, leaving both steep overlooks free of branches.
 const brush=random(29043+start)
 for(let i=0;i<14;i++){
  const x0=start+.6+brush()*(block-1.2),s=i%2?1:-1
  const pass=clearing(x0)
  const open=(s===1)===(x0>85&&x0<136)
  if(open&&brush()<pass*.985||s>0&&x0>95&&x0<119)continue
  const shift=s*(6.81+brush()**1.32*6.88)
  const n=2+floor(3.3*brush())
  for(let j=0;j<n;j++){
   const x=x0+(brush()-.5)*1.2
   const d=shift+s*(brush()-.5)*1.26
   const h=(.93+4.68*brush()**2)*(.91+.18*earth(x,d,.5))
   obj.position.set(x,height(x,d)-min(.45,.194*h),line(x)+d)
   obj.scale.set(h*(.43+.21*brush()),h,1)
   tint.set(brush()>.63?0xb1c691:0x95c3b0).multiplyScalar(.73+brush()*.94)
   const id=brush()>.5?1:0,phase=.17*x+.59*d
   const turn=PI*brush()
   for(let k=0;k<2;k++){
    anchors.push(x,obj.position.y)
    rects.push((id?640:0)/2048,.001,640/2048,.998);flex.push(phase,-1)
    obj.rotation.set(.11*brush(),turn+k*PI*.5,.11*brush()-.055)
    obj.updateMatrix();batch.push([obj.matrix.clone(),tint.clone()])
   }
  }
 }
 const grid=new T.PlaneGeometry(1,1,2,3).translate(0,.5,0)
 grid.setAttribute('anchorRoot',new T.InstancedBufferAttribute(new Float32Array(anchors),2))
 grid.setAttribute('atlasRect',new T.InstancedBufferAttribute(new Float32Array(rects),4))
 grid.setAttribute('flex',new T.InstancedBufferAttribute(new Float32Array(flex),2))
 const o=new T.InstancedMesh(grid,pine.fur,batch.length)
 batch.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
 parent.add(o)
}
// Common chassis pose. The landing page and the rider's short look-ahead
// both sample the same tyre heights and travel, including each build's fork.
export function chassis(x,model,out,y=track(x)){
  const slope=(rolling(x+.6)-rolling(x-.6))/1.2,angle=Math.atan(slope),tangent=yaw(x)+.142*air(x)**2
  const hit=trailPressure(x)
  // The rear contact reaches a feature one wheelbase later. Use the
  // same filtered profile for both hubs, with a shorter rear excursion.
  const u=x-1.15
  const rearHit=trailPressure(u)
  const afloat=ease(loop(x),100.54,102.98)*(1-ease(loop(x),108.95,110.45)),land=bell(loop(x),110.49,.557)
  const compression=(.013+.033*rearHit)*(1-.88*afloat)+.016*land*[.90,1,1.065][model]
  const travel=(.019+.067*hit)*(1-.88*afloat)+.034*land*[.9,1,1][model],lean=bankAt(x),a=.63*cos(angle)/sqrt(1+tangent*tangent)
  const smooth=u=>.5*rolling(u)+.25*(rolling(u-.14)+rolling(u+.14))
  const rY=smooth(x-a),fY=smooth(x+a),pitch=Math.asin(clamp((fY-rY-.871*travel+compression)/1.26,-.72,.46))
  // The ground contact moves around the rounded tire section as it rolls
  // over. Use the shoulder of the tire here, not the full wheel radius.
  const h=(rY+fY)*.5-y-.43*travel-.5*compression+.048*(1-cos(lean))-.003
  const float=ease(air(x),.0,.308)
  const target=rolling(x)-y-.020
  out.grade=pitch+.091*air(x)**2;out.lean=lean;out.hit=hit;out.travel=travel
  out.compression=compression;out.tilt=angle;out.depth=y;out.bank=tangent
  out.a=a;out.h=h+(target-h)*float-.0057*bell(loop(x),110.27,.915)*(1-float)
  return out
}
export function buildTrail(parent,timeAt){
 const r=random(9551),map=dirt()
 const soil=loam(random,noise),contact=stoneBed()
 const gravel=new T.MeshStandardMaterial({...soil,normalScale:new T.Vector2(.61,.61),vertexColors:true,roughness:.7})
 // Project the contact patches onto the trail triangles in world space.
 // The surface itself receives the shade, including the troughs between roots.
 const axle=new T.Vector2()
 gravel.addEventListener('dispose',()=>contact.map.dispose())
 gravel.onBeforeCompile=shader=>{
  contact.shade(shader)
  fir.shade(shader)
  tread(shader)
  wetGround(shader)
  shader.uniforms.axle={value:axle}
  shader.vertexShader='varying vec2 roadPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n roadPos=(modelMatrix*vec4(transformed,1.)).xz;')
  shader.fragmentShader='varying vec2 roadPos; uniform vec2 axle;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
   'vec2 contact=vec2(abs(roadPos.x)-axle.x,roadPos.y-axle.y*roadPos.x);',
   'if(axle.x>0.) outgoingLight *= (1.-.89*exp(-dot(contact*vec2(12.,44.),contact)))*(1.-.34*exp(-dot(roadPos*vec2(2.,3.7),roadPos)));',
   '#include <opaque_fragment>'].join('\n'))
 }
 const rock=stoneSurface(map,soil)
 const geo=[shale(false),shale(true),
  new T.MeshStandardMaterial({map,normalMap:soil.normalMap,normalScale:new T.Vector2(.31,.42),color:0x5b4731,roughness:.76}),
  new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
  new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,toneMapped:false,fog:false})]
 const chip=new T.OctahedronGeometry(1,0)
 const face=new Float32Array(chip.attributes.position.count*3)
 face.fill(1)
 for(let i=0;i<chip.attributes.position.count;i++){
  const p=chip.attributes.position
  if(p.getY(i)>.9)p.setXYZ(i,.22,1,.19)
 }
 chip.computeVertexNormals();chip.setAttribute('color',new T.Float32BufferAttribute(face,3));geo.push(chip)
 const fir=nursery(random),blocks=[]
 for(let x=0;x<L;x+=block){
  const part=new T.Group()
  bed(part,x,gravel,r);scatter(part,x,geo,rock,r,contact);forest(part,x,fir,r)
  parent.add(part);blocks.push(part)
 }
 // Average the two sets of normals at every shared edge before rendering.
 for(let i=0;i<blocks.length;i++){
  const a=blocks[i].children[0].geometry.attributes.normal
  const b=blocks[(i+1)%blocks.length].children[0].geometry.attributes.normal
  const u=new T.Vector3(),v=new T.Vector3(),stride=a.count/151
  for(let j=0;j<stride;j++){
   const k=a.count-stride+j
   u.fromBufferAttribute(a,k).add(v.fromBufferAttribute(b,j)).normalize()
   a.setXYZ(k,u.x,u.y,u.z);b.setXYZ(j,u.x,u.y,u.z)
  }
 }
 
 const sample={grade:0,lean:0,hit:0,travel:0,tilt:0,depth:0,bank:0}
 function place(x,bike,cam,hasBike=true,model=1,tilt=0,relief=1,canopy=1){
  fir.hill.value.set(tilt,relief,canopy)
  const z=line(x),y=track(x)
  for(let i=0;i<blocks.length;i++){
   const part=blocks[i],offset=Math.ceil((x-77-i*block)/L)*L
   const d=i*block+offset-x
   part.visible=d<62&&d>-74
   if(part.visible){
    part.matrixAutoUpdate=false
    part.matrix.set(1,0,0,offset-x, tilt,relief,0,(-grade*offset-y)*relief+tilt*(offset-x), 0,0,1,-z, 0,0,0,1)
    part.matrixWorldNeedsUpdate=true
    for(let j=1;j<part.children.length-1;j++)part.children[j].visible=d<22&&d>-33
    part.children[3].visible=d<10&&d>-22
   }
  }
  if(blocks.length)fir.wind.value=x*.127
  waterClock.value=timeAt(x)
  chassis(x,model,sample,y)
  if(tilt||relief!==1){
   const angle=Math.atan(tilt+Math.tan(sample.tilt)*relief)
   const a=.63*cos(angle)/sqrt(1+sample.bank**2)
   const avg=u=>(.5*track(u)+.25*(track(u-.14)+track(u+.14))-y)*relief+(u-x)*tilt
   const r=avg(x-a),f=avg(x+a)
   sample.grade=Math.asin(clamp((f-r-.871*sample.travel+sample.compression)/1.26,-.775,.52))
   sample.h=(r+f)*.5-.43*sample.travel-.5*sample.compression+.34*(1-cos(sample.lean))-.007
   sample.a=a;sample.tilt=angle
  }
  const {a,bank:tangent,h,lean,grade:pitch}=sample
  axle.set(hasBike&&air(x)<.08?a:-100,tangent)
  bike.position.set(0,h,0)
  bike.rotation.set(lean,-Math.atan(tangent),pitch,'YZX')
  return sample
 }
 return place
}
