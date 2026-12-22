import {drop,forward} from './seatpost'
// One continuous seat panel cut on the bias. For each leg the first edge
// runs from the underside of the gusset up the back, around the belt and
// back along the inseam. Both sides use the same centre curve in space.
// Millimetres from the pelvis. The waist, fullness at the hip and the
// transition into the quadriceps have independent section tangents.
const seam=[
 [20,-108,0],[-113,-85,0],[-153,16,0],[-57,131,0],
 [-50,128,54],[-39,111,95],[-19,87,127],[2,59,146],
 [20,31,151],[43,-1,146],[68,-34,128],[90,-62,94],
 [104,-82,49],[109,-87,0],[96,-99,0],[66,-106,0]
]
const seat=[
 [41,-119,22],[-64,-109,36],[-123,-59,44],[-143,11,53],
 [-126,56,91],[-93,68,138],[-54,58,165],[-20,40,179],
 [21,13,187],[64,0,177],[96,-2,154],[119,-19,125],
 [128,-43,91],[126,-65,60],[111,-91,43],[85,-109,28]
]
const leg=[
 [79,-124,30],[9,-134,41],[-54,-123,66],[-91,-86,102],
 [-86,-49,136],[-60,-28,160],[-27,-17,188],[19,-10,197],
 [68,-10,199],[113,-5,186],[147,-4,168],[163,-11,149],
 [164,-37,116],[155,-66,84],[141,-93,56],[117,-113,38]
]
const {sin,cos,PI,max,min,abs,exp,sqrt}=Math
const clamp=(x,a,b)=>min(b,max(a,x))
const g=(x,s)=>exp(-x*x/(s*s))
const line=(x,s)=>g(x,s)-.67*g(x+s*1.34,s*.81)
function curve(a,t,i){
 const X=t*16,k=Math.floor(X),f=X-k
 const A=a[(k+15)%16][i],B=a[k%16][i],C=a[(k+1)%16][i],D=a[(k+2)%16][i]
 return .001*(B+.5*f*(C-A+f*(2*A-5*B+4*C-D+f*(3*(B-C)+D-A))))
}
function prepare(n,side){
 return Array.from({length:n+1},(_,k)=>{
  const t=(side*k/n+1.25)%1,outline=[]
  for(const a of [seam,seat,leg]){
   for(let j=0;j<3;j++)outline.push(curve(a,t,j))
  }
  if(t<=.1875||t>=.8125)outline[2]=0
  const band=t>.1875&&t<.8125?sin(Math.PI*(t-.1875)/.625)**.65:0
  const c=cos((t-.25)*Math.PI*2),s=sin((t-.25)*Math.PI*2)
  // Two rounded cross sections, rotated slightly over the pocket.
  // Fade out before reaching the shared gusset or the back of the seat.
  const q=clamp(min((t-.33)/.246,(.906-t)/.139),0,1)
  const wrap=q*q*(3-2*q)
  // Lead the inside of the fold down the leg where the two panels meet.
  const inner=g(t-.834,.082)
  return {outline,band,t,c,s,wrap,
   root:[.011-.058*c+.038*inner,.015-.077*c+.011*s,.109*s+.014*c+.006*inner],
   belly:[.086-.049*c+.016*inner,.008-.113*c+.010*s,.110*s+.006*c]}
 })
}
// Cache geometric weights and the rest folds. The leg anchor is sampled
// from the same moving mesh at the far end of this Hermite transition.
export function tailorSeat(n,h,side,p,colour,uv){
 const tracks=prepare(n,side),count=Math.round(h*.284),stride=n+1,steps=[]
 const at=(j,k)=>j*stride+k
 for(let j=0;j<count;j++){
  const u=j/count,t=j/h
  const v=u<.3125?u/.3125:u<.611?(u-.3125)/.2985:(u-.611)/.389
  const seg=u<.3125?0:u<.611?1:2
  const a=v*(1-v)*(1-v),b=-v*v*(1-v),w=v*v*(3-2*v)
  // Endpoint, tangent and first derivative of the existing leg tube.
  const weights=seg===0?[1-w-a-.5*b,w+a,.5*b,0,0]:
     seg===1?[-.48*a,1-w-.427*b,w+.48*a,.427*b,0]:
      [0,-.56*a,1-w,w+.56*a,b*count*.389]
  for(let k=0;k<=n;k++){
   const {t:f,c,s:sn}=tracks[k],i=at(j,k)
   const seatPull=.0017*sin(53*f+19*u)+.0012*sin(82*f-13*u+.4*side)
   // Loosen the cloth behind the hip and lead a short fan of creases
   // from the pocket to the inner knee. Leave the loaded seat smooth.
   const seamIndent=.0026*g(u-.355-.09*c,.02)*g(f-.33,.23)
   const tension=.0042*line(u-.42+.24*(f-.35)+.036*side,.074)*g(f-.364,.127)
       +.0055*line(u-.611+.615*(f-.34)-.036*side,.080)*g(f-.332,.184)
       +.0039*line(u-.714-.57*(f-.38)+.02*c,.074)*g(f-.40,.132)
   const pinch=.0027*line(u-.357+.61*(f-.61),.087)*g(f-.637,.11)
      +.0024*line(u-.491-.59*(f-.63),.066)*g(f-.612,.133)
   const fade=sin(Math.PI*u)**.71
   const wrinkle=.0032*line(u-.194-.27*c+.044*sin(f*9),.046)*g(f-.25,.15)
      +.0046*line(u-.176+.211*(f-.36)+.03*sin(14*f+side),.047)*g(f-.378,.22)
      +.0027*line(u-.55+.073*sin(24*f+side),.045)*g(f-.27,.119)
   const fold=(seatPull*(.25+g(f-.54,.212))+.86*tension+.8*pinch-seamIndent+wrinkle)*fade
   // A double layer over the outer thigh bridges the opening of the pocket.
   // Taper it to the anchored side seam and leave the inside leg unpadded.
   const liner=fade*(.0044*g(f-.524,.138)*g(u-.573-.28*(f-.53),.225)
      +.0025*g(f-.461,.088)*g(u-.473,.19))
   // Match the diagonal of the sewn-in zip on the UV template. Shift
   // the compression wrinkles with pressure, not the zip attachment.
   const zip=t-.180+side*.25*(f-.47656)
   const tape=g((f-.47656)**2,.017)
   const welt=.0019*tape*(g(zip,.012)-.38*g(zip-.022,.018))
   const pull=.0021*g(zip-.008,.024)*g(f-.47656+side*.128,.033)
   const dart=.0027*g(f-.407,.08)*line(zip-.054-.116*(f-.4),.018)
   const shade=clamp(.95+fold*21+8*welt+14*dart-.29*g(u,.27)-.12*g(f-.12,.076)*g(u,.15)-.19*max(0,-sn)-.08*max(0,-c),.47,1)
   colour[3*i]=colour[3*i+1]=colour[3*i+2]=shade
   steps.push({i,k,weights,fold:fold+.82*liner+welt+pull+dart,c,s:sn,flex:(tension-pinch+dart)*fade*.72,edge:fade*g(f-.184,.136)*g(u-.6,.185),f,t})
  }
 }
 // Fair the bias cut before embossing the zip and creases. Fixed edges
 // keep the centre gusset, waistband and the knee panel registered.
 const step=u=>(u=clamp(u,0,1),u*u*(3-2*u))
 const fair=new Float32Array(stride*15)
 const roll=new Float32Array(3*count)
 const profile=tracks.map(({t,s,band})=>{
  const cap=g(t-.517,.157)*band,outer=max(0,s)*band
  const turn=g(t-.65,.13)*band,crest=g(t-.414,.084)*band
  const rise=g(t-.476,.094)*band,glute=g(t-.298,.131)
  // Offsets at the waistband, top of the pocket and upper thigh, in metres.
  return [
   .031*cap+.019*turn,.035*cap+.017*turn+.016*crest,side*.010*outer,
   .018*cap+.012*turn-.013*crest-.010*glute,.033*cap+.014*turn+.014*rise+.004*glute,side*(.014*outer+.008*glute),
   .004*cap-.009*crest-.011*glute,.008*cap+.004*turn+.006*crest-.005*glute,side*(.004*outer+.008*glute)
  ]
 })
 const easeAcross=tracks.map(({t})=>.88*step((t-.12)/.16)*step((.72-t)/.18))
 const blend=tracks.map(({t})=>step((t-.16)/.19)*step((.76-t)/.19))
 const temp=new Float32Array(stride*15)
 const last=Math.ceil(.56*h),push=new Float32Array(last+1),envelope=push.slice()
 const radius=16,kernel=Float32Array.from({length:radius+1},(_,i)=>.5+.5*cos(PI*i/radius))
 const mix=Float32Array.from({length:stride},(_,i)=>.862-.138*side*sin(2*PI*i/n))

 return function fit(hips,body,hip,load,bank,femur,tuck){
  // The trouser front follows the hip to knee axis even in a deep tuck.
  // D runs down the thigh, F faces forward and W points to the outer seam.
  const len=femur.length(),X=femur.x/len,Y=femur.y/len,Z=femur.z/len
  const r=sqrt(X*X+Y*Y),fx=-Y/r,fy=X/r
  const wx=-fy*Z*side,wy=fx*Z*side,wz=r*side
  const dz=hip.z-hips.z
  const dx=hip.x-hips.x,dy=hip.y-hips.y,ca=body.matrix.elements
  for(let k=0;k<=n;k++){
   const {outline:o,band,wrap,root,belly}=tracks[k]
   const base=k*15
   // The top of the yoke tips with the belt. Along the centre seam it
   // stays common to the two legs even when the lead hip swings forward.
   const offX=ca[0]-.605,offY=ca[1]+.795
   const front=(o[0]-.026)*1.34
   temp[base]=o[0]+front*offX*.72*band+.16*dx*band
   temp[base+1]=o[1]+front*offY*.63*band
   temp[base+2]=o[2]*side+.029*ca[6]*band
   temp[base+3]=o[3]+dx*(.035+.32*band)
   temp[base+4]=o[4]+dy*(.1+.35*band)
   temp[base+5]=o[5]*side+.013*bank
   temp[base+6]=o[6]+dx*.82
   temp[base+7]=o[7]+dy*.78+.006*load
   temp[base+8]=o[8]*side+.031*bank
   // Allow the under-seat region to rotate with the thigh. The fixed
   // centreline of the gusset stays shared between the two legs.
   const station=3*at(19,k),lead=.205+.123*band
   temp[base+6]+=lead*(p[station]-hips.x-temp[base+6])
   temp[base+7]+=lead*(p[station+1]-hips.y-temp[base+7])
   temp[base+8]+=lead*(p[station+2]-hips.z-temp[base+8])
   if(wrap){
    // Interpolate the control rings, leaving the waist and the start
    // of the knee panel fixed. The existing tangents blend the joins.
    for(let j=1;j<=2;j++){
     const a=base+3*j,section=j===1?root:belly
     const d=section[0],f=section[1],w=section[2],blend=wrap*(j===1?.83:.92)
     temp[a]+=blend*(dx+d*X+f*fx+w*wx-temp[a])
     temp[a+1]+=blend*(dy+d*Y+f*fy+w*wy-temp[a+1])
     temp[a+2]+=blend*(dz+d*Z+w*wz-temp[a+2])
    }
   }
   // Continue the side of the shorts up beneath the belt. The upper
   // quarter wraps the pelvis, the lower quarter follows the femur.
   if(tuck)for(let i=0;i<9;i++)temp[base+i]+=tuck*profile[k][i]
   const a=3*at(count,k)
   temp[base+9]=p[a]-hips.x
   temp[base+10]=p[a+1]-hips.y
   temp[base+11]=p[a+2]-hips.z
   for(let l=0;l<3;l++)temp[base+12+l]=.25*(p[a+6*stride+l]-p[a-6*stride+l])
  }
  if(tuck){
   // Relax the control curves instead of shrinking the finished thigh.
   // Only the exposed outer quarter of the garment takes the full load.
   for(let pass=0;pass<3;pass++){
    for(let k=0;k<n;k++){
     const k0=k*15,L=(k+n-1)%n*15,R=(k+1)%n*15
     const mix=tuck*easeAcross[k]
     for(let i=3;i<9;i++){
      const point=temp[k0+i]
      fair[k0+i]=point+mix*(.5*(temp[L+i]+temp[R+i])-point)
     }
    }
    for(let k=0;k<=n;k++)for(let i=3;i<9;i++)temp[15*k+i]=fair[15*(k%n)+i]
   }
  }
  for(let i=0;i<steps.length;i++){
   const entry=steps[i],k=15*entry.k,w=entry.weights
   const f=entry.fold+(load+.62*bank*side)*entry.flex
   for(let l=0;l<3;l++)p[3*i+l]=w[0]*temp[k+l]+w[1]*temp[k+l+3]+w[2]*temp[k+l+6]+w[3]*temp[k+l+9]+w[4]*temp[k+l+12]
   // A soft centre dart. The tangents start across the garment at the
   // joined edge, then follow the individual thighs into the bend.
   if(entry.t<.13){
    const q=clamp((entry.t-.016)/.108,0,1)
    const a=clamp((.235-entry.f)/.074,0,1)*(1-q*q*(3-2*q))
    const blend=a*(.77-.48*clamp((.1-entry.f)*17,0,1))
    p[3*i]+=(temp[k]-p[3*i])*.52*blend
    p[3*i+1]+=(temp[k+1]-p[3*i+1])*.48*blend
   }
   // Stretch the fabric over one continuous lumbar panel. A wide arc
   // carries load across the centre, tapering into the legs at the seat.
   if(entry.f<.36&&entry.t<.213){
    const z=p[3*i+2],y=p[3*i+1]+.112*z*bank
    const q=clamp((.127-abs(z))/.062,0,1)
    const t=clamp((y+.11)/.057,0,1)
    const h=clamp((.129-y)/.038,0,1)
    const b=clamp((.34-entry.f)/.09,0,1)
    const u=clamp((.213-entry.t)/.084,0,1)
    const weight=(v)=>v*v*(3-2*v)
    const x=-.144+4.5*(y-.005)**2+1.32*z*z+.069*z+.005*exp(-z*z/.00066)*exp(-((y+.05)**2)/.0034)
    p[3*i]+=(x-p[3*i])*.98*weight(t)*weight(q)*weight(h)*weight(b)*weight(u)
   }
   p[3*i]+=hips.x-.74*entry.c*f
   p[3*i+1]+=hips.y-.66*entry.c*f
   p[3*i+2]+=hips.z+side*(entry.s*f+.002*entry.edge)
  }
  // Round the top of the patch pocket along the thigh. The crosswise
  // curve alone leaves a point where the loaded leg turns out of the hip.
  if(tuck)for(let k=0;k<=n;k++){
   const amount=tuck*blend[k]
   if(!amount)continue
   const stride3=3*stride
   for(let j=1;j<count;j++){
    const i=3*at(j,k),s=Math.min(j,6)*stride3,t=Math.min(j,3)*stride3
    const gain=amount*step(j/9)*step((count-j)/10)
    for(let l=0;l<3;l++){
     const a=i+l
     const target=.13*(p[a-s]+p[a+s])+.25*(p[a-t]+p[a+t])+.24*p[a]
     roll[3*j+l]=p[a]+gain*(target-p[a])
    }
   }
   for(let j=1;j<count;j++){
    const i=3*at(j,k)
    p[i]=roll[3*j];p[i+1]=roll[3*j+1];p[i+2]=roll[3*j+2]
   }
  }
  // Estimate the clearance at the inner thigh against the lowered
  // saddle. Carry the displacement across the leg, then along the seam.
  // Only the last few millimetres compress the cloth against the foam.
  push.fill(0)
  for(let j=18;j<=last;j++){
   let depth=0
   for(let i=3*at(j,0),end=i+3*n;i<end;i+=3){
    const y=p[i+1]+drop,z=p[i+2]*side
    if(y>1.039||y<.89||z>.104)continue
    const x=p[i]-forward
    if(x<-.514||x>-.17)continue
    const a=x+.433,tail=step((x+.514)/.067),nose=step((-.17-x)/.058)
    const width=(.031+.054*exp(-a*a/.0069))*tail*nose
    const pad=width-z,rise=step((1.039-y)/.042)*step((y-.89)/.061)
    const margin=pad>.009?pad:pad>-.009?(pad+.009)**2/.036:0
    depth=max(depth,rise*margin)
   }
   push[j]=depth
  }
  for(let j=3;j<=last;j++){
   let d=0
   for(let k=max(18,j-radius+1);k<=min(last,j+radius-1);k++)d=max(d,push[k]*kernel[abs(j-k)])
   envelope[j]=d
  }
  for(let j=3;j<last-1;j++){
   const d=side*(.39*envelope[j]+.225*(envelope[j-1]+envelope[j+1])+.08*(envelope[j-2]+envelope[j+2]))
   if(d)for(let k=0;k<=n;k++)p[3*at(j,k)+2]+=mix[k]*d
  }
 }
}
