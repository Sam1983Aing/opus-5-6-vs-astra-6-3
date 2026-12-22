import * as T from 'three'
import {line,track} from './trail.js'
import {plate} from './water.js'
import {contact} from './contact.js'
import {velocity} from './pace.js'
import {curl} from './crowns.js'
const {sin,cos,abs,floor,max,min}=Math

// World-space particles are evaluated in closed form. Each sprite is an
// analytic ellipsoid facing the eye. Specular and sky normals stay in world
// space when a frozen camera orbits, even as the projected ellipse changes.
export function spray(world){
 let seed=49815
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const count=14336,geo=new T.InstancedBufferGeometry(),card=new T.PlaneGeometry(2,2)
 geo.setIndex(card.index);geo.setAttribute('position',card.attributes.position)
 const start=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
 const drift=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('origin',start);geo.setAttribute('drift',drift)
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{freeze:{value:0},mountain:plate,chase:{value:new T.Vector3()}},
 vertexShader:`
 attribute vec4 origin,drift;
 uniform float freeze;uniform vec3 chase;
 varying vec2 xy;
 varying vec3 state;
 varying vec3 eye;
 varying vec2 unit;
 void main(){
   vec4 v=modelViewMatrix*vec4(origin.xyz,1.);
   eye=-v.xyz;
   vec3 tail=mat3(modelViewMatrix)*(drift.xyz-chase*.54);
   float rain=step(1.5,drift.w)*(1.-step(2.5,drift.w));
   float mist=step(2.5,drift.w);
   float width=origin.w;
   float shutter=mix(.00086,.0056,rain)*mix(1.,.023,freeze);
   tail.xy+=v.xy*tail.z/max(.3,-v.z);
   float span=min(min(width*mix(2.1,12.,rain),length(tail.xy)*shutter),max(.007,-v.z*.019))*(1.-mist);
   vec2 n=normalize(tail.xy+vec2(.00001));
   v.xy+=mat2(n,vec2(-n.y,n.x))*vec2(position.x*(span+width),position.y*width);
   gl_Position=projectionMatrix*v;
   xy=position.xy;unit=n;
   state=vec3(drift.w,smoothstep(.39,.92,-v.z)*(1.-smoothstep(6.,16.,-v.z)),fract(origin.w*277.));
 }`,
 fragmentShader:`
 varying vec2 xy;
 varying vec3 state;
 varying vec3 eye;
 varying vec2 unit;
 uniform sampler2D mountain;
 void main(){
   float d=dot(xy,xy);
   if(state.x<.5)d*=1.+.137*sin(5.*xy.x+2.*xy.y+state.z*13.)*cos(xy.y*5.);
   if(d>1.)discard;
   vec2 p=mat2(unit,vec2(-unit.y,unit.x))*xy;
   float a=state.y*(1.-smoothstep(.64,1.,d));
   vec3 c;
   if(state.x>2.5){
    a*=.056*(1.-d)*(1.-d);c=vec3(.65,.83,.95);
   }else if(state.x>1.5){
    a*=.29;c=vec3(.76,.94,1.1);
   }else{
    float root=sqrt(max(.001,1.-d));
    vec3 N=normalize(vec3(p,root));
    vec3 V=normalize(eye);
    vec3 R=reflect(-V,N)*mat3(viewMatrix);
    vec3 light=normalize(vec3(.13,.45,-.91));
    float spec=pow(max(0.,dot(R,light)),21.);
    if(state.x>.5){
     // Fine soil and gravel. The largest tumbling pieces use solid meshes.
     float chips=sin(9.*p.x+state.z*12.)*cos(8.*p.y+3.*state.z);
     a*=1.-smoothstep(.51,.85,d*(1.+.36*chips));
     c=vec3(.086,.041,.018)*(.49+state.z+.39*p.y+.31*chips)+spec*.087;
    }else{
     float shine=smoothstep(.2,.97,d);
     float pool=smoothstep(-.16,.74,-R.y);
     vec3 dome=texture2D(mountain,clamp(vec2(.51+.391*R.x,.72+.29*R.y),.22,.98),3.5).rgb;
     float highlight=pow(max(0.,dot(N,normalize(vec3(-.42,.57,.706)))),11.);
     c=mix(vec3(.065,.157,.214)+.42*dome,vec3(.85,1.13,1.27),.58*pool+.24*state.z);
     c+=vec3(1.,.99,.92)*(1.34*highlight+3.61*spec+.51*shine);
     a*=.39+.34*shine+.25*highlight;
    }
   }
   gl_FragColor=vec4(c,a);
 }`})
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=6;world.add(mesh)

 const grit=new T.DodecahedronGeometry(1,0),pos=grit.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),m=.93+.24*cos(x*7-2*y+z)
  pos.setXYZ(i,x*m,y*m-.19*x*z,z*m)
 }
 grit.computeVertexNormals()
 const debris=new T.InstancedMesh(grit,new T.MeshStandardMaterial({color:0x876855,roughness:.48}),320)
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
 debris.frustumCulled=false;world.add(debris)
 const dummy=new T.Object3D(),tint=new T.Color()
 for(let j=0;j<debris.count;j++){
  const q=.28+.71*r()**2
  debris.setColorAt(j,tint.setRGB(q,q*.82,q*.66))
 }
 // Use a stable colour per clod. Slots stay attached to a particle for life.
 const particles=Array.from({length:8640},(_,i)=>[r(),r(),r(),r(),r(),r(),r(),r()])
 const rain=Array.from({length:1510},()=>[r(),r(),r(),r()])
 const paths=Array.from({length:320},()=>({}))
 const wrap=(v,m)=>v-m*floor(v/m)
 const drop={},shortPaths=Array.from({length:144},()=>({}))
 const froth=Array.from({length:3770},()=>[r(),r(),r(),r(),r(),r()])
 debris.instanceColor.setUsage(T.DynamicDrawUsage)
 return (x,t,frozen,inspect)=>{
  const y=track(x),z=line(x)
  const motion=mat.uniforms.chase.value
  motion.set(1,(track(x+.45)-track(x-.45))/.9,(line(x+.45)-line(x-.45))/.9).multiplyScalar(velocity(x))
  mat.uniforms.freeze.value=frozen;mesh.visible=inspect<.996
  debris.visible=mesh.visible
  if(!mesh.visible)return
  let n=0,solids=0
  function put(X,Y,Z,r,v,w,s,id){
   if(r<.0001||n>=count)return
   start.setXYZW(n,X,Y,Z,r*(1-inspect));drift.setXYZW(n++,v,w,s,id)
  }
  for(let i=0;i<paths.length;i++){
   const age=wrap(t+i*.79/paths.length,.79),p=paths[i]
   contact(t-age,!!(i%2),p)
   p.age=age
  }
  for(let i=0;i<particles.length;i++){
   const p=paths[i%paths.length],{age,wet:w,bend,load}=p
   const [a,b,c,d,e,f,g,h]=particles[i]
   if(load<.08||g>.042+w*.53+.45*bend)continue
   const front=!!(i%2),side=e>(.5-.23*bend)?1:-1
   const life=.19+.45*w+.143*c
   if(age>life)continue
   const soil=f<.086+(1-w)*.33
   const mist=f>.965
   const fade=min(1,(life-age)*9,load,age*110)
   let X,Y,Z,vx,vy,vz
   // Particles leave the rim in cohorts, then separate on slightly
   // different paths. The sheet and the loose beads share their origin.
   if(bend>.045&&h>.39&&!mist){
    const birth=t-age
    const release=.034+.155*b
    const lifted=min(release,age)
    curl(p,front,side,a,lifted,birth,drop)
    if(age<release&&drop.w<-.09)continue
    const drift=age-lifted
    const jump=(c-.31)*2.7-(soil?.5:0)
    vx=drop.vx+(e-.64)*3.65
    vy=drop.vy+jump
    vz=drop.vz+side*(d-.32)*3.13
    const scatter=.011+.126*lifted
    X=drop.x-x+vx*drift+scatter*(g-.5)
    Y=drop.y-y+drift*(vy-5.42*drift)+scatter*(d-.5)
    Z=drop.z-z+vz*drift+scatter*(c-.5)
    vy-=10.84*drift
   }else{
    const surge=w*(1+.31*bend)*(soil?.78:1)
    const slant=side*(.19+d*.75+surge*(.71+3.84*c))
    const forward=(front?1.06:-1.38)+(b-.45)*4.3+(front?2.98:1.31)*w
    vx=forward*p.tx-slant*p.tz
    vy=(.48+a*1.04)+(.95+1.76*a)*surge*(1.-.31*c)
    vz=forward*p.tz+slant*p.tx
    X=p.x-x+vx*age+(g-.5)*.18
    Y=p.y-y+.018+age*(vy-5.61*age)
    Z=p.z-z+vz*age+slant*.009
    vy-=11.22*age
   }
   const clearance=Y+(.335-.303*bend)*X
   if(clearance<-.08)continue
   const R=(mist?.036+age*.29:soil?.0028+.012*b**3:.0015+.0063*c**5)*fade*(.71+.34*w)
   if(soil&&d>.61&&solids<320){
    const size=(.0036+.012*h**3)*fade*(1-inspect)
    const q=.21+.67*b*b
    debris.setColorAt(solids,tint.setRGB(q,q*.82,q*.66))
    dummy.position.set(X,Y,Z)
    dummy.rotation.set(a*23+age*17,b*31-age*19,c*5+age*8)
    dummy.scale.set(size*(.73+g),size*(.47+.68*e),size)
    dummy.updateMatrix();debris.setMatrixAt(solids++,dummy.matrix)
   }else put(X,Y,Z,R,vx,vy,vz,mist?3:soil?1:0)
  }
  // Bursts of smaller bubbles gather near both sides of the immersed tire.
  // Some stay in the wash. A smaller number break off above its rising lip.
  if(x%168>47.3&&x%168<56.5){
   for(let i=0;i<shortPaths.length;i++){
    const age=wrap(t+i*.289/shortPaths.length,.289)
    contact(t-age,!!(i%2),shortPaths[i]).age=age
   }
   for(let i=0;i<froth.length;i++){
    const [a,b,c,d,e,f]=froth[i]
    const p=shortPaths[(i*23)%shortPaths.length]
    if(p.bend<.01)continue
    const age=p.age,front=!!(i%2),side=d>.36?1:-1
    if(age>.23+.051*e)continue
    const h=age*(.35+.65*b)
    curl(p,front,side,a,h,t-p.age,drop)
    const dt=age-h,dist=.065+age*.47
    const X=drop.x-x+(drop.vx+2.*(b-.5))*dt+dist*(d-.5)
    const Y=drop.y-y+(drop.vy-5.7*dt)*dt+dist*(c-.66)
    const Z=drop.z-z+(drop.vz+side*e)*dt+dist*(e-.5)
    const rad=(.0023+.0072*f**4)*min(1,p.bend*2,age*49,(.23+.051*e-age)*35)
    put(X,Y,Z,rad,drop.vx,drop.vy,drop.vz,0)
   }
  }
  for(const [a,b,c,d] of rain){
   const X=wrap(24*a-x+.63*t+12,24)-12,Z=wrap(18*b-z-t*.48+9,18)-9
   const Y=wrap(c*10-8.3*t-y+4,10)-4
   const fade=min(1,12-abs(X),9-abs(Z),Y+4,6-Y)
   put(X,Y,Z,fade*(.0012+.0032*d**3),.63,-8.3,-.48,2)
  }
  debris.count=solids;debris.instanceMatrix.needsUpdate=debris.instanceColor.needsUpdate=true
  geo.instanceCount=n;start.needsUpdate=drift.needsUpdate=true
 }
}
