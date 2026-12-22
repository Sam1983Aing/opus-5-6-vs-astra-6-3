import * as T from 'three'
import {earth} from './earth.js'
import {puddle} from './water.js'
const {PI,sin,cos,floor,abs,min,max,pow}=Math
const turn=2*PI,soft=T.MathUtils.smoothstep

// Every clump is rooted once in the world. A single draw per road section
// carries the grass, low bracken and stippling of fallen beech leaves.
export function understory(start,r,sprout,contact,height,line,light,clearing){
 const positions=[],colors=[],index=[]
 const green=new T.Color(),c=new T.Color()
 const pt=(x,y,z,col,l)=>{
  const i=positions.length/3
  positions.push(x,y,z);colors.push(col.r*l,col.g*l,col.b*l)
  return i
 }
 const quad=(a,b,c,d)=>index.push(a,b,c,b,d,c)
 const tri=(a,b,c)=>index.push(a,b,c)
 const sunlit=new T.Color(0xb8bf52)
 const bronze=new T.Color(0xd58341),shade=new T.Color(0x276043)
 const spruce=new T.Color(0x43653a),olive=new T.Color(0x929b46)
 const straw=new T.Color(0xbfa458),umber=new T.Color(0x805535)
 const glow=new T.Color(0xffc84b),bone=new T.Color(0xffec9c)
 function base(x,d){return height(x,d)-.019}
 function cover(x,d){
  const near=1-soft(abs(d),1.2,3.5),bias=earth(x,d,.5)+.55*earth(x,d,1)
  return (.63+.51*soft(bias,-.31,.32))*(1-.22*near)
 }
 // An unbroken r() sequence keeps old rock and tree positions when editing blades.
 for(let i=0;i<920;i++){
  const x=start+r()*12,side=r()>.45?1:-1,d=side*(.646+pow(r(),1.5)*4.99)
  const z=line(x)+d,e=abs(d),u=cover(x,d)
  const overlook=d>0?1-soft(1-cos(x*turn/168),.013,.188):0
  const bend=d>0?soft(x,36,42)*(1-soft(x,53,59)):soft(x,88,96)*(1-soft(x,123,130))
  const cut=max(.58*bend,.46*overlook)
  const h=(.123+.206*r())*u*(1-cut),shimmer=r(),gap=clearing(x)
  const hue=earth(x,d,1)+.34*shimmer
  const strength=(.63+.44*gap)*light(x,d)
  green.copy(shade).lerp(spruce,soft(.5*hue+shimmer,-.09,.71)).lerp(olive,soft(hue,-.19,.62))
  if(shimmer<.11+gap*.12)green.copy(straw).lerp(bronze,.83*shimmer)
  green.multiplyScalar(strength)
  const inBasin=abs(x-51)<3.05&&e<1.49||puddle(x,d)>.05
  const meadow=shimmer>.954&&e>1.22
  const drift=.042*sin(x*1.73+.6*d)
  if(!inBasin&&e<2.51)contact.stone(x,d,.064)
  for(let j=0;j<8;j++){
   const a=turn*r(),C=cos(a),S=sin(a)
   const w=(.004+r()*.0083)*(1-cut*.55),reach=h*(.29+1.06*r()),v=h*(.61+.51*r())
   if(inBasin)continue
   const X=x+.057*C,Z=z+.057*S,Y=base(X,Z-line(X))-.014
   const jx=drift+.012*reach,jz=.022*cos(d)
   const glimmer=.9+.28*S+.14*gap
   if(e<3.15){
    // Taper towards a twisted tip. The bend and the falling outer
    // portion share a tangent instead of meeting at a sharp elbow.
    const segments=e<2.43?4:3
    let last=0
    const arch=.85+.41*S+.11*cos(4*a)
    for(let m=0;m<segments;m++){
     const f=m/segments,bow=f*(.33+.67*f)*reach
     const twist=.71*f,spread=w*(1-.82*f*f)
     const dx=spread*(S+twist*C),dz=spread*(C-twist*S)
     const X1=X+C*bow+jx*f*f,Y1=Y+v*f*(1+arch*(1-f)),Z1=Z+S*bow+jz*f*f
     const l=.087+(1.37-.18*C)*f*f
     const b=pt(X1+dx,Y1,Z1-dz,green,l*glimmer)
     pt(X1-dx,Y1-.0035,Z1+dz,green,l*glimmer*(1.29+.14*twist))
     if(m)quad(last,last+1,b,b+1)
     last=b
    }
    const tip=pt(X+reach*C+jx,Y+v,Z+reach*S+jz,green,1.65*glimmer)
    tri(last,last+1,tip)
   }else{
    const q=pt(X+.015*S,Y,Z-.015*C,green,.11)
    pt(X-.015*S,Y,Z+.015*C,green,.21)
    pt(X+reach*C+jx,Y+v,Z+reach*S+jz,green,1.61*glimmer)
    tri(q,q+1,q+2)
   }
  }
  if(meadow&&!inBasin){
   const y=base(x,d),v=h*1.26
   const q=pt(x-.008,y,z,green,.28)
   pt(x+.008,y,z,green,.41)
   pt(x+drift*.7,y+v,z+.044,green,1.55);tri(q,q+1,q+2)
   for(let j=0;j<5;j++){
    const a=turn*(.2*j+sprout()*.061),S=sin(a),C=cos(a)
    const X=x+drift*.7,Y=y+v,Z=z+.044
    const w=.013+sprout()*.018
    const b=pt(X,Y,Z,glow,.64)
    pt(X+w*C+.008*S,Y+.01+.004*S,Z+w*S-.008*C,bone,.87)
    pt(X+w*C-.008*S,Y+.012-.005*C,Z+w*S+.008*C,glow,.87)
    tri(b,b+1,b+2)
   }
  }
 }
 // Fan of curved stems with paired leaflets. The fronds unfurl near the
 // water, gathering on the uphill edges in the shadow of the trees.
 for(let g=0;g<33;g++){
  const x=start+.08+sprout()*11.84
  const d=(sprout()<.56?-1:1)*(1.08+sprout()**1.38*5.65)
  const y=base(x,d)-.025,z=line(x)+d
  if(abs(x-51)<3.1&&abs(d)<1.7)continue
  const rise=d>0?max(1-soft(1-cos(x*turn/168),.015,.18),soft(x,36,42)*(1-soft(x,52,58))):soft(x,88,95)*(1-soft(x,122,130))
  const scale=(.81+sprout()*.37)*cover(x,d)*(1-.47*rise)
  const baseHue=.55*clearing(x)+.43*sprout()
  const value=light(x,d)
  green.copy(shade).lerp(olive,baseHue).multiplyScalar(value)
  c.copy(olive).lerp(sunlit,.82*baseHue).multiplyScalar(value)
  if(abs(d)<2.4)contact.stone(x,d,.12)
  const phase=turn*sprout(),branches=5+floor(4*sprout())
  for(let j=0;j<branches;j++){
   const a=phase+j*2.39996+sprout()*.27,S=sin(a),C=cos(a)
   const len=(.184+sprout()*.32)*scale,H=(.28+.24*sprout())*scale
   const arc=.46+sprout()*.72,gloss=.72+.29*S+.41*sprout()
   const pairs=6+floor(sprout()*4)
   let last
   for(let k=0;k<=pairs;k++){
    const t=k/pairs,f=len*(.78+.22*t)*t
    const X=x+f*C,Y=y+H*t*(1.68-arc*t),Z=z+f*S
    const w=.005*(1-.68*t)
    const q=pt(X-w*S,Y,Z+w*C,green,.26+.56*t)
    pt(X+w*S,Y,Z-w*C,c,.24+.58*t)
    if(k)quad(last,last+1,q,q+1)
    last=q
    if(k<2)continue
    const breadth=(.035+.105*sin(t*PI))*(.92-.27*t)*scale
    const tip=(.46+.83*t)*gloss
    for(const s of [-1,1]){
     const h=breadth*s,fx=X+.44*breadth*C-h*S,fz=Z+.44*breadth*S+h*C
     const fy=Y+breadth*(.45*(1-t)-.33*arc+.36*sprout())
     const l=pt(fx,fy,fz,c,tip)
     pt(X+(fx-X)*.58-breadth*.23*C,Y+(fy-Y)*.63+.011,Z+(fz-Z)*.58-breadth*.23*S,green,.69*tip)
     pt(X+(fx-X)*.47+breadth*.21*C,Y+(fy-Y)*.54-.007,Z+(fz-Z)*.47+breadth*.21*S,green,.83*tip)
     quad(q,l+1,l+2,l)
    }
   }
  }
 }
 // Leaf litter, folded lengthways. Lower half of each leaf sits in wet soil.
 for(let j=0;j<190;j++){
  const x=start+sprout()*12,d=(sprout()<.5?-1:1)*(.39+sprout()*1.71)
  if(puddle(x,d)>.01||abs(x-51)<2.89&&abs(d)<1.27)continue
  const a=sprout()*turn,C=cos(a),S=sin(a),z=line(x)+d
  const size=.019+.067*sprout()**2,w=size*(.17+.32*sprout())
  c.copy(umber).lerp(bronze,sprout()**3).multiplyScalar(.96*light(x,d))
  const leaf=(u,v,dy,g)=>{
    const X=x+u*size*C-v*w*S,Z=z+u*size*S+v*w*C
    return pt(X,height(X,Z-line(X))+.006+dy,Z,c,g)
  }
  const q=leaf(-1,0,.002,.41)
  leaf(-.1,-1,.011,.61);leaf(.05,0,.0,.68);leaf(.11,1,.013,.87);leaf(1,0,.002,1.11)
  tri(q,q+1,q+2);tri(q,q+2,q+3);tri(q+1,q+2,q+4);tri(q+2,q+3,q+4)
 }
 return {positions,colors,index}
}
