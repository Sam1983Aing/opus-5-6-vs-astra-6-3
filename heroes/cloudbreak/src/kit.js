import {dampPanel,absorb} from './damp.js'
import {clothNormals} from './cloth-normals.js'
import {legCut} from './leg'
import {swatches} from './colours'
import {grain,spray} from './fibres'
import {rings,inset} from './shoulder'
import {tailorSeat} from './yoke'
import {cloth} from './textile'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const vec=(...args)=>new T.Vector3(...args),{sin,cos,PI,exp,abs,max,min}=Math,tau=PI*2
const sq=(v,n=.63)=>Math.sign(v)*abs(v)**n
const clamp=T.MathUtils.clamp
const G=(x,w)=>exp(-x*x/(w*w)),ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
const fold=(x,w)=>G(x,w)-.7*G(x-1.27*w,w*.72)
// A circular fillet follows the tight elbow. Its radius stays larger than
// the inside sleeve. A longer, flatter turn carries the fabric over the knee.
export function tailoring(parent,arm,side,fabric){
 const n=arm?rings:64,h=arm?76:112,p=new Float32Array((n+1)*(h+1)*3),uv=[],index=[],colour=[]
 const at=(j,k)=>j*(n+1)+k
 // Depth and width are independent, particularly at the calf and ulna.
 const rows=arm?
 [[0,.004,.004],[.022,.048,.045],[.056,.072,.068],[.108,.082,.079],[.17,.079,.077],[.24,.07,.069],[.302,.067,.062],[.361,.067,.06],[.414,.063,.059],[.45,.062,.058],[.49,.055,.054],[.52,.052,.052],[.56,.052,.051],[.60,.054,.053],[.674,.052,.051],[.735,.046,.046],[.814,.039,.039],[.897,.033,.034],[.925,.035,.035],[.944,.033,.035],[.976,.032,.035],[.994,.032,.035],[1,.026,.029]]:
 [[0,.059,.072],[.065,.1,.101],[.14,.108,.099],[.23,.108,.098],[.307,.104,.091],[.386,.094,.084],[.44,.083,.075],[.488,.08,.074],[.529,.082,.074],[.573,.077,.069],[.615,.072,.064],[.68,.068,.064],[.737,.063,.057],[.779,.056,.051],[.821,.05,.046],[.868,.047,.042],[.884,.045,.041],[.899,.041,.039],[.914,.04,.038],[.927,.035,.035],[.967,.034,.034],[1,.032,.032]]
 function size(t,k){
  let i=1;while(rows[i][0]<t)i++
  const a=rows[i-1],b=rows[i],d=rows[max(0,i-2)],e=rows[min(i+1,rows.length-1)],l=b[0]-a[0],f=(t-a[0])/l
  return a[k]+(b[k]-a[k])*f*f*(3-2*f)+l*f*(1-f)*((1-f)*(b[k]-d[k])/(b[0]-d[0])-f*(e[k]-a[k])/(e[0]-a[0]))
 }
 const pattern=new Float64Array((n+1)*(h+1)*2),flex=new Float32Array((h+1)*(n+1)),brace=flex.slice()
 for(let j=0;j<=h;j++){
  const t=j/h,R=size(t,1),W=size(t,2)
  for(let k=0;k<=n;k++){
   const phi=k*tau/n,c=cos(phi),s=sin(phi),out=side*s,inside=max(0,-out),front=max(0,-c)
   const wave=.002*(sin(8*phi+t*16)+.44*cos(13*phi-t*8))
   let ripples=0,shift=0,anatomy=0
   if(arm){
    // Bunch the jersey near the sewn hem and compression layer, away from the deltoid.
    ripples=(.0048*fold(t-.253+.038*out+.015*sin(2*phi),.022)+.0066*fold(t-.313+.036*c-.022*out,.019)+.004*fold(t-.384+.018*cos(3*phi),.016)+wave*G(t-.32,.15))*(.64+.36*front)
    const back=max(0,c),outer=max(0,out)
    const hem=t-.437+.03*c
    const foldIn=fold(t-.516-.026*c,.022)+.81*fold(t-.559+.036*out,.015)
    ripples+=.0031*fold(hem+.011,.015)+.0027*fold(t-.477+.03*out,.014)*inside
    ripples+=.0037*foldIn*(.36+.75*inside)*(.3+.7*front)
    ripples+=.0023*fold(t-.872+.034*c,.018)+.0017*fold(t-.913+.014*out,.016)
    ripples+=.002*fold(t-.654+.053*c,.022)*back+.0018*fold(t-.795+.041*out,.02)*inside
    // Outer extensor and inner flexor mass pull in different directions
    // down to the wrist. Keep the elbow cap clear of the sleeve hem.
    anatomy=.0049*G(t-.32,.082)*front+.0039*G(t-.306,.097)*back
     +.0037*G(t-.623-.023*out,.083)*front*G(out-.32,.67)
     +.0032*G(t-.665,.087)*inside+.0023*G(t-.744,.139)*back*G(out-.52,.37)
     +.0029*G(t-.536,.067)*outer+.0016*G(t-.963,.038)*outer
    shift=.0025*G(t-.261,.073)+.0035*G(t-.607,.094)-.0047*G(t-.347,.083)
    flex[at(j,k)]=.029*G(t-.335,.084)*front+.023*foldIn*inside
    brace[at(j,k)]=.014*front*G(t-.686,.083)+.024*fold(hem+.083,.023)+.011*outer*G(t-.297,.065)
   }else{
    const leg=legCut(t,c,out,side,phi)
    ripples=leg.ripple;shift=leg.shift;anatomy=leg.shape
    flex[at(j,k)]=leg.flex/.079
    brace[at(j,k)]=leg.brace/.083
   }
   const d=arm?.996:1-.10*G(t-.533,.063)-.036*G(t-.364,.127)
   const bulge=arm?anatomy+.0047*G(t-.22,.10)*max(0,out):anatomy
   pattern[2*at(j,k)]=shift+(R+ripples+bulge)*sq(c,d);pattern[2*at(j,k)+1]=(W+ripples+bulge)*sq(s,.968)
   const shade=clamp(.93+min(.05,ripples*29)-.11*inside-.08*front-(arm?.21*G(t-.465,.018):.18*G(t-.919,.012)),.45,1)
   colour.push(shade,shade,shade);uv.push(k/n,t)
   const q=at(j,k)
   if(j&&k)index.push(q-n-2,q-1,q,q,q-n-1,q-n-2)
  }
 }
 const waist=arm?null:tailorSeat(n,h,side,p,colour,uv)
 const g=new T.BufferGeometry(),shoulder=arm?inset(side,p,g,colour):null
 g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colour,3))
 const map=new T.CanvasTexture()
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=fabric.clone();m.map=map;m.sheen=arm?.49:.545;m.sheenColor.set(arm?0x776f67:0x69727c);m.normalScale.set(.38,.38);m.color.set(0xffffff)
 absorb(m)
 const paint=swatches(map,512,1024,(c,dye)=>{
  function path(pts,color,width=0){
   c.beginPath();pts.forEach(([x,y],i)=>{if(i)c.lineTo(x,y);else c.moveTo(x,y)})
   if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.closePath();c.fill()}
  }
  c.resetTransform();c.translate(0,1024);c.scale(1,-1)
  c.fillStyle=arm?dye:'#35393c';c.fillRect(0,0,512,1024)
  if(arm){
   c.fillStyle='#30100a3a';c.fillRect(0,0,512,12)
   c.fillStyle='#402c243f';c.fillRect(0,13,512,3)
   for(let k=0;k<512;k+=8){
    c.fillStyle='#f7deb298';c.fillRect(k,9,5.4,1.35);c.fillRect(k,15,5.4,1.35)
   }
   const seam=[[0,417],[90,439],[205,476],[313,476],[426,435],[512,417]]
   path([...seam,[512,1024],[0,1024]],'#23282a');path(seam,'#10191c',7)
   const shadow=c.createLinearGradient(0,423,0,513)
   shadow.addColorStop(0,'#100e0b00');shadow.addColorStop(.46,'#120e095e');shadow.addColorStop(1,'#02081000')
   c.fillStyle=shadow;c.fillRect(0,423,512,94)
   path([[0,510],[80,544],[105,636],[83,815],[0,914],[429,815],[407,636],[432,544],[512,510]],'#323638')
   for(const y of [329,364])path([[0,y],[144,y+14],[273,y+37],[400,y+8],[512,y]],y===329?(dye==='#d5cebb'?'#6e7777':'#f6e4c9'):'#23272a',y===329?18:7)
   c.setLineDash([4,3]);path(seam.map(([x,y])=>[x,y-10]),'#fff3e581',1.8);c.setLineDash([])
   for(const x of [115,397]){
    const sign=x===115?1:-1
    const panel=[[x,530],[x+sign*63,601],[x+sign*41,772],[x-sign*2,928],[x-sign*97,828],[x-sign*83,568]]
    path(panel,'#353a3b');path(panel,'#121819',4);c.setLineDash([4,4]);path(panel,'#a6a196',1.5);c.setLineDash([])
    for(let i=0;i<3;i++)path([[x-36+i*22,676],[x-18+i*22,655]],'#94968b',7)
   }
   // Stretch ribs over the elbow, a bound edge around the gauntlet
   // and a brushed pull tab orient the wrist even when it rolls.
   for(const k of [0,512]){
    for(let j=0;j<5;j++){
     const y=538+15*j
     const p=[[k-66,y-12],[k-21,y],[k+21,y],[k+66,y-12]]
     path(p,'#0b0d1096',7)
     path(p.map(([x,y])=>[x,y+3]),'#a2a7a241',1.7)
    }
   }
   c.fillStyle='#14191b';c.fillRect(0,939,512,85)
   c.fillStyle='#272b2c';c.fillRect(0,959,512,61)
   c.fillStyle='#8583793b'
   for(let j=0;j<512;j+=6)c.fillRect(j,960,2,53)
   c.fillStyle='#181c1e'
   for(const x of [side>0?90:422]){
    path([[x-48,968],[x+43,968],[x+61,979],[x+54,1004],[x-48,1004]],'#171a1c')
    c.fillStyle='#353838';c.fillRect(x-44,972,87,28)
    for(let j=0;j<16;j++){c.fillStyle='#111415';c.fillRect(x-42+5*j,975,2,22)}
    c.fillStyle='#aaa794';c.fillRect(x+35,976,6,19)
   }
   c.fillStyle='#706d6382'
   for(let x=0;x<512;x+=10)c.fillRect(x,1012,6,2)
   c.fillStyle=dye;c.fillRect(0,952,512,6)
   for(let x=0;x<512;x+=12)for(let y=715;y<915;y+=13){c.fillStyle='#080a0d73';c.fillRect(x,y,4,6)}
  }else{
   // Curved stretch panel across the seat and twin-needle binding.
   const yoke=[[0,121],[53,136],[118,113],[168,67],[344,67],[394,113],[459,136],[512,121]]
   path([[0,0],[512,0],...yoke.slice().reverse()],'#292d30')
   path(yoke,'#191b1b',5);c.setLineDash([3,3]);path(yoke.map(([x,y])=>[x,y+6]),'#97968c',1.4);c.setLineDash([])
   const seat=[[0,162],[45,157],[87,124],[131,74],[167,41],[345,41],[381,74],[425,124],[467,157],[512,162]]
   path([[0,0],[512,0],...seat.slice().reverse()],'#262c30')
   path(seat,'#11181b',5);c.setLineDash([3,3]);path(seat.map(([x,y])=>[x,y-4]),'#abab9c',1.3);c.setLineDash([])
   for(const sign of [-1,1]){
    const mirror=p=>p.map(([x,y])=>[sign>0?x:512-x,y])
    const flank=mirror([[0,157],[48,154],[92,123],[128,98],[99,207],[74,321],[86,378],[44,463],[0,487]])
    path(flank,'#2b3034')
    const binding=mirror([[54,148],[75,185],[89,258],[86,352],[74,395],[37,426],[0,441]])
    path(binding,'#141719',4);c.setLineDash([4,3]);path(binding,'#807d77',1.5);c.setLineDash([])
    path(mirror([[104,134],[160,118],[154,169],[103,192]]),'#202426')
    path(mirror([[107,146],[156,132]]),'#111315',8)
    path(mirror([[144,135],[155,132]]),dye,5)
   }
   const panel=[[0,491],[111,409],[219,387],[320,385],[424,427],[512,491]]
   path([...panel,[512,1010],[0,1010]],'#22272b')
   path(panel,'#141618',9);path(panel,'#5f6060',2)
   path([[0,614],[123,631],[250,599],[374,631],[512,614]],'#424746',4)
   for(let x of [side>0?116:396]){
    path([[x-64,219],[x+65,154]],'#1b1e20',17)
    path([[x-64,214],[x+65,149]],'#656562',2)
     for(let i=0;i<3;i++)path([[x+i*18-33,325],[x+i*18-22,288]],'#b6b8a9',9)
    for(let k=-3;k<=3;k++)for(let l=0;l<6;l++){c.fillStyle='#161819';c.fillRect(x+k*10,672+l*16,5,9)}
   }
   // Shaped knee panel with perforations confined to the outer gusset.
   const pad='M144 441 Q247 403 364 441 L369 521 Q335 575 256 587 Q171 575 141 521 Z'
   c.fillStyle='#24292a';c.fill(new Path2D(pad))
   c.setLineDash([]);c.lineWidth=3;c.strokeStyle='#0e1517';c.stroke(new Path2D(pad))
   c.setLineDash([2.5,3.75]);c.strokeStyle='#676660';c.lineWidth=1.35;c.stroke(new Path2D(pad))
   c.setLineDash([])
   // High abrasion insert. Keep the knit on the original UV panel
   // while the smaller asymmetric areas wrinkle under compression.
   c.save();c.clip(new Path2D(pad))
   const tone=c.createLinearGradient(137,0,372,0)
   tone.addColorStop(0,'#060a0f84');tone.addColorStop(.27,'#93928719')
   tone.addColorStop(.52,'#a9aa9f22');tone.addColorStop(1,'#060a0f87')
   c.fillStyle=tone;c.fillRect(135,408,245,205)
   for(let y=421;y<583;y+=6){
    c.fillStyle=y%4?'#080c1168':'#0d101449'
    for(let x=140+(y%4);x<375;x+=6)c.fillRect(x,y,2,2)
   }
   c.setLineDash([]);c.strokeStyle='#565956';c.lineWidth=1.5
   for(const y of [478,489,500]){
    const line=new Path2D('M156 '+y+' Q190 '+(y-16)+' 220 '+(y-17)+' M292 '+(y-17)+' Q324 '+(y-16)+' 356 '+y)
    c.stroke(line)
   }
   c.restore()
   const sidePanel=side>0?119:393
   c.save();c.translate(sidePanel,523);c.scale(side,1)
   const patchPath=new Path2D('M-66 -62 L-14 -77 L14 -67 L23 1 L-17 63 L-74 44 L-51 14 Z')
   c.fillStyle='#292f30';c.fill(patchPath)
   c.lineWidth=4;c.strokeStyle='#171c1c';c.setLineDash([]);c.stroke(patchPath)
   c.clip(patchPath)
   for(let j=0;j<8;j++){
    const y=-62+15*j
    path([[-90,y+9],[-26,y-8],[28,y+1]],'#101719',6)
    path([[-90,y+13],[-26,y-4],[28,y+5]],'#6b6b6266',2)
   }
   c.restore()
   c.setLineDash([])
   for(const sign of [-1,1]){
    const base=sign<0?0:512
    for(let j=0;j<5;j++){
     const y=489+16*j
     path([[base,y],[base-sign*30,y+3],[base-sign*48,y+10]],'#10131582',5)
     path([[base,y+3],[base-sign*30,y+6],[base-sign*48,y+13]],'#958d7a47',1.7)
    }
   }
   // A woven zipper guard and pull tape follow the side dart.
   c.save();c.translate(side>0?116:396,191)
   c.rotate(-.467);c.fillStyle='#191c1d';c.fillRect(-71,-12,142,12)
   for(let x=-72;x<59;x+=4){
    c.fillStyle='#6c6d697e';c.fillRect(x,-9,2,4);c.fillRect(x+1.75,-5,2,3)
   }
   // The small anodised slider and the woven pull have different wear.
   c.fillStyle='#17191a';c.fillRect(-73,-12,17,23)
   c.fillStyle='#4b4b46';c.fillRect(-72,-14,17,17)
   c.fillStyle='#919084';c.fillRect(-70,-13,13,1.5)
   c.fillStyle='#121718';c.fillRect(-69,-10,10,9)
   c.fillStyle=dye;c.fillRect(-68,-9,7,28)
   c.fillStyle='#ffefe461';c.fillRect(-67,-8,1,24)
   c.fillStyle='#231b18ac';c.fillRect(-68,12,7,2)
   c.fillStyle='#130f0d46';c.fillRect(-65,-2,4,1.5);c.fillRect(-65,1,4,1.5)
   c.fillStyle='#d2ceba61'
   for(let x=-48;x<=60;x+=6)c.fillRect(x,-14,3,1.25)
   c.restore()
   c.fillStyle='#15191c';c.fillRect(0,912,512,112)
   c.fillStyle='#494d4e';c.fillRect(0,922,512,2)
   for(let x=0;x<512;x+=9){c.fillStyle='#faf7ed21';c.fillRect(x,946,3,78)}
   c.fillStyle='#aaa692';c.fillRect(0,964,512,6)
   c.fillStyle=dye;c.fillRect(0,975,512,4)
   c.setLineDash([3,3]);path(panel.map(([x,y])=>[x,y+7]),'#aaa99b',1.6);c.setLineDash([])
  }
  for(let x=0;x<512;x+=4){c.fillStyle='#0000000b';c.fillRect(x,0,1,1024)}
  for(let y=0;y<1024;y+=4){c.fillStyle='#ffffff07';c.fillRect(0,y,512,1)}
  spray(c,side,arm);grain(c,512,1024,509+side,arm?1.06:.94)
  dampPanel(c,arm?'sleeve':'leg',side)
 })
 const obj=new T.Mesh(g,m);obj.castShadow=obj.receiveShadow=true;obj.frustumCulled=false;parent.add(obj)
 const T0=vec(),T1=vec(),outward=vec()
 const easeIn=arm?Float32Array.from({length:h+1},(_,j)=>ease(j,20,26)*(1-ease(j,56,63))):null
 const blend=arm?new Float32Array(3*(n+1)*65):null
 const pos=vec(),A=vec(),B=vec(),tangent=vec(),width=vec(),normal=vec(),pole=vec(0,0,1)
 function link(start,middle,end,hips,body,load=0,bank=0,slip=0,tuck=0){
  A.subVectors(middle,start);B.subVectors(end,middle)
  let alpha,cut,radius,adjust,effort
  if(arm){
   T0.copy(A).normalize()
   const dot=clamp(T0.dot(B)/.276,-.996,.999)
   alpha=.5*Math.acos(dot)
   const bias=Math.tan(alpha)
   cut=.051+.042*bias
   // In a deep fold the inside radius must clear the fabric thickness.
   // Ease in ahead of the turn instead of doubling back at the elbow.
   if(tuck){
    const tight=.081*bias-cut
    cut+=tuck*.5*(tight+Math.hypot(tight,.008))
   }
   radius=cut/bias
   adjust=.5*(bias/alpha-1)
   T1.copy(B).addScaledVector(T0,-T0.dot(B)).normalize()
   effort=ease(alpha,.42,.99)
  }
  const bent=arm?2*effort-1:clamp((.33-A.dot(B)/(.434*.438))*2,-.8,1)
  const loading=arm?Math.tanh(2.2*load+.67*side*bank):Math.tanh(1.6*load-.72*bank*side)
  const t0=arm?.103:.055,t1=arm?.542:.525,w=arm?.156:.147
  for(let j=0;j<=h;j++){
   const u=j/h-t1
   let projection=0,dx=0,dz=0
   if(arm){
    const delta=u*(u<0?.312/(t1-t0):.276/(1-t1)),s=clamp(delta/cut,-1,1)
    const phase=alpha*(1+s*(1+adjust*(s*s-1))),c=cos(phase),a=sin(phase)
    tangent.copy(T0).multiplyScalar(c).addScaledVector(T1,a)
    pos.copy(middle).addScaledVector(T0,-cut+radius*a).addScaledVector(T1,radius*(1-c))
       .addScaledVector(tangent,delta-cut*s)
    outward.copy(T0).multiplyScalar(a).addScaledVector(T1,-c)
    projection=(.004+.012*effort)*G(delta,.049+.017*effort)
   }else{
    const q=clamp(.5+u/(2*w),0,1)
    const l=u<-w?u:-w*(1-q)**2,r=u>w?u:w*q*q
    pos.copy(middle).addScaledVector(A,l/(t1-t0)).addScaledVector(B,r/(1-t1))
    tangent.copy(A).multiplyScalar((1-q)/(t1-t0)).addScaledVector(B,q/(1-t1)).normalize()
   }
   normal.crossVectors(tangent,pole).normalize();width.crossVectors(normal,tangent)
   if(arm){dx=outward.dot(normal);dz=outward.dot(width)}
   for(let k=0;k<=n;k++){
    const i=at(j,k),x=pattern[2*i],z=pattern[2*i+1]
    const bend=1+flex[i]*bent+brace[i]*loading
    const tip=arm?projection*ease(x*dx+z*dz,-.018,.053):0
    let R=x*bend+dx*tip,W=z*bend+dz*tip
    if(arm&&tuck&&j>=20&&j<=63){
     const gap=radius+R*dx+W*dz
     if(gap<.055){
      const a=.023-gap,limit=Math.sqrt(a*a+.0001)
      const lift=tuck*easeIn[j]*.5*(a+limit)*ease(.055-gap,0,.020)
      R+=dx*lift;W+=dz*lift
     }
    }
    p[3*i]=pos.x+normal.x*R+width.x*W
    p[3*i+1]=pos.y+normal.y*R+width.y*W
    p[3*i+2]=pos.z+normal.z*R+width.z*W

   }
  }
  if(arm&&tuck){
   // Relax the tight inside pleats along the length of the flexed sleeve.
   const row=3*(n+1)
   for(let pass=0;pass<3;pass++){
    for(let j=21;j<=62;j++){
     const weight=tuck*easeIn[j]*.31
     for(let i=j*row;i<(j+1)*row;i++)
      blend[i]=p[i]+weight*(p[i-row]+p[i+row]-2*p[i])
    }
    p.set(blend.subarray(21*row,63*row),21*row)
   }
  }
  if(waist)waist(hips,body,start,load,bank,A,tuck)
  if(shoulder)shoulder.fit(body,start,middle,load,bank,slip,tuck)
  g.attributes.position.needsUpdate=true;clothNormals(g)
  const N=g.attributes.normal
  for(let j=0;j<=h;j++){
   const a=at(j,0),b=a+n
   width.fromBufferAttribute(N,a);normal.fromBufferAttribute(N,b)
   width.add(normal).normalize();N.setXYZ(a,width.x,width.y,width.z);N.setXYZ(b,width.x,width.y,width.z)
  }
  if(shoulder)shoulder.join(body)
 }
 return {link,paint,g,shoulder}
}

export function equipment({group,mesh,bake,mat,seam,guard,rubber}){
 const signal=mat(0xf05422),piping=mat(0x84817b),ivory=mat(0xe2dbca)
 function slab(p,m,x,y,z,w,h,d,r=.004,rz=0,ry=0){
  const b=mesh(p,new RoundedBoxGeometry(w,h,d,2,r),m,x,y,z)
  b.rotation.set(0,ry,rz);return b
 }
 function stitch(p,m,pts,r){
  const path=new T.CatmullRomCurve3(pts.map(a=>vec(...a)))
  mesh(p,new T.TubeGeometry(path,14,r,5),m)
 }
 function pack(body){
  const belt=group(body,0,.052,0)
  // Curved lumbar pouch and side pockets. The nylon compresses under the
  // webbing and puckers along the two ends of the zipper.
  function surface(a,v,offset=0){
   const x=abs(a),front=sq(cos(v),.66),lat=sq(sin(v),.73)
   const shell=1-ease(x,.34,.9),pocket=G(x-.88,.254)
   const pin=G(x-.655,.082),strap=1-ease(x,1.04,1.59)
   const pull=.0031*sin(27*a+4*v)*G(lat+.6,.359)+.0028*sin(39*a-3*v)*G(lat-.58,.25)
   const pinched=-.002*G(v-.52+.78*a*a,.062)-.0021*G(v+.666-.54*a*a,.087)
   const web=.0027*G(x-.83,.174)*cos(11*lat-3.5*x)*G(lat+.47,.42)
   const gather=(.0024*sin(9*v+11*a)+.0045*sin(11*lat-3*a))*G(x-.486,.149)
   const H=.024+.022*strap+.021*shell+.006*pocket-.006*pin
   const thick=.006+.006*strap+.026*shell+.011*pocket-.008*pin
   const radius=.165+.009*G(x-1.5,.46)+thick*(.93+front)+offset+(.59*pull+.62*gather+web+pinched)*strap*max(0,front)+.003*G(x-.186,.19)*cos(3*v)
   return [-(radius-.009)*cos(a)-.009,.003*shell-.003*G(a,.39)+lat*H+.0024*sin(14*a+v)*strap,radius*sin(a)]
  }
  const nylon=cloth()
  nylon.vertexColors=false;nylon.sheen=.39;nylon.sheenColor.set(0x827666);nylon.normalScale.set(.54,.54)
  const cv=document.createElement('canvas');cv.width=1536;cv.height=512
  const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#232827';c.fillRect(0,0,1536,512)
  const seamline=(path,col,w,dash=[])=>{c.setLineDash(dash);c.lineWidth=w;c.strokeStyle=col;c.stroke(new Path2D(path));c.setLineDash([])}
  const panel='M431 155 Q743 119 1108 155 L1058 349 Q803 372 472 349 Z'
  c.fillStyle='#313531';c.fill(new Path2D(panel));seamline(panel,'#171817',10);seamline(panel,'#a39b86',2,[6,5])
  for(let x=0;x<1536;x+=6){c.fillStyle='#05060732';c.fillRect(x,0,2,512)}
  for(let y=0;y<512;y+=5){c.fillStyle='#bbac8e1c';c.fillRect(0,y,1536,1)}
  for(let i=0;i<2;i++){
   c.save();if(i){c.translate(1536,0);c.scale(-1,1)}
   c.fillStyle='#111518';c.fillRect(80,214,310,81)
   for(let x=82;x<384;x+=5){c.fillStyle='#514e493d';c.fillRect(x,219,2,70)}
   for(let x=222;x<338;x+=9)for(let y=132;y<380;y+=12){if(y<202||y>305){c.fillStyle='#080c0caa';c.fillRect(x,y,5,6)}}
   seamline('M368 120 Q411 250 369 396','#8f8b7d',2,[5,6]);c.restore()
  }
  c.save();c.translate(630,219);c.transform(1.68,0,-.15,1.55,0,0)
  c.fillStyle='#d6cdb3';c.fill(new Path2D('M0 34 22 2h10L10 34zm15 0L36 2l20 32H27l6-8h8l-5-9-11 17z'));c.restore()
  c.fillStyle='#b5b4a5';c.fillRect(857,265,92,4)
  grain(c,1536,512,907,1.08)
  nylon.map=new T.CanvasTexture(cv);nylon.map.colorSpace=T.SRGBColorSpace;nylon.map.anisotropy=4
  function roll(m,arc,offset,start,end,steps,n){
   const p=[],uv=[],idx=[]
   for(let j=0;j<=n;j++)for(let i=0;i<=steps;i++){
    const q=j*(steps+1)+i
    p.push(...surface(arc*(2*j/n-1),start+i*(end-start)/steps,offset));uv.push(j/n,i/steps)
    if(i&&j)idx.push(q-steps-2,q-1,q,q,q-steps-1,q-steps-2)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeVertexNormals();mesh(belt,g,m)
  }
  roll(rubber,PI+.002,-.0012,0,tau,28,88)
  roll(nylon,1.355,.0017,-1.82,1.82,40,108)
  const route=(angle,f)=>Array.from({length:37},(_,i)=>f(angle*(i/18-1)))
  const zip=a=>.51-.78*a*a+.043*sin(a*4)
  stitch(belt,rubber,route(.622,a=>surface(a,zip(a),.0025)),.0054)
  stitch(belt,guard,route(.62,a=>surface(a,zip(a),.007)),.0016)
  stitch(belt,rubber,route(1.19,a=>surface(a,1.07,.0013)),.0033)
  stitch(belt,seam,route(.635,a=>surface(a,-.666+.54*a*a,.0026)),.0035)
  // Coil zip. Cut individual glints along the fabric instead of a
  // solid bright line. Merge the teeth with the clasp in the bake.
  for(let i=-41;i<=41;i++){
   const a=i*.01414
   const [x,y,z]=surface(a,zip(a)+(i%2?.011:-.011),.008)
   const tooth=mesh(belt,new T.BoxGeometry(.00143,.00335,.00147),piping,x,y,z)
   tooth.rotation.set(0,a,.08)
   tooth.rotation.x=a*.49+(i%2?.14:-.14)
  }
  const tag=(m,a,v,w,h,d,r=.001)=>{
   const [x,y,z]=surface(a,v,.005)
   return slab(belt,m,x,y,z,w,h,d,r,0,a)
  }
  const a=.277,v=zip(a)
  tag(piping,a,v,.012,.016,.022,.003)
  tag(guard,a-.025,v-.006,.013,.013,.009,.003)
  const [x,y,z]=surface(a,v,.013)
  const pull=group(belt,x,y,z)
  stitch(pull,rubber,[[0,0,-.004],[-.009,-.016,.001],[-.013,-.039,.018],[-.009,-.017,.012],[0,0,.004]],.0026)
  slab(pull,signal,-.012,-.036,.016,.007,.019,.011,.002,0,0).rotation.x=-.42
  bake(pull)
  for(const side of [-1,1]){
   stitch(belt,rubber,Array.from({length:17},(_,i)=>surface(side*(.674+.02*sin(i*.45)),-1.34+i*.172,.003)),.005)
   tag(rubber,1.11*side,0,.011,.044,.038,.004)
   tag(guard,1.117*side,0,.013,.026,.027,.003)
   const strapAngle=1.174*side
   for(const i of [-1,1]){
    const [bx,by,bz]=surface(strapAngle,.246*i,.012)
    slab(belt,piping,bx,by,bz,.0034,.0023,.018,.001,0,strapAngle)
   }
   for(let j=0;j<2;j++){
    const a=side*(.926+j*.024)
    stitch(belt,seam,Array.from({length:9},(_,i)=>surface(a+.013*side*sin(i*.375),-.93+i*.229,.0028)),.0024)
   }
   stitch(belt,seam,Array.from({length:14},(_,i)=>surface(side*(.729+.023*i),.36-.034*i,.0034)),.0029)
   tag(piping,.7*side,.19,.004,.009,.02,.001)
  }
  bake(belt)
  return {follow(bounce,bank,load,sway=0,fall=0){
   belt.position.y=.052+.026*bounce+.003*fall
   belt.position.z=.01*sway
   belt.rotation.set(-.035*bank+.059*sway,.073*bank-.06*sway,.015*load+.093*bounce)
   pull.rotation.set(.56*bank+.56*sway,.16*bank-.16*fall,-.28-.66*bounce-.27*fall)
  }}
 }
 return {pack}
}
