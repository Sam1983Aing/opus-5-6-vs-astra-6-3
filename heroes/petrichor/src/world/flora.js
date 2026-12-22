import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {L,line,track,wood,smooth,mod,toLip,AIR} from '../path.js'
import {height,flooded,drowned,noise,random,BLOCK,BLOCKS} from './ground.js'
import {shot,eye,SPAN} from '../director.js'
const {sin,cos,PI,abs,min,max,floor,sqrt,hypot}=Math,TAU=2*PI
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function texture(c,gpu){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=min(8,gpu.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t}
// Fill the colour under transparent pixels, so mipmaps do not pull in a dark fringe.
function bleed(c,rgb){const x=c.getContext('2d'),d=x.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){const a=d.data[i+3]/255;for(let k=0;k<3;k++)d.data[i+k]=a>.02?d.data[i+k]:rgb[k]}x.putImageData(d,0,0);return c}
function boughs(r,S){
 // Four sprays, drawn needle by needle. The stem runs left to right in each cell.
 const c=canvas(S*2,S*2),x=c.getContext('2d'),u=S/1024;x.lineCap='round'
 for(let k=0;k<4;k++){
  x.save();x.beginPath();x.rect((k%2)*S+2,floor(k/2)*S+2,S-4,S-4);x.clip();x.translate((k%2)*S,floor(k/2)*S+S/2);x.scale(u,u)
  const twig=(x0,y0,a,len,depth,tone)=>{
   const step=depth===0?15:depth===1?11:8,steps=max(3,floor(len/step));let px=x0,py=y0,ang=a
   for(let i=0;i<steps;i++){
    const f=i/steps,nx=px+cos(ang)*step,ny=py+sin(ang)*step
    x.strokeStyle=`rgb(${66+26*r()},${46+16*r()},30)`;x.lineWidth=max(1.4,(depth===0?9:depth===1?4:2.2)*(1-f*.8));x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke()
    const m=depth===0?1:2
    for(let j=0;j<m;j++)for(const s of [-1,1]){
     const na=ang+s*(.62+.45*r()),nl=(13+8*r())*(1-f*.4),t=r(),bx=px+(nx-px)*t,by=py+(ny-py)*t,young=(depth===2?.3:.1)+f*.5+r()*.3,l=tone*(.6+.55*r())
     x.strokeStyle=`rgb(${(34+58*young)*l},${(64+60*young)*l},${(42+2*young)*l})`;x.lineWidth=2.1+1.1*r()
     x.beginPath();x.moveTo(bx,by);x.quadraticCurveTo(bx+cos(na)*nl*.6,by+sin(na)*nl*.6,bx+cos(na-s*.3)*nl,by+sin(na-s*.3)*nl);x.stroke()}
    if(depth===0&&i>1)for(const s of [-1,1]){if((i+(s>0?1:0))%2)continue;const l=len*(.47-.40*f**1.3)*(.62+.5*r())*smooth(-.12,.1,f);if(l>24)twig(nx,ny,ang+s*(.80+.28*r()),l,1,tone*(.8+.35*r()))}
    if(depth===1&&i>0&&i%3===0)for(const s of [-1,1]){const l=(26+len*.17)*(1-f*.75)*(.7+.6*r());if(l>16&&r()>.12)twig(nx,ny,ang+s*(.62+.3*r()),l,2,tone*(.85+.3*r()))}
    px=nx;py=ny;ang+=(r()-.5)*.07}}
  twig(6,-14+28*r(),(r()-.5)*.1,985,0,1);x.restore()
 }
 return bleed(c,[44,68,38])
}
// One shoot at a time, for the trees that pass close to the lens.
function shoots(r,S){
 const c=canvas(S*2,S*2),x=c.getContext('2d'),u=S/1024;x.lineCap='round'
 for(let k=0;k<4;k++){
  x.save();x.beginPath();x.rect((k%2)*S+2,floor(k/2)*S+2,S-4,S-4);x.clip();x.translate((k%2)*S,floor(k/2)*S+S/2);x.scale(u,u)
  const grow=(x0,y0,a,len,need,main)=>{
   const n=floor(len/7),pts=[];let px=x0,py=y0,g=a
   for(let i=0;i<=n;i++){pts.push([px,py,g]);px+=cos(g)*7;py+=sin(g)*7;g+=(r()-.5)*.045}
   const needles=(lo,hi,light,thick)=>{for(let i=0;i<=n;i++){const f=i/n,[qx,qy,h]=pts[i];for(const s of [-1,1]){if(r()<.12)continue
     const na=h+s*(lo+(hi-lo)*r())*(1-f*.45),nl=need*(.72+.5*r())*(1-f*.38)*min(1,.5+f*5),t=light*(.62+.62*r())*(.72+.55*f),bx=qx+(r()-.5)*7,by=qy+(r()-.5)*4
     x.strokeStyle=`rgb(${(38+34*f)*t},${(74+38*f)*t},${(46+8*f)*t})`;x.lineWidth=thick*(.8+.5*r());x.beginPath();x.moveTo(bx,by);x.quadraticCurveTo(bx+cos(na)*nl*.6,by+sin(na)*nl*.6,bx+cos(na-s*.22)*nl,by+sin(na-s*.22)*nl);x.stroke()}}}
   needles(.7,1.25,.62,6.4)
   x.strokeStyle='rgb(74,54,34)';x.lineWidth=main?10:6;x.beginPath();x.moveTo(x0,y0);for(const [a,b] of pts)x.lineTo(a,b);x.stroke()
   if(main)for(let i=0;i<9;i++){const f=.10+.074*i,[qx,qy,h]=pts[floor(f*n)],s=i%2?1:-1;grow(qx,qy,h+s*(.70+.25*r()),(330-250*f)*(.75+.45*r()),need*.86,0)}
   needles(.35,.95,1.02,5.2)}
  grow(6,0,(r()-.5)*.05,960,74,1);x.restore()}
 return bleed(c,[40,68,40])
}
function fronds(r){
 const c=canvas(1024,512),x=c.getContext('2d')
 for(let k=0;k<2;k++){
  x.save();x.translate(k*512+256,508)
  x.strokeStyle='#5b6a2c';x.lineWidth=5;x.beginPath();x.moveTo(0,0);x.lineTo(0,-500);x.stroke()
  for(let i=0;i<34;i++){const f=i/34,y=-20-478*f,len=(k?.85:1)*225*sin(PI*min(1,.12+f*.93))**.8*(1-f*.35)
   for(const s of [-1,1]){
    x.save();x.translate(0,y+s*3);x.rotate(s*(-.32-.35*f));x.scale(s,1)
    const l=.8+.35*r(),g=x.createLinearGradient(0,0,len,0);g.addColorStop(0,`rgb(${64*l},${98*l},${32*l})`);g.addColorStop(1,`rgb(${122*l},${152*l},${52*l})`);x.fillStyle=g
    const teeth=11;x.beginPath();x.moveTo(0,-2)
    for(let j=0;j<teeth;j++){const a=j/teeth,b=(j+.75)/teeth,w=15*(1-a*.88)*(1-f*.35);x.quadraticCurveTo(len*a+3,-w*.6,len*b,-w);x.lineTo(len*(j+1)/teeth,-w*.35)}
    x.lineTo(len,0)
    for(let j=teeth;j>0;j--){const a=j/teeth,w=15*(1-(a-1/teeth)*.88)*(1-f*.35);x.lineTo(len*a,w*.35);x.quadraticCurveTo(len*(a-.02),w,len*(a-.7/teeth),w)}
    x.closePath();x.fill();x.strokeStyle='rgba(180,195,110,.5)';x.lineWidth=1.2;x.beginPath();x.moveTo(0,0);x.lineTo(len*.95,0);x.stroke();x.restore()}}
  x.restore()}
 return bleed(c,[88,120,44])
}
function rockShape(seed,detail){
 // A stone is a rough ball sliced by random planes, then stepped along its bedding.
 let g=new T.IcosahedronGeometry(1,detail);g.deleteAttribute('uv');g.deleteAttribute('normal');g=mergeVertices(g,1e-4)
 const r=random(seed),p=g.attributes.position,v=new T.Vector3(),cuts=[]
 for(let i=0;i<13;i++)cuts.push([new T.Vector3(r()-.5,(r()-.5)*1.15,r()-.5).normalize(),.52+.34*r()])
 cuts.push([new T.Vector3(.12*(r()-.5),1,.12*(r()-.5)).normalize(),.48+.12*r()])
 const bed=new T.Vector3(.25*(r()-.5),1,.3*(r()-.5)).normalize(),occ=[]
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);const w=v.clone()
  for(const [n,d] of cuts){const e=w.dot(n)-d;if(e>0)w.addScaledVector(n,-e*.94)}
  const b=w.dot(bed)*7.5+seed,f=b-floor(b),q=(smooth(.0,.22,f)-f)*.055
  w.addScaledVector(v,q+.022*sin(w.x*11+seed)*sin(w.z*13+w.y*9)+.012*sin(w.x*31+w.y*27)*sin(w.z*29+seed))
  p.setXYZ(i,w.x,w.y,w.z);occ.push(smooth(-.55,.25,w.y))
 }
 g.setAttribute('occ',new T.Float32BufferAttribute(occ,1));g.computeVertexNormals();return g
}
function ribbon(points,width,uv0,uv1,ink,out,twistNormal){
 // A strip of quads along points. uv0/uv1 are the atlas cell. ink is brightness, occlusion, sway.
 const base=out.pos.length/3,n=points.length
 for(let i=0;i<n;i++){
  const f=i/(n-1),p=points[i],[side,nor]=twistNormal(i,f),w=width*(typeof ink.w==='function'?ink.w(f):1)
  for(const s of [-1,1]){out.pos.push(p.x+side.x*s*w,p.y+side.y*s*w,p.z+side.z*s*w);out.nor.push(nor.x,nor.y,nor.z)
   out.uv.push(...(ink.vert?[uv0[0]+(uv1[0]-uv0[0])*(s*.5+.5),uv0[1]+(uv1[1]-uv0[1])*f]:[uv0[0]+(uv1[0]-uv0[0])*f,uv0[1]+(uv1[1]-uv0[1])*(s*.5+.5)]));out.ink.push(...ink.at(f))}
  if(i){const b=base+i*2;out.idx.push(b-2,b-1,b,b,b-1,b+1)}
 }
}
const store=()=>({pos:[],nor:[],uv:[],ink:[],idx:[]})
function geometry(o){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(o.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(o.nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(o.uv,2));g.setAttribute('ink',new T.Float32BufferAttribute(o.ink,3));g.setIndex(o.idx);g.computeBoundingSphere();return g}
function conifer(seed,count,bare,wide,curve=1.12,slim=1){
 // Unit-height tree. Trunk radius is relative, so a tall tree gets a stout stem.
 const r=random(seed),tr=new T.CylinderGeometry(.0007,.0165,1,12,14,true).translate(0,.5,0),p=tr.attributes.position,uv=tr.attributes.uv
 for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),flare=1+.85*Math.exp(-y*46)*(1+.35*sin(a*5+seed))
  p.setX(i,p.getX(i)*flare+.004*sin(y*7+seed));p.setZ(i,p.getZ(i)*flare+.004*cos(y*6+seed));uv.setXY(i,uv.getX(i)*2,y)}
 tr.computeVertexNormals()
 const o=store(),up=new T.Vector3(0,1,0),fine=store(),rr=random(seed*77+5)
 for(let i=0;i<count;i++){
  const f=(i+.6*r())/count,y=bare+(1-bare)*f**curve*.985,az=i*2.39996+r()*.7
  const reach=wide*((1-(y-bare)/(1-bare))**.72*.86+.13)*(.52+.74*r())*(f<.1?.62:1),dir=new T.Vector3(cos(az),0,sin(az))
  const rise=.10+.55*f+.42*(r()-.5),droop=(.74-.42*f)*(.6+.85*r()),pts=[],seg=slim<1?3:2
  for(let j=0;j<=seg;j++){const t=j/seg;pts.push(new T.Vector3(dir.x*reach*t,y+reach*(rise*t-droop*t*t),dir.z*reach*t))}
  const cell=floor(r()*4),u0=[(cell%2)*.5+.004,1-floor(cell/2)*.5-.5+.004],u1=[u0[0]+.492,u0[1]+.492]
  const flat=new T.Vector3(-dir.z,0,dir.x),roll=(r()-.5)*1.5
  for(let k=0;k<2;k++){
   const tilt=roll+(k?1.25:-.15),side=flat.clone().multiplyScalar(cos(tilt)).addScaledVector(up,sin(tilt))
   const shade=.72+.42*r()
   ribbon(pts,Math.max(.012,reach*(k?.32:.44)*slim),u0,u1,{at:t=>[shade*(.62+.5*t),.28+.72*t*(.45+.55*f),t*t]},o,(i,t)=>{
    const nor=dir.clone().multiplyScalar(.55+.3*t).addScaledVector(up,.75).addScaledVector(side,.12).normalize();return [side,nor]})
  }
  if(slim<1){
   // The same bough again as a stem with shoots of its own, each one leaving at its own angle.
   const at=t=>new T.Vector3(dir.x*reach*t,y+reach*(rise*t-droop*t*t),dir.z*reach*t),n=9,base=.74+.40*rr()
   const shoot=(t0,len,turn,lift,sag,spin,tip)=>{
    const p0=at(t0),d=dir.clone().multiplyScalar(cos(turn)).addScaledVector(flat,sin(turn)),run=[]
    for(let j=0;j<=2;j++){const t=j/2;run.push(new T.Vector3(p0.x+d.x*len*t,p0.y+len*((rise-2*droop*t0)*cos(turn)*.8*t+lift*t-sag*t*t),p0.z+d.z*len*t))}
    const across=new T.Vector3(-d.z,0,d.x),wide=across.clone().multiplyScalar(cos(spin)).addScaledVector(up,sin(spin)),face=up.clone().multiplyScalar(cos(spin)).addScaledVector(across,-sin(spin))
    const c=floor(rr()*4),a=[(c%2)*.5+.003,1-floor(c/2)*.5-.5+.09],b=[a[0]+.494,a[1]+.32],tone=base*(.82+.36*rr())
    ribbon(run,len*.325,a,b,{at:t=>[tone*(.58+.30*t0+.26*t),.24+.50*t0+.26*t,(t0+t*.3)**2]},fine,()=>[wide,face.clone().addScaledVector(d,.35).addScaledVector(dir,.25).normalize()])}
   for(let j=0;j<n;j++){const t0=.10+.80*(j+.5*rr())/n,s=j%2?1:-1,len=reach*(.60-.42*t0)*(.75+.45*rr())
    shoot(t0,len,s*(.80+.30*rr()),.10*(rr()-.3),.30+.35*rr(),(rr()-.5)*.95)
    if(rr()<.62)shoot(t0+.04,len*.78,-s*(.62+.4*rr()),.16*(rr()-.2),.25+.4*rr(),(rr()-.5)*1.3)
    if(rr()<.40)shoot(t0,len*.55,s*(.25+.3*rr()),.34+.2*rr(),.3,(rr()-.5)*2.2)}
   shoot(.62,reach*.44,(rr()-.5)*.2,0,.12,(rr()-.5)*.6);shoot(.60,reach*.40,(rr()-.5)*.3,.05,.10,1.1+.4*rr())
  }
 }
 return [tr,geometry(o),slim<1?geometry(fine):null]
}
function fern(seed){
 const r=random(seed),o=store(),n=11
 for(let i=0;i<n;i++){
  const az=i/n*TAU+r()*.5,dir=new T.Vector3(cos(az),0,sin(az)),len=.75+.4*r(),h=.55+.35*r(),pts=[]
  for(let j=0;j<=5;j++){const t=j/5;pts.push(new T.Vector3(dir.x*len*t*.82,h*sin(t*2.25)*.72-.06*t*t,dir.z*len*t*.82))}
  const side=new T.Vector3(-dir.z,.12*(r()-.5),dir.x).normalize(),k=r()>.5?.5:0,sh=.75+.45*r()
  ribbon(pts,.17+.05*r(),[k+.002,.002],[k+.498,.998],{vert:true,at:t=>[sh*(.55+.55*t),.3+.7*t,t*t]},o,(i,t)=>[side,dir.clone().multiplyScalar(.5*t+.1).add(new T.Vector3(0,1,0)).normalize()])
 }
 return geometry(o)
}
function tuft(seed){
 const r=random(seed),o=store()
 for(let i=0;i<26;i++){
  const az=r()*TAU,dir=new T.Vector3(cos(az),0,sin(az)),base=new T.Vector3((r()-.5)*.16,0,(r()-.5)*.16),H=.17+.24*r(),lean=.05+.24*r(),pts=[]
  for(let j=0;j<=3;j++){const t=j/3;pts.push(new T.Vector3(base.x+dir.x*lean*t*t,H*(t-.22*t*t*lean*4),base.z+dir.z*lean*t*t))}
  const side=new T.Vector3(-dir.z,0,dir.x),sh=.6+.7*r()
  ribbon(pts,.0052+.004*r(),[.2,.2],[.8,.8],{vert:true,w:t=>1-t*.92,at:t=>[sh*(.4+.75*t),.22+.78*t,t]},o,(i,t)=>[side,dir.clone().multiplyScalar(.45).add(new T.Vector3(0,1,0)).normalize()])
 }
 return geometry(o)
}
export function plant(gpu,mats,low){
 const r=random(5521),bough=texture(boughs(r,low?512:1024),gpu),frond=texture(fronds(r),gpu)
 const straw=canvas(4,4);{const x=straw.getContext('2d');x.fillStyle='#8f8f4a';x.fillRect(0,0,4,4)}
 const leaf={bough:mats.leaf(bough,{sway:.004,glow:.62,cut:.36,shine:.74,near:low?0:4.2,edge:.34}),fern:mats.leaf(frond,{sway:.03,glow:.8,cut:.4,shine:.38}),grass:mats.leaf(texture(straw,gpu),{sway:.06,glow:.8,cut:.1,shine:.5})}
 const depth=map=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.4,side:T.DoubleSide})
 const shoot=texture(shoots(random(77),low?512:768),gpu);leaf.shoot=mats.leaf(shoot,{sway:.004,glow:.44,cut:.34,shine:.74,edge:.30})
 const shootShade=depth(shoot),boughShade=depth(bough),fernShade=depth(frond)
 const trees=[conifer(3,low?96:158,.22,.19,1.08,.70),conifer(8,low?96:150,.34,.165,1.08,.70),conifer(15,low?96:150,.03,.23,1.0,.72)]
 const distant=[conifer(3,low?90:170,.2,.20,1.08,.52),conifer(8,low?90:165,.3,.175,1.08,.52),conifer(15,low?95:180,.04,.23,1.0,.52)]
 const stones=[1,2,3,4].map(i=>rockShape(i*3+1,low?6:9)),small=[1,2,3,4].map(i=>rockShape(i*3+1,4)),pebbles=[5,6].map(i=>rockShape(i*3+1,2))
 const ferns=[fern(2),fern(5)],tufts=[tuft(4),tuft(9)]
 // Where the camera flies, so no trunk is ever planted in its way.
 const flight=Array.from({length:BLOCKS*3},()=>[])
 for(let s=0;s<SPAN;s+=.4){const c=shot(s);for(const stretch of [1,1.55]){const e=eye(s,{...c,dist:c.dist*stretch});const x=s+e.x,z=line(s)+e.z,a=flight[floor(mod(x,L)/4)];a.push([mod(x,L),z,mod(s,L),line(s),stretch])}}
 const clear=(x,z,rad)=>{for(let k=-1;k<=1;k++)for(const [a,b] of flight[mod(floor(x/4)+k,flight.length)]){const dx=mod(a-x+L/2,L)-L/2;if(hypot(dx,b-z)<rad)return false}return true}
 const beside=(x,z)=>{const reach=wood(x)>.8&&mod(x,L)>112?9:26;for(let k=-6;k<=6;k++)for(const [a,b,,,st] of flight[mod(floor(x/4)+k,flight.length)]){if(st>1)continue;const dx=mod(a-x+L/2,L)-L/2;if(hypot(dx,b-z)<reach)return true}return false}
 // Trunks that cross between lens and rider read as a wipe. A few per lap, no more.
 const between=(x,z)=>{for(let k=-2;k<=2;k++)for(const [a,b,s,zs,st] of flight[mod(floor(x/4)+k,flight.length)]){if(st>1)continue;const dx=mod(a-x+L/2,L)-L/2,sx=mod(s-x+L/2,L)-L/2;const vx=sx-dx,vz=zs-b,t=min(1,max(0,-(dx*vx+(b-z)*vz)/(vx*vx+vz*vz)));if(hypot(dx+vx*t,b-z+vz*t)<.55)return true}return false}
 // Low plants may not stand on the first two metres of the sight line.
 const inView=(x,z,rad)=>{for(let k=-1;k<=1;k++)for(const [a,b,s,zs,st] of flight[mod(floor(x/4)+k,flight.length)]){if(st>1)continue;const dx=mod(a-x+L/2,L)-L/2,sx=mod(s-x+L/2,L)-L/2,vx=sx-dx,vz=zs-b,t=min(.72,max(0,-(dx*vx+(b-z)*vz)/(vx*vx+vz*vz)));if(hypot(dx+vx*t,b-z+vz*t)<rad)return true}return false}
 // Nothing tall may stand between the lens and the rainbow while the rider is in the air.
 const eyes=[234,240,246,252,258].map(s=>{const e=eye(s,shot(s));return [s-L+e.x,line(s)+e.z]})
 const hides=(x,z)=>{let worst=0;for(const [a,b] of eyes){const dx=mod(x-a+L/2,L)-L/2,dz=z-b,D=hypot(dx,dz);if(D>75)continue;const A=mod(Math.atan2(dz,dx)*180/PI,360);if(A>143&&A<194)return 2;if(A>120&&A<194)worst=1}return worst}
 const obj=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0),nrm=new T.Vector3(),q=new T.Quaternion()
 const seat=(x,d)=>{const e=.12;nrm.set(height(x-e,d)-height(x+e,d),2*e,height(x,d-e)-height(x,d+e)).normalize();return nrm}
 const blocks=[];let wipes=0
 for(let b=0;b<BLOCKS;b++){
  const X=b*BLOCK,sets=new Map()
  const put=(tag,geo,mat,shadow,level)=>{const key=tag;if(!sets.has(key))sets.set(key,{geo,mat,shadow,level,m:[],c:[]});obj.updateMatrix();sets.get(key).m.push(obj.matrix.clone());sets.get(key).c.push(col.clone())}
  // Trees
  const crowd=low?26:46
  // A thin stand on the hillside above the turn. Seen from the front it gives the slope its size and breaks its bare outline.
  if(X>=12&&X<48)for(let i=0;i<(low?5:9);i++){
   const x=X+r()*BLOCK,d=27+36*r(),H=(7+8*r())*(r()<.25?.55:1),v=floor(r()*3);if(!clear(x,line(x)+d,3)||hides(x,line(x)+d)===2)continue
   obj.position.set(x,height(x,d)-.3,line(x)+d);obj.rotation.set((r()-.5)*.06,r()*TAU,(r()-.5)*.06);obj.scale.set(H*(.8+.35*r()),H,H*(.8+.35*r()));col.setScalar(.62+.4*r())
   // The nearest ones fill a good part of the picture on the way back, so they get every bough
   const S=d<44?trees[v]:distant[v],K=d<44?'k':'h';put('t'+K+v,S[0],mats.bark,false,7);put('n'+K+v,S[1],leaf.bough,false,7);if(d<44&&!low)put('z'+K+v,S[2],leaf.shoot,false,7)}
  for(let i=0;i<crowd*2.2;i++){
   const x=X+r()*BLOCK,w=wood(x),s=r()>.5?1:-1,d=s*(3.1+r()**1.5*(s>0?44:52)),z=line(x)+d
   const dense=s>0?.2+.8*w:.10+.9*w;if(r()>dense*(i<crowd?1:.6))continue
   if(w<.6&&abs(d)<(s>0?10:15))continue
   if(!clear(x,z,1.25))continue
   if(between(x,z)&&(++wipes%4))continue
   const veil=hides(x,z);if(veil===2||veil===1&&r()>.22)continue
   if(w<.6&&r()>.6)continue;const young=w>.6&&r()>.8,H=young?3.5+4*r():(12+13*r())*(.72+.28*w),v=w<.5||young?2:floor(r()*2),far=abs(d)>17&&!beside(x,z)
   obj.position.set(x,height(x,d)-.25,z);obj.rotation.set((r()-.5)*.05,r()*TAU,(r()-.5)*.05);obj.scale.set(H*(.85+.3*r()),H,H*(.85+.3*r()))
   col.setScalar(.72+.5*r());col.g*=.96+.1*r();col.r*=.88+.3*r()
   // The few trees on the open ridge stand against the sky, so they get every needle.
   if(w<.5||far&&w<.75){put('tr'+v,trees[v][0],mats.bark,true,5);put('zr'+v,trees[v][2],leaf.shoot,true,5);continue}
   const g=far?distant[v]:trees[v];put('t'+far+v,g[0],mats.bark,true,2);put('n'+far+v,g[1],leaf.bough,true,far||low?2:4);if(!far&&!low)put('z'+v,g[2],leaf.shoot,true,3)
  }
  // Stones: ledge blocks beside the trail, slabs on the ridge, a wall under the drop
  const stone=(x,d,R,flat=1,sink=.32)=>{if(drowned(x,d))return;const y=height(x,d);seat(x,d);const steep=nrm.y<.88;q.setFromUnitVectors(up,nrm.lerp(up,steep?.08:.35).normalize());obj.position.set(x,y-R*sink*flat*(steep?.7:1),line(x)+d);obj.quaternion.copy(q);obj.rotateY(r()*TAU);obj.rotateX((r()-.5)*.35);const sx=.8+.7*r(),sy=.55+.5*r();obj.scale.set(R*sx,R*sy*flat,R*(.8+.5*r()))
   // A thin block sinks less, or only a sliver of it is left in the grass
   if(R>.42)obj.position.y+=R*sink*flat*(1-min(1,(sy-.28)/.52))
   col.setScalar(.75+.45*r());col.b*=1+.08*r();if(r()>.72)col.r*=1.14;const v=floor(r()*4),tiny=R<.42;put((tiny?'q':'s')+v,(tiny?small:stones)[v],mats.rock,true,tiny?0.5:1)}
  for(let i=0;i<(low?34:60);i++){const x=X+r()*BLOCK,s=r()>.45?1:-1,R=.2+.85*r()**2.2,d=s*(.86+R*.95+r()**1.4*5.5);if(R>.4&&(!clear(x,line(x)+d,R*.8+.5)||inView(x,line(x)+d,R*.6)))continue;stone(x,d,R)}
  for(let i=0;i<13;i++){const x=X+r()*BLOCK,s=r()>.4?1:-1,R=1.2+2.3*r()**2,d=s*(4+r()*15);if(!clear(x,line(x)+d,R*.9+.7)||inView(x,line(x)+d,R*.7))continue;stone(x,d,R,.8)}
  for(let i=0;i<11;i++){const x=X+r()*BLOCK,s=r()>.5?1:-1;if(toLip(x)>-.6&&toLip(x)<1)continue;stone(x,s*(.60+.5*r()),.2+.3*r(),.5,.42)}
  if(X<=75&&X+BLOCK>75)for(let lay=0;lay<9;lay++)for(let i=0,n=lay===8?24:12+floor(8*r());i<n;i++){
   // Courses of slate, each set back a little from the one below. No two courses break at the same place.
   const big=r()>.78?1.9:1,d=-4.3+8.6*(i+r()*.9)/n,x=75.62-lay*.075+.12*r()+.03*d*d*.3,top=height(74.9,d),foot=height(76.0,d),y=foot+(top-foot)*(lay+.42)/9
   obj.position.set(x,y,line(x)+d);obj.rotation.set((r()-.5)*.12,(r()-.5)*.5+(r()>.5?PI:0),(r()-.5)*.1-.05);obj.scale.set(.40+.26*r(),(top-foot)/9*(.52+.92*r())*big,(.22+.52*r()**1.4)*(lay===8?1.25:1)*big);col.setScalar(.72+.5*r());col.b*=1.05;const v=floor(r()*4);put('s'+v,stones[v],mats.rock,true,1)
   // Grass and small ferns root in the joints, and a few blocks have slipped out of line
   if(r()<.20&&lay>1){obj.position.x+=.24;obj.position.y+=.02;obj.rotation.set((r()-.5)*.3,r()*TAU,-.35-.4*r());const fernish=r()<.3,S=fernish?.26+.22*r():.40+.45*r();obj.scale.setScalar(S);col.setRGB(.7+.5*r(),.75+.35*r(),.5+.3*r());const w=floor(r()*2);fernish?put('f'+w,ferns[w],leaf.fern,true,1):put('g'+w,tufts[w],leaf.grass,false,0)}
   if(r()<.10){const R=.16+.16*r();obj.position.set(x+.10,y,line(x)+d+.2);obj.rotation.set(r()*TAU,r()*TAU,r()*TAU);obj.scale.set(R*1.2,R,R*1.1);col.setScalar(.6+.5*r());const w=floor(r()*4);put('s'+w,stones[w],mats.rock,true,1)}}
  // Loose stones on the line
  for(let i=0;i<(low?300:620);i++){const x=X+r()*BLOCK,d=(r()>.5?1:-1)*(.05+1.9*r()**1.35),R=(.008+.045*r()**4)*(.7+min(1,abs(d))*.9),u=toLip(x);if(u>.1&&u<.6||flooded(x,d)||drowned(x,d))continue
   obj.position.set(x,height(x,d)+R*.12,line(x)+d);obj.rotation.set(r()*.7,r()*TAU,r()*.7);obj.scale.set(R*(1+.7*r()),R*(.55+.4*r()),R);col.setScalar(.7+.8*r());if(r()>.6)col.b*=.82;const v=floor(r()*2);put('p'+v,pebbles[v],mats.rock,false,0)}
  // Ferns crowd the forest floor, grass takes the ridge
  for(let i=0;i<(low?46:110);i++){const x=X+r()*BLOCK,w=wood(x),s=r()>.5?1:-1,d=s*(1.15+r()**1.3*9);if(drowned(x,d)||r()>w*.95+.06||noise(x,line(x)+d,40,31)<-.17)continue
   const S=.55+.75*r();if(!clear(x,line(x)+d,.55+S*.75)||inView(x,line(x)+d,.35+S*.45))continue;seat(x,d);q.setFromUnitVectors(up,nrm.lerp(up,.4).normalize());obj.position.set(x,height(x,d)-.03,line(x)+d);obj.quaternion.copy(q);obj.rotateY(r()*TAU);obj.scale.set(S,S*(.8+.4*r()),S);col.setRGB(.66+.5*r(),.58+.32*r(),.5+.24*r());const v=floor(r()*2);put('f'+v,ferns[v],leaf.fern,true,1)}
  for(let i=0;i<(low?170:420);i++){const x=X+r()*BLOCK,w=wood(x),s=r()>.5?1:-1,d=s*(.74+r()**1.5*8);if(drowned(x,d)||r()>(1-w)*.95+.16||noise(x,line(x)+d,60,37)<-.12)continue
   const S=.6+.95*r();if(!clear(x,line(x)+d,.55))continue;obj.position.set(x,height(x,d)-.02,line(x)+d);obj.rotation.set(0,r()*TAU,0);obj.scale.setScalar(S);const g=r();col.setRGB(.75+.75*g,.8+.45*g,.5+.35*r());const v=floor(r()*2);put('g'+v,tufts[v],leaf.grass,false,0)}
  // Roots that cross the forest line
  const group=new T.Group();group.userData.start=X
  const roots=[]
  for(let i=0;i<5;i++){const x0=X+1+r()*(BLOCK-2),w=wood(x0);if(drowned(x0,0)||r()>w*1.1)continue
   const s=r()>.5?1:-1,pts=[],reach=1.3+1.5*r(),R=.022+.03*r(),ph=r()*7
   for(let j=0;j<=18;j++){const t=j/18,d=s*(2.6-reach*2*t),x=x0+.7*(t-.5)+.13*sin(t*9+ph)+.05*sin(t*23+ph);pts.push(new T.Vector3(x,height(x,d)-R*.35+.028*sin(t*13+ph)*(abs(d)<.5?.3:1),line(x)+d))}
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),70,R,9),p=g.attributes.position,c=new T.Vector3();for(let k=0;k<p.count;k++){const t=floor(k/10)/70;g.parameters.path.getPointAt(min(1,t),c);const e=(1-.72*t)*(1+.18*sin(k*2.1+t*40));p.setXYZ(k,c.x+(p.getX(k)-c.x)*e,c.y+(p.getY(k)-c.y)*e,c.z+(p.getZ(k)-c.z)*e)}
   g.computeVertexNormals();const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getY(k)*.35,uv.getX(k)*reach*2);roots.push(g)}
  if(roots.length){const m=new T.Mesh(mergeGeometries(roots),mats.bark);m.castShadow=m.receiveShadow=true;m.userData.level=1;group.add(m)}
  for(const {geo,mat,shadow,level,m,c} of sets.values()){
   const o=new T.InstancedMesh(geo,mat,m.length);m.forEach((a,i)=>{o.setMatrixAt(i,a);o.setColorAt(i,c[i])});o.castShadow=shadow;o.receiveShadow=true;o.userData.level=level
   if(mat===leaf.bough)o.customDepthMaterial=boughShade;if(mat===leaf.shoot)o.customDepthMaterial=shootShade;if(mat===leaf.fern)o.customDepthMaterial=fernShade
   o.computeBoundingSphere();group.add(o)}
  blocks.push(group)
 }
 return blocks
}
