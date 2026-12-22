import {dampPanel,absorb} from './damp.js'
import {clothNormals} from './cloth-normals.js'
import {swatches} from './colours'
import {grain} from './fibres'
import {opening,remap} from './shoulder'
import * as T from 'three'
const {sin,cos,exp,sqrt,PI,abs,max,min}=Math
const tau=2*PI,gauss=(x,w)=>exp(-x*x/(w*w))
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
// A shared tile of interlocking yarns, expressed as tangent-space normals.
// Use the undeformed garment coordinates throughout the turn.
let knit
function weave(){
 if(knit)return knit
 const n=192,pitch=8,h=new Float32Array(n*n),data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=x/pitch,b=y/pitch,i=Math.floor(a),j=Math.floor(b)
  const u=a-i-.5,v=b-j-.5
  const warp=sqrt(max(0,1-(4.45+.42*sin(tau*(i*7+j)/24))*u*u)),weft=sqrt(max(0,1-(4.47+.45*cos(tau*(i-3*j)/24))*v*v))
  const up=(i+j)%3!==2
  h[y*n+x]=max(warp*(up?1:.44),weft*(up?.44:1))*(.945+.038*cos(tau*(a+3*b))+.022*sin(tau*(5*b+2*a)))
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],b=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x]
  const i=4*(y*n+x),r=127/Math.hypot(a,b,1)
  data[i]=128-a*r;data[i+1]=128-b*r;data[i+2]=128+r;data[i+3]=255
 }
 knit=new T.DataTexture(data,n,n);knit.wrapS=knit.wrapT=T.RepeatWrapping
 knit.anisotropy=4;knit.generateMipmaps=true;knit.magFilter=T.LinearFilter;knit.minFilter=T.LinearMipmapLinearFilter
 knit.repeat.set(18,23);knit.needsUpdate=true
 return knit
}
export function cloth(){
 return new T.MeshPhysicalMaterial({vertexColors:true,roughness:.91,sheen:.55,sheenColor:0x706961,
  sheenRoughness:.66,normalMap:weave(),normalScale:new T.Vector2(.44,.44),side:T.DoubleSide})
}
export function jerseyCut(body,mesh){
 const mat=cloth(),map=new T.CanvasTexture()
 mat.map=map;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 absorb(mat)
 const apply=swatches(map,1536,1024,(ctx,dye)=>{
  const pale=true
  ctx.resetTransform();ctx.fillStyle=dye;ctx.fillRect(0,0,1536,1024)
  // A slightly cooler yarn along each side and the lower back.
  // The back and sleeve tops share the original team colour.
  const shadow=ctx.createLinearGradient(0,267,0,984)
  shadow.addColorStop(0,'#19324500')
  shadow.addColorStop(.62,'#1027370c')
  shadow.addColorStop(1,'#191e212b')
  ctx.fillStyle=shadow;ctx.fillRect(0,258,1536,766)
  // Curved raglan seams and ventilated underarm gussets.
  for(const s of [-1,1]){
   ctx.save();ctx.translate(768,0);ctx.scale(s,1)
   function line(path,width,c,dash=[]){
    ctx.lineWidth=width;ctx.strokeStyle=c;ctx.setLineDash(dash);ctx.stroke(new Path2D(path))
   }
   const sleeve='M146 0 Q184 137 298 225 Q370 290 417 320'
   line(sleeve,6,'#2a130c5e');line(sleeve,2,'#fff3cf90',[4,3])
   const flank='M339 186 C247 347 283 547 231 771 Q230 856 195 1030 L507 1030 Q553 612 451 242 Q355 301 339 186Z'
   ctx.fillStyle=pale?'#23313c5b':'#15202b42';ctx.fill(new Path2D(flank));ctx.clip(new Path2D(flank))
   for(let j=150;j<1024;j+=8)for(let i=230;i<510;i+=8){
    ctx.fillStyle='#20160961';ctx.fillRect(i+(j%16)/2,j,3,4)
   }
   line(flank,8,'#38221d90');line(flank,2,'#f3d2a39f',[4,4]);ctx.restore()
  }
  // Slight changes in yarn tone and reflective binding around the sleeve insets.
  ctx.save()
  for(let i=0;i<1536;i+=3){
   ctx.fillStyle='rgba(35,16,8,'+(.019+.009*sin(i*3.14)+.008*sin(i*.2))+')';ctx.fillRect(i,0,1,1024)
  }
  for(const s of [-1,1]){
   ctx.save();ctx.translate(768,0);ctx.scale(s,1)
   const p=new Path2D('M134 0 C168 115 230 173 283 221 Q318 250 360 277')
   ctx.strokeStyle='#3a1c1655';ctx.lineWidth=4;ctx.stroke(p);ctx.setLineDash([4,4]);ctx.strokeStyle='#f4d6bd83';ctx.lineWidth=1.5;ctx.stroke(p)
   ctx.setLineDash([])
   const stripe=new Path2D('M204 97 Q270 201 360 244')
   ctx.strokeStyle='#281d1966';ctx.lineWidth=13;ctx.stroke(stripe)
   ctx.strokeStyle=pale?'#343331':'#fff1d8';ctx.lineWidth=4;ctx.stroke(stripe)
   ctx.restore()
  }
  ctx.restore()
  ctx.fillStyle='#2a262846';ctx.fillRect(0,981,1536,43)
  for(let i=0;i<1536;i+=7){ctx.fillStyle='#eed8bd82';ctx.fillRect(i,988,4,1.6);ctx.fillRect(i,995,4,1.5)}
  // Print into the jersey UVs so the back mark follows every crease.
  ctx.save();ctx.translate(768,157);ctx.scale(4.43,4.68);ctx.translate(-28,0)
  ctx.fillStyle=pale?'#373936':'#fff1d8'
  ctx.fill(new Path2D('M0 34 22 2h10L10 34zm15 0L36 2l20 32H27l6-8h8l-5-9-11 17z'))
  ctx.restore();ctx.save();ctx.translate(768,374);ctx.transform(1,0,-.19,1,0,0)
  ctx.textAlign='center';ctx.font='900 43px Archivo, sans-serif';ctx.fillStyle=pale?'#373936':'#fff1d8';ctx.fillText('CLOUDBREAK',0,0);ctx.restore()
  grain(ctx,1536,1024,614,1.38)
  dampPanel(ctx,'back')
 })
 function paint(dye){
  apply(dye);mat.sheenColor.set(dye).multiplyScalar(.32).addScalar(.081)
 }
 const w=88,h=96,stride=w+1,count=(h+1)*stride
 const rest=new Float32Array(3*count),delta=new Float32Array(3*count),bias=new Float32Array(3*count)
 const shear=new Float32Array(3*count),release=new Float32Array(3*count),uv=[],idx=[],ao=[]
 // y, chest depth, half-width, centre along the curved back
 const tension=new Float32Array(count),spineFlex=new Float32Array(count)
 const form=new Float32Array(3*count),weights=new Float32Array(count),shade=new Float32Array(count),rise=new Float32Array(count)
 const guides=[[-.014,.106,.127,-.004],[-.007,.151,.17,-.006],[.001,.158,.175,-.007],[.015,.154,.172,-.008],
 [.06,.143,.165,-.018],[.105,.132,.154,-.03],[.158,.134,.157,-.043],[.218,.128,.157,-.052],
 [.3,.125,.173,-.06],[.37,.129,.189,-.058],[.425,.135,.202,-.046],[.481,.128,.209,-.031],
 [.523,.119,.202,-.014],[.55,.102,.19,.001],[.568,.086,.163,.012],[.58,.084,.119,.014],[.59,.079,.079,.016]]
 function row(y){
  let j=0
  while(j<guides.length-2&&y>guides[j+1][0])j++
  const a=guides[j],b=guides[j+1],d=guides[max(0,j-1)],e=guides[min(guides.length-1,j+2)],s=b[0]-a[0],f=(y-a[0])/s
  return [1,2,3].map(i=>a[i]+(b[i]-a[i])*f*f*(3-2*f)+f*(1-f)*s*((1-f)*(b[i]-d[i])/(b[0]-d[0])-f*(e[i]-a[i])/(e[0]-a[0])))
 }
 for(let j=0;j<=h;j++){
  for(let k=0;k<=w;k++){
   const [jj,kk]=remap(j,k),t=jj/h,y=-.014+.604*t
   const [a,b,x]=row(y)
   const q=j*stride+k,u=kk/w,phi=u*tau,c=cos(phi),s=sin(phi)
   // Diagonal tension from the shoulder blades to the pinned waist.
   const flank=s*s,back=max(0,-c),belly=max(0,c)
   const panel=gauss(y-.22,.143)
   const f=(d,r)=>gauss(d,r)-.68*gauss(d-r*1.19,r*.75)
   const tuck1=y-.113-.034*sin(2*phi+.64)-.017*s
   const tuck2=y-.168+.045*sin(phi+.1)-.013*sin(4*phi+1)
   const beltLoad=gauss(y-.149,.126)
   const rearSeam=gauss(s+.54,.32)*back
   const rightPull=f(y-.147-.074*s-.012*sin(3*phi),.023)*gauss(s-.37,.59)
   const leftPull=f(y-.216+.073*s-.17*flank,.019)*gauss(s+.46,.41)
   const sideBand=.011*rightPull+.008*leftPull-.005*rearSeam*f(tuck1,.017)
   const fold=(.0066*f(tuck1,.018)+.006*f(tuck2,.026)+.0047*f(y-.228+.088*s-.021*cos(3*phi),.023))*(.69+.18*flank+.1*belly)+sideBand
   const pinch=gauss(y-.168,.067)*(.0039*sin(11*phi+7*y)+.0027*cos(16*phi+24*y))
   const drape=.007*f(y-.294+.148*s+.016*c,.021)*gauss(s-.32,.55)+.008*f(y-.285-.11*s,.018)*gauss(s+.67,.38)
   const looser=.009*gauss(y-.162,.069)*(.42+back)+.009*gauss(y-.28,.09)*belly
   const twist=(.0048*sin(phi*9+y*12)+.0035*sin(13*phi-4*y)+.0029*sin(17*phi+7*y))*(.42+.74*flank)*panel
   const spine=gauss(s+.035*cos(8*y),.167)
   const scapula=gauss(abs(s)-.54,.23)*gauss(y-.435+.088*(abs(s)-.5),.071)
   const trapezius=.009*gauss(y-.568+.074*abs(s),.046)*gauss(abs(s)-.46,.4)*(1-smooth(y,.565,.59))
   const blade=back*(trapezius+.012*scapula-.0056*spine*gauss(y-.405,.12)+.0031*gauss(y-.381,.078))+.0042*flank*f(y-.372+.075*c,.022)
   const pull=.0057*f(y-.396+.105*s,.018)*flank+.0045*f(y-.502+.079*c,.018)*flank
   // A staggered set of folds pools between the back of the belt and
   // the underarm vent. Keep the silhouette round even where ridges cross.
   const relaxed=fold+pinch+drape+.88*twist+pull+.0027*f(y-.291-.108*s-.04*c,.014)*back
   const wrinkle=(looser+blade+.018*Math.tanh(relaxed/.018))*smooth(y,.067,.102)+.0025*sin(8*phi+y*17)*gauss(y,.036)
   const lift=.0075*panel*(back+.3*flank)*(.7+flank)*sin(5*phi+21*y)*smooth(y,.085,.135)
   const wind=.0057*panel*s*cos(5*phi+25*y)*smooth(y,.091,.141)
   // Return the bottom two rows into the waistband, lift the front for hip flexion.
   const hem=(.038*flank+.046*belly+.005*sin(3*phi))*gauss(y,.078)+(j===0?.019:0)
   const strap=(.012*flank+.005*back)*gauss(y-.062,.047)
   // When the front wheel drops the shoulder pulls first. Yarn tension
   // travels down either side of the spine, held by the belt at the hem.
   const float=smooth(y,.082,.133)*(1-smooth(y,.389,.55))
   const crease1=.008*float*(.84*back+.33*flank)*sin(5*phi+34*y+.5*sin(4*phi))
   const crease2=.0067*float*(.75*back+.32)*cos(5*phi+31*y+.41*sin(4*phi))
   const billow=.0064*back*beltLoad*smooth(y,.06,.119)
   const fan=.0043*back*gauss(y-.368,.100)*smooth(abs(s),.18,.76)*(1-smooth(y,.432,.558))
   const upper=fan*f(y-.389+.134*(abs(s)-.42)+s*.014,.025)
   shear.set([c*(crease1+billow+upper),.28*crease2+.0015*s*float,s*(crease1+.5*upper)],3*q)
   const free=fan*f(y-.353+.118*(abs(s)-.47)+s*.01,.020)
   release.set([c*(crease2+free),.24*crease1-.001*float,s*(crease2+.75*free)],3*q)
   // Roll the shoulder girdle toward the bars around a shorter central
   // neckline. The collar dips at the nape between the two shoulder blades.
   const top=smooth(y,.378,.559),rim=smooth(y,.486,.59)
   const cap=gauss(y-.495,.078),armhole=smooth(abs(s),.34,.92)
   weights[q]=smooth(y,.394+.051*armhole,.59)
   // Flatten the line from the pack across the shoulder blades when
   // braced over the bars. Carry the change out to the armhole seam.
   const bladeLift=.011*back*gauss(y-.462,.075)*smooth(abs(s),.22,.71)
   const panelBack=smooth(-c,-.18,.63)
   const plane=panelBack*(.040*gauss(y-.418,.154)+.030*gauss(y-.479,.085))*(1-smooth(y,.526,.59))
   // Spread the tension of the pack across the rear panel. The fabric
   // still flexes at the ribs, with smaller ripples along the spine.
   const stretch=smooth(-c,.22,.85)*smooth(y,.065,.143)*(1-smooth(y,.451,.537))
   const depth=.171-.044*smooth(y,.191,.5)
   const target=-depth+.131*(1+c)
   const ease=.80*stretch
   const straighten=ease*(target-(x+(a+wrinkle-strap)*c+plane-bladeLift))
   tension[q]=.78*stretch
   // Compress at the rib cage between the pack and the shoulder yoke.
   spineFlex[q]=(.005*back-.003*belly)*gauss(y-.349,.13)*smooth(y,.135,.25)*(1-smooth(y,.427,.54))
   rise[q]=.013*gauss(y-.515,.056)*back*(1-smooth(y,.547,.59))-.51*plane
   const neck=gauss(y-.59,.035)
   // Let the raglan seam follow the shoulder. Leave the collar and
   // pack fixed and fade the change across the two shoulder blades.
   const wrap=.013*armhole*gauss(y-.466,.112)*(1-rim)
   form[3*q]=wrap+plane+straighten-.025*rim-.003*top*armhole*(1-rim)-bladeLift+.010*belly*cap*(1-rim)
   const underarm=gauss(y-.397,.069)*armhole
   form[3*q+1]=.011*underarm+.006*armhole*cap*(1-neck)-.022*rim-.031*rim*back+.018*belly*rim
   // Spread the load along the diagonal from the belt to the far
   // shoulder. Keep the free folds around the belly and side vents.
   const taut=smooth(-c,.31,.7)*smooth(y,.135,.30)*(1-smooth(y,.40,.51))
   form[3*q+2]=s*((.006*cap+.005*top-.005*underarm)*(1-rim)-.62*taut*(wrinkle-looser-blade))
   rest.set([x+(a+wrinkle-strap)*c,y+hem,(b+wrinkle-strap)*s],3*q)
   delta.set([lift*c,lift*.24,lift*s],3*q);bias.set([wind*c,wind*.13,wind*s],3*q)
   const occlusion=(j===0?.29:1)*(.96+max(-.29,min(.064,(wrinkle-looser)*22)))*(1-.37*gauss(y-.064,.036))*(1-.106*flank*gauss(y-.46,.09))*(1-.19*belly)
   // Fade the occlusion beneath the full-face rim out across the clavicle.
   // Measure the drop and the width of the panel in garment space.
   const overhang=max(0,(b-.080)*abs(s))
   const falloff=(.59-y)**2+overhang*overhang*.52
   shade[q]=(.57+.11*belly)*exp(-falloff/.00154)+.17*exp(-falloff/.00014)
   ao.push(occlusion,occlusion,occlusion);uv.push(1-u,t)
   if(j&&k&&!opening(j,k))idx.push(q-stride-1,q-1,q-stride,q-stride,q-1,q)
  }
 }
 const g=new T.BufferGeometry(),buf=new Float32Array(rest)
 g.setIndex(idx);g.setAttribute('position',new T.BufferAttribute(buf,3).setUsage(T.DynamicDrawUsage))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(ao,3))
 g.computeVertexNormals();mesh(body,g,mat)
 const rotation=Float32Array.from({length:h+1},(_,i)=>smooth(i/h,.182,.89))
 let previous=0
 function shape(d,hit,twist,ripple,echo,air=0,lift=0,fall=0,load=0,bank=0,tuck=0,nape,climb=0){
  const phase=tau*d/168
  const a=.165*sin(37*phase)+1.17*ripple+.21*(hit-.5),b=.23*sin(37*phase-1.26)+.17*sin(64*phase+.7)+1.32*echo
  const close=Math.tanh(2.3*lift+.49*load+7.8*air+.36*bank)
  const open=Math.tanh(2.47*fall+2.2*echo+.47*bank-.26*load)
  const flex=Math.tanh(3*load+2.1*echo+1.34*lift-.93*fall)
  for(let j=0;j<=h;j++){
   const angle=rotation[j]*twist,c=cos(angle),s=sin(angle)
   for(let k=0;k<=w;k++){
    const i=3*(j*stride+k)
    const x=tuck?rest[i]+tuck*(form[i]+climb*rise[j*stride+k]+flex*spineFlex[j*stride+k])
     +(a*delta[i]+b*bias[i]+close*shear[i]+open*release[i])*(1-tuck*tension[j*stride+k])
     :rest[i]+a*delta[i]+b*bias[i]+close*shear[i]+open*release[i]
    const z=rest[i+2]+tuck*form[i+2]+a*delta[i+2]+b*bias[i+2]+close*shear[i+2]+open*release[i+2]
    buf[i]=x*c+z*s;buf[i+2]=z*c-x*s;buf[i+1]=rest[i+1]+tuck*form[i+1]+a*delta[i+1]+b*bias[i+1]+close*shear[i+1]+open*release[i+1]
   }
  }
  if(tuck!==previous){
   const attr=g.attributes.color
   for(let k=72*stride;k<count;k++){
    const value=ao[3*k]*(1-tuck*shade[k])
    attr.setXYZ(k,value,value,value)
   }
   attr.needsUpdate=true
   previous=tuck
  }
  const phaseAtRim=tuck&&nape.seat(buf,weights,tuck,twist)
  g.attributes.position.needsUpdate=true;clothNormals(g)
  return phaseAtRim
 }
 return {paint,shape}
}
