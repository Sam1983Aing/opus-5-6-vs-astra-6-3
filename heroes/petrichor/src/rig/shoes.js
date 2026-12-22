import * as T from 'three'
const {sin,cos,PI,abs,pow,sqrt,min,max,exp}=Math
const V=(x,y,z)=>new T.Vector3(x,y,z)
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const G=(d,w)=>exp(-d*d/(w*w))
// Shape-preserving cubic sections. Distances here are millimetres from
// the top of the flat pedal. +X is the toe and +Z the outside edge.
function spline(rows){
 const rate=(i,k)=>(rows[i+1][k]-rows[i][k])/(rows[i+1][0]-rows[i][0])
 const slopes=rows.map((r,i)=>r.map((_,k)=>{
  if(!i)return rate(0,k)
  if(i===rows.length-1)return rate(i-1,k)
  let a=rate(i-1,k),b=rate(i,k)
  return a*b>0?2*a*b/(a+b):0
 }))
 return x=>{
  let i=0;while(i<rows.length-2&&rows[i+1][0]<x)i++
  const a=rows[i],b=rows[i+1],d=b[0]-a[0],t=(x-a[0])/d
  return a.slice(1).map((y,j)=>y+(b[j+1]-y)*t*t*(3-2*t)+d*t*(1-t)*((1-t)*slopes[i][j+1]-t*slopes[i+1][j+1]))
 }
}
// Half-breadth, lateral centre, outsole lift, height of midsole, top of upper.
const last=spline([
 [-157,0,0,15,31,35],[-156,10,0,11,30,57],[-152,21,0,8,29,83],[-146,31,0,6,28,97],
 [-136,38,0,4,27,106],[-117,43,0,2,26,108],[-99,44,0,2,25,103],
 [-76,43,1,3,25,101],[-52,42,3,.28,23,106],[-28,45,3,0,21,94],
 [4,50,2,0,20,76],[32,54,0,0,20,61],[55,55,-3,.35,21,55],[76,52,-6,3,24,54],
 [94,46,-9,8,28,53],[107,36,-11,13,34,52],[116,24,-12,18,39,51],
 [120,15,-13,21,41,49],[122,8,-13,23,42,47],[123,0,-13,25,43,45]
])
// Roll the side-wall sections around each end of the sole.
const edge=x=>22*smooth(x,82,123)-20*(1-smooth(x,-157,-122))
// The upper follows a domed section. The lower quarter is narrower on the instep.
function upper(x,t,s,offset=0){
 const [w,c,y,b,h]=last(x),end=smooth(x,-156,-140)*(1-smooth(x,109,123))
 const a=t*PI*.5
 const rise=pow(max(0,sin(a)),1.13),side=pow(max(0,cos(a)),.845)
 const narrow=(s<0?6:2.5)*G(x+49,36)*sin(a*2)
 const vamp=G(x-54,16)*(1.2*sin(.33*x+t*4)+.65*cos(.5*x-t*2))
 const width=(w*(.94+.021*sin(5*a))-(narrow+1.6*G(x+92,27))*end)*side
 return V(x-.06*edge(x),b+(h-b)*rise+vamp*rise+offset*sin(a),c+s*(width+offset*cos(a)))
}
function shopTexture(){
 // A full-size panel pattern. Coordinates are x in mm and the meridian from welt to tongue.
 const cv=document.createElement('canvas');cv.width=1120;cv.height=512
 const c=cv.getContext('2d');c.setTransform(4,0,0,-5.12,628,512)
 const block=(path,color)=>{c.fillStyle=color;c.fill(new Path2D(path))}
 const line=(path,color,w,dash=[])=>{c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path));c.setLineDash([])}
 c.fillStyle='#494b49';c.fillRect(-157,0,280,100)
 for(let x=-156;x<124;x+=1.5)for(let y=0;y<100;y+=1.1){
  c.fillStyle=(Math.round(y/1.1+x*2)%2)?'#161c1c77':'#9090824a';c.fillRect(x,y,1.2,.83)
 }
 const saddle='M-115 -2 Q-76 19 -67 57 L-39 72 Q-14 66 22 58 L59 2 L61 -3Z'
 block(saddle,'#333837')
 line('M-87 -2 L-48 57 Q-42 65 -31 63 L19 52 Q26 50 43 -2','#171b1c',2.1)
 line('M-87 -2 L-48 57 Q-42 65 -31 63 L19 52 Q26 50 43 -2','#97958b',.72,[1.6,1.15])
 const eyestay='M-64 93 Q-54 49 -37 43 L6 33 Q31 29 45 55 L47 67 L-28 81Z'
 block(eyestay,'#1c2020')
 line('M-58 72 Q-48 47 -35 46 L9 36 Q25 35 39 55','#999589',.78,[1.7,1.3])
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  c.beginPath();c.arc(39+i*4+j*2,31+j*6,1.15,0,PI*2);c.fillStyle='#0c1215';c.fill()
 }
 const heel='M-157 85 Q-131 84 -111 59 Q-84 24 -43 17 L-10 -2 H-157Z'
 block(heel,'#222625')
 line('M-157 79 Q-125 79 -109 54 Q-88 24 -42 14','#696a64',1)
 line('M-157 76 Q-125 76 -109 51 Q-87 21 -42 11','#9d9d8a',.74,[1.5,1.5])
 for(let i=0;i<4;i++){
  const z=24+7*i
  line('M-155 '+z+' Q-136 '+z+' -115 '+(z-7),'#0c1111',2.65)
  line('M-155 '+(z+1.5)+' Q-136 '+(z+1.5)+' -115 '+(z-5.5),'#545650',.85)
 }
 // Small die-cut raindrop badge, with a warm reflective heel return.
 c.save();c.translate(-52,18);c.scale(.74,.62);c.translate(0,34);c.scale(1,-1)
 block('M28 0 C34 12 46 19 46 31 A18 18 0 0 1 10 31 C10 19 22 12 28 0Z','#ede7d6')
 c.restore()
 block('M-157 45 L-128 42 L-125 49 L-157 53Z','#f2c516')
 const toe='M23 -2 Q62 31 70 77 L71 103 H125 V-2Z'
 block(toe,'#242726')
 line('M29 -2 Q64 30 73 77 L74 103','#111413',2)
 line('M29 -2 Q64 30 73 77 L74 103','#777871',.6,[1.4,1.2])
 line('M-157 3 H125','#131615',5)
 // Two scales of dried mineral spray. The heel and leading edge collect
 // heavier grit. Leave the tongue and lace loops relatively clean.
 let state=1754
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const soil=c.createLinearGradient(0,1,0,57)
 soil.addColorStop(0,'#ad815641');soil.addColorStop(.7,'#a982600f');soil.addColorStop(1,'#9d705000')
 c.fillStyle=soil;c.fillRect(-157,0,280,63)
 for(let i=0;i<235;i++){
  const x=-157+rand()*280,y=(Math.abs(x)>78?57:32)*rand()**2
  const r=.18+rand()**4*.78,count=2+4*rand()
  for(let j=0;j<count;j++){
   const v=j?rand()-.5:0,w=j?rand()-.5:0
   c.fillStyle=rand()>.32?'#c49c6e6c':'#573c298a'
   c.beginPath();c.ellipse(x+v*8,y+w*9,r*(j?.49:1),r*(j?.6:1.17),.65,0,2*PI);c.fill()
  }
 }
 let n=2134,img=c.getImageData(0,0,1120,512)
 for(let i=0;i<img.data.length;i+=4){n=Math.imul(n,1664525)+1013904223|0;const d=(n>>>25)*.096-6
  for(let j=0;j<3;j++)img.data[i+j]+=d
 }
 c.putImageData(img,0,0)
 const m=new T.CanvasTexture(cv);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8
 return m
}
export function makeShoes({mesh,mat,bake,group,round}){
 const quarter=new T.MeshStandardMaterial({map:shopTexture(),roughness:.78,side:T.DoubleSide})
 const cap=mat(0x202425,.66),gum=mat(0x8c6241,.95),foam=mat(0x948773,.82),tread=mat(0x292928,.92),pad=mat(0x3c403d,.92),lace=mat(0xb4ad9b,.88),reflect=mat(0xf2c516)
 function form(parent){
  const shoe=group(parent);shoe.scale.setScalar(.001)
  function grid(m,n,k,fn){
   const p=[],uv=[],idx=[]
   for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
    const u=i/n,v=j/k,r=fn(u,v);p.push(r.x,r.y,r.z);uv.push((r.x+157)/280,v)
    const a=j*(n+1)+i
    if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
   mesh(shoe,g,m)
  }
  function curve(m,pts,r,n=10){
   mesh(shoe,new T.TubeGeometry(new T.CatmullRomCurve3(pts),n,r,7),m)
  }
  const X=u=>-17-140*cos(PI*u)
  for(const s of [-1,1]){
   grid(quarter,76,24,(u,t)=>upper(X(u),t,s))
   // Sidewalls with a recessed midsole, dark welt and a fine reveal over the gum.
   function band(m,profile){
    grid(m,72,profile.length-1,(u,t)=>{
     const x=X(u),[w,c,y,b]=last(x),[l,r]=profile[Math.round(t*(profile.length-1))]
     return V(x+edge(x)*(r===0?0:r-1),y+(b-y)*l,c+s*w*r)
    })
   }
   band(tread,[[.15,0],[.15,.88],[.24,.96],[.39,1],[.5,1]])
   band(gum,[[.22,.945],[.28,.99],[.35,1.009],[.53,1.005],[.58,.993]])
   band(foam,[[.52,.99],[.57,1],[.66,.99],[.89,.995],[.96,.982],[1,.95]])
   band(cap,[[.85,.992],[.88,1],[1,.973],[1.09,.93],[1.08,.82]])
   for(let row=-4;row<=4;row++){
    const x=row*12-.5,y=last(x)[2],a=last(x)[0]
    curve(tread,[V(x,y+6.2,s*(a-2)),V(x+3,y+6.8,s*(a+.2))],.85,3)
   }
   // Outer, molded relief follows the panel and meets the heel.
   curve(cap,[upper(-149,.68,s,1),upper(-126,.64,s,1.1),upper(-97,.4,s,1.1),upper(-77,.25,s,1),upper(-52,.145,s,.7)],1.3,22)
   curve(cap,[upper(25,.01,s,.5),upper(55,.33,s,.6),upper(66,.67,s,.7),upper(71,1,s,.5)],1.1,18)
  }
  // Real lug roots emerge from the tread bed. Inside the pedal footprint the
  // lower faces sit on the same tangent plane as the pedal surface.
  for(let j=-10;j<=7;j++){
   const x=j*13.6,[w,c,y]=last(x),lift=(last(x+2)[2]-last(x-2)[2])/4
   for(const side of [-1,1]){
    const z=side*w*.67+c
    const path=new T.Shape()
    path.moveTo(-5,-w*.205);path.lineTo(3,-w*.205);path.lineTo(5,w*.20);path.lineTo(-3,w*.20);path.closePath()
    const treadGeo=new T.ExtrudeGeometry(path,{bevelEnabled:true,bevelSize:.48,bevelThickness:.42,bevelSegments:1,depth:6,steps:1})
    treadGeo.rotateX(-PI/2);treadGeo.rotateZ(Math.atan(lift))
    mesh(shoe,treadGeo,j%4===2?gum:tread,x,y+.42,z)
   }
  }
  // Padded ankle binding. The tongue rises through it and under the crossed laces.
  const loop=[]
  for(let j=0;j<=32;j++){
   const a=j/32*PI*2
   loop.push(V(-93+43*cos(a),104+5*cos(a)-7*sin(a)**2,35*sin(a)))
  }
  curve(pad,loop,7.2,48)
  curve(cap,loop.map(p=>V(p.x,p.y+4.3,p.z*.98)),4.3,42)
  grid(pad,16,13,(u,t)=>{
   const x=46-103*t,k=2*u-1
   return upper(x,1-.34*abs(k),k<0?-1:1,(1.6+5*t**8)*(1-k*k)-.5)
  })
  curve(cap,[V(-142,90,-8),V(-149,117,-8),V(-141,122,0),V(-149,117,8),V(-142,90,8)],3)
  for(let j=0;j<=5;j++){
   const x=-38+j*15.2
   for(const s of [-1,1]){
    const p=upper(x,.62,s,1)
    round(shoe,cap,p.x,p.y,p.z,4.8,3.7,4.3)
    if(!j)continue
    const pts=[]
    for(let i=0;i<=14;i++){
     const t=i/14,l=sin(t*PI)
     pts.push(upper(x-15.2+t*15.2,.62+.38*(1-abs(2*t-1)),i<7?s:-s,1+3.8*l+s*1.68*l**6))
    }
    curve(lace,pts,1.8,18)
   }
  }
  curve(reflect,[V(-56,108,-11),V(-54,111,0),V(-56,108,11)],2.1)
  bake(shoe)
  return shoe
 }
 // The two lasts mirror each other and share buffers.
 let template
 return (parent,s)=>{
  if(!template)template=form(parent)
  const sh=template.parent===parent?template:template.clone()
  if(sh!==template)parent.add(sh)
  sh.scale.z=.001*s
 }
}
