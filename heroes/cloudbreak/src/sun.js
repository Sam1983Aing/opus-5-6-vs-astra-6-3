import * as T from 'three'
import {height,line,track,clearing} from './trail.js'
const {abs,min,max,floor,sin,cos}=Math
export const sunlight=new T.Vector3(-.755,.338,.52).normalize()

// Warm light passes through small breaks in the canopy. Each volume has
// a fixed axis in the pass and a ground anchor that repeats with the trail.
export function sunbreaks(world){
 let seed=53101
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const volume=new T.InstancedBufferGeometry()
 const strip=new T.PlaneGeometry(2,2,1,5)
 volume.setAttribute('position',strip.attributes.position)
 volume.setIndex(strip.index)
 const points=[],shape=[]
 for(let i=0;i<43;i++){
  const x=(i+r())*168/43,side=r()>.49?1:-1,d=side*(3.1+16*r())
  const gap=clearing(x)
  if(gap>.77&&r()<.87)continue
  const light=(.47+.53*r())*(1-.53*gap)
  const beams=2+floor(r()*3)
  for(let j=0;j<beams;j++){
   const X=x+r()*2.8,Z=d+1.48*r()
   const h=height(X,Z)+1.49+r()*.74
   points.push(X,h,line(X)+Z,28.+17.*r())
   shape.push(j===0?1.1+1.07*r():.12+.84*r(),r()*6.28,light*(.56+r()*.45),r())
  }
 }
 volume.setAttribute('foot',new T.InstancedBufferAttribute(Float32Array.from(points),4))
 volume.setAttribute('beam',new T.InstancedBufferAttribute(Float32Array.from(shape),4))
 volume.instanceCount=shape.length/4
 const offset={value:new T.Vector3()},time={value:0},light={value:sunlight}
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,uniforms:{offset,time,light},
 vertexShader:`
  attribute vec4 foot,beam;
  varying vec4 parameters;
  varying vec2 side;
  uniform vec3 offset,light;
  uniform float time;
  void main(){
   vec3 base=foot.xyz-offset;
   float shift=floor((base.x+84.)/168.)*168.;
   base.x-=shift;base.y+=.335*shift;
   float q=position.y*.5+.5;
   vec3 n=normalize(cross(light,base-cameraPosition));
   float z=dot(normalize(base-cameraPosition),light);
   float facing=.19+.34*abs(z)+.47*max(0.,z);
   float d=position.x*beam.x*(1.-.36*q);
   float breathe=sin(beam.y+time*.84);
   vec3 p=base+light*q*foot.w+n*(d+.048*breathe);
   vec4 eye=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*eye;
   float fade=(1.-smoothstep(32.,47.,length(base)))*facing;
   parameters=vec4(beam.y+.16*breathe,beam.z*fade,-eye.z,beam.w);
   side=vec2(position.x,q);
  }`,
 fragmentShader:`
  varying vec4 parameters;
  varying vec2 side;
  void main(){
   float d=side.x,depth=parameters.z;
   float feather=exp(-4.4*d*d)*(1.-smoothstep(.72,1.,abs(d)));
   float thickness=smoothstep(.0,.19,side.y)*(1.-smoothstep(.62,1.,side.y));
   float w=smoothstep(4.6,8.2,depth)*(1.-smoothstep(23.,44.,depth));
   float branch=.81+.12*sin(11.*d+parameters.x)+.07*cos(d*26.+parameters.w*16.);
   float dust=thickness*feather*w*branch*parameters.y;
   gl_FragColor=vec4(vec3(.222,.157,.076),dust);
  }`})
 const mesh=new T.Mesh(volume,material)
 mesh.renderOrder=2;mesh.frustumCulled=false;world.add(mesh)
 return (x,t)=>{
  const u=x-168*floor(x/168)
  offset.value.set(u,track(u),line(u))
  time.value=t
 }
}
