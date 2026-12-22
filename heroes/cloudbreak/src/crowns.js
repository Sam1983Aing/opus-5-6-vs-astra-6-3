import * as T from 'three'
import {line,track,loop} from './trail.js'
import {plate} from './water.js'
import {contact} from './contact.js'

const {sin,cos,abs,min,max}=Math
// The same curl model is used by the film and by the bright drops that
// detach from its lip. All waves are evaluated at the time of ejection.
export function curl(p,front,side,u,age,abscissa,o){
 const r=2*u-1,round=1-r*r
 const phase=abscissa*14+(front?1.71:.5)+side*3.7
 const chop=sin(12*u+phase)+.47*sin(31*u-phase*1.31)+.31*sin(61*u+phase*.41)
 const energy=1-.36*(1-p.bend)
 const rim=(front?.69:.61)+.16*round+.132*chop+.051*cos(82*u+phase*1.8)
 const pulse=.79+.21*cos(abscissa*13.6+3.52)
 const jet=.31*cos(6.7*u+side*1.3+phase*.21)+.105*sin(89*u+phase)
 const lift=(front?1.69:2.14)+1.11*round+.54*chop+jet+.39*side+.51*pulse
 const sideSpeed=(1.66+2.07*round+.39*chop+.29*cos(11*u+phase*.63))*side*(side>0?1.06:.82)
 const reach=(front?4.32:2.88)+(front?2.79:3.81)*r+.46*chop
 // Spread along the immersed portion of the tire, then curl the leading
 // lip outwards as water leaves the sidewall and returns under gravity.
 const along=.191*r+age*reach
 const d=side*(.041+.066*round+.012*chop)+age*sideSpeed*energy
 const h=.014+.022*r*r+.021*round+age*(lift*energy-5.61*age)
 o.x=p.x+along*p.tx-d*p.tz
 o.z=p.z+along*p.tz+d*p.tx
 o.y=p.y+h
 o.w=rim-age/(front?.258:.285)
 o.cover=p.bend*min(1,round*4.6)*max(0,1-.79*age/.28)
 o.phase=phase
 o.vx=reach*p.tx-sideSpeed*p.tz
 o.vz=reach*p.tz+sideSpeed*p.tx
 o.vy=lift-11.22*age
 return o
}
function turbulence(){
 let seed=348
 const buffer=Uint8Array.from({length:128*128},()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed>>>24})
 const map=new T.DataTexture(buffer,128,128,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 return map
}
export function crowns(world){
 const width=88,length=35,count=6*(width+1)*(length+1)
 const points=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const film=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 const geo=new T.BufferGeometry(),indices=[]
 geo.setAttribute('position',points);geo.setAttribute('film',film)
 for(let k=0;k<6;k++)for(let i=1;i<=length;i++)for(let j=1;j<=width;j++){
  const p=(k*(length+1)+i)*(width+1)+j
  indices.push(p-width-2,p-width-1,p,p-width-2,p,p-1)
 }
 geo.setIndex(indices)
 const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
 uniforms:{mountain:plate,grain:{value:turbulence()}},
 vertexShader:`attribute vec4 film;varying vec4 F;varying vec3 P;
 void main(){F=film;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec4 F;varying vec3 P;
 uniform sampler2D mountain,grain;
 float noise(vec2 u){return texture2D(grain,u/128.).r;}
 void main(){
  vec3 view=normalize(cameraPosition-P);
  vec3 N=normalize(cross(dFdx(P),dFdy(P)));
  if(dot(N,view)<0.)N=-N;
  vec2 q=F.xy;
  float lace=noise(q)*.56+noise(q*2.7)*.31+noise(q*7.1)*.13;
  float strand=noise(q*vec2(5.7,.52)+8.*lace)*.68+noise(q*vec2(12.,2.1))*.32;
  float lobes=noise(q*vec2(.71,1.26)+lace*2.31);
  float m=F.z+.58*(lace-.48)+.24*(strand-.5)+.25*(lobes-.5)-.063;
  float edge=1.-smoothstep(-.006,.077,abs(m));
  float holes=smoothstep(.19,.37,lace*.6+.4*lobes+.21*F.z);
  float body=smoothstep(-.036,.043,m)*holes;
  float alpha=body*F.w;
  if(alpha<.001)discard;
  float scatter=pow(clamp(1.-dot(view,N),0.,1.),3.);
  vec3 R=reflect(-view,N);
  vec3 sky=texture2D(mountain,clamp(vec2(.58+.31*R.x,.68+.36*R.y),.12,.99),2.8).rgb;
  float hot=pow(max(0.,dot(R,normalize(vec3(.13,.57,-1.)))),25.);
  float flash=pow(max(0.,dot(R,normalize(vec3(-.755,.338,.52)))),41.);
  float aeration=.10*smoothstep(.13,.67,F.z);
  float foam=smoothstep(.49,.79,lace*.43+strand*.47+.1*lobes+.125*edge+.07*scatter+aeration);
  float rim=clamp(.42*edge+.55*scatter+foam,0.,1.);
  vec3 liquid=mix(vec3(.068,.145,.175)+sky*vec3(.35,.51,.62),vec3(1.13,1.47,1.59),rim);
  liquid+=vec3(1.,.98,.88)*(hot*2.4+.47*edge*foam);
  liquid+=flash*vec3(2.3,1.29,.48);
  gl_FragColor=vec4(liquid,alpha*(.41+.36*rim+.31*edge));
 }`})
 const mesh=new T.Mesh(geo,material);mesh.renderOrder=5;mesh.frustumCulled=false;world.add(mesh)
 const patch={},out={},frontPatch={},rearPatch={},strip=width*length*6
 // The tire pushes an irregular bow wave across the waterline. Continue
 // this low collar into the wake to give the rising film a broken base.
 function bow(p,X,Y,Z,t,front,inspect,base){
  const k=front?4:5
  const slope=(track(p.x+.22)-track(p.x-.22))/.44
  const power=p.wet*(.36+.64*p.bend)
  const yaw=front?1:-1
  const phase=t*31+13*yaw
  for(let j=0;j<=width;j++){
   const u=j/width,a=6.2831853*u
   const f=cos(a),side=sin(a)
   const uneven=.24*sin(5*a+phase)+.15*sin(13*a-phase*.61)+.17*cos(19*a-phase*1.31)
   const surge=.79+.137*f+.21*abs(side)+uneven*.69
   const radius=(.273+.083*side+.084*uneven)*power
   for(let i=0;i<=length;i++){
    const v=i/length
    const roll=Math.exp(-(((v-.502-.14*uneven)/.218)**2))
    const crest=roll*(.063+.124*uneven+.036*abs(side))+.012*sin(v*14.+phase+sin(a*7))
    const d=side*(.026+radius*v+.036*roll)
    const axial=f*(.088+(.236*v+.067*roll)*power)-.07*v*(1.-f)
    const dx=axial*p.tx-d*p.tz
    const h=(.017+crest*surge)*power+dx*slope
    const idx=base+i*(width+1)+j
    points.setXYZ(idx,p.x-X+dx,p.y-Y+h,p.z-Z+axial*p.tz+d*p.tx)
    const fill=(.525+.17*roll+.29*uneven-.49*v)
    film.setXYZW(idx,u*22+3*k,t*27+v*7,fill,p.wet*.83*(1-inspect)*min(1,5*(1-v))*min(1,19*v))
   }
  }
 }
 return (x,t,inspect)=>{
  const delta=loop(x)-51
  contact(t,true,frontPatch)
  contact(t,false,rearPatch)
  const rising=delta>-3.56&&delta<5.49
  mesh.visible=inspect<.997&&(rising||max(frontPatch.wet,rearPatch.wet)>.015)
  if(!mesh.visible)return
  const y=track(x),z=line(x)
  geo.setDrawRange(rising?0:4*strip,(rising?6:2)*strip)
  let p=0
  const size=(width+1)*(length+1)
  bow(frontPatch,x,y,z,t,true,inspect,4*size)
  bow(rearPatch,x,y,z,t,false,inspect,5*size)
  if(rising)for(let k=0;k<4;k++){
   const front=k<2,side=k%2?1:-1
   for(let i=0;i<=length;i++){
    const v=i/length,age=.27*v
    contact(t-age,front,patch)
    for(let j=0;j<=width;j++){
     const u=j/width
     curl(patch,front,side,u,age,t-age,out)
     points.setXYZ(p,out.x-x,out.y-y,out.z-z)
     film.setXYZW(p++,u*17+k*7,(t-age)*68+k*8,out.w,out.cover*(1-inspect))
    }
   }
  }
  if(!rising){
   points.addUpdateRange(4*size*3,2*size*3)
   film.addUpdateRange(4*size*4,2*size*4)
  }
  points.needsUpdate=film.needsUpdate=true
 }
}
