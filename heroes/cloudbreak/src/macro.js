import * as T from 'three'

// Reuse the lights that define the weather. As the camera gets close,
// slide the fill up and to the right of the lens, just like a bounce card.
// A warm strip from the other side separates the rotor and chain from
// the darker forest without taking the trail out of the shot.
export function productLight(world,fill,hem,glint,gold){
 const white=new T.Color(0xfff8ee),cool=fill.color.clone()
 const side=glint.position.clone(),front=fill.position.clone()
 const edge=new T.Vector3(),bounce=new T.Vector3()
 const rim=glint.color.clone(),blue=new T.Color(0xc4eaff)
 const finish=gold.roughness
 let engaged=false
 return (eye,zoom)=>{
  if(!zoom&&!engaged)return
  engaged=zoom>0
  const a=T.MathUtils.smoothstep(zoom,.08,.96)
  bounce.set(.57,.34,1.0).normalize().applyQuaternion(eye.quaternion).multiplyScalar(7)
  edge.set(-.88,.48,-.58).normalize().applyQuaternion(eye.quaternion).multiplyScalar(7)
  fill.position.copy(front).lerp(bounce,a)
  glint.position.copy(side).lerp(edge,a)
  fill.color.copy(cool).lerp(white,a)
  glint.color.copy(rim).lerp(blue,a)
  fill.intensity=T.MathUtils.lerp(fill.intensity,2.94,a)
  glint.intensity=T.MathUtils.lerp(glint.intensity,4.29,a)
  hem.intensity=1.18+.46*a
  world.environmentIntensity=.59+.52*a
  gold.roughness=finish*(1-.19*a)
 }
}

// The camera provides the distance to the component in eye space.
// Compare each sample with that plane in metres, not raw depth units.
// Sharp edges in front of a blurred pixel must not bleed into it.
export const closeFocus=`
 uniform highp sampler2D rangeMap;
 uniform vec4 optics;
 float depthM(vec2 p){
  float d=texture2D(rangeMap,p).r;
  return optics.x*optics.y/(optics.y-d*(optics.y-optics.x));
 }
 vec3 rack(vec3 sharp,vec2 uv){
  if(optics.w<=.001)return sharp;
  float d=depthM(uv),difference=d-optics.z;
  float tolerance=.052+optics.z*.046;
  float interval=max(0.,abs(difference)-tolerance);
  float coc=clamp(interval/max(d,.27),0.,1.);
  float aperture=optics.w*min(1.,aspect*1.26);
  float radius=aperture*min(.012,coc*.029);
  if(difference<0.)radius*=.64;
  float focal=smoothstep(.0,.0026,radius);
  vec3 result=sharp;
  if(focal>.005){
   float angle=6.2832*hash(gl_FragCoord.xy);
   vec2 dir=vec2(cos(angle),sin(angle));
   vec2 iris=radius*vec2(1./aspect,1.);
   vec3 sum=sharp*.58;
   float total=.58;
   for(int i=0;i<19;i++){
    float scale=sqrt((float(i)+.5)/19.);
    vec2 q=uv+dir*iris*scale;
    float sampleD=depthM(q);
    float coverage=smoothstep(tolerance,tolerance+.06,abs(sampleD-optics.z));
    float weight=coverage*smoothstep(-.064,-.007,(sampleD-optics.z)*sign(difference));
    vec3 rgb=texture2D(base,q).rgb;
    float glitter=1.+.44*min(1.,max(rgb.r,max(rgb.b,rgb.g)));
    total+=weight*glitter;
    sum+=rgb*weight*glitter;
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
   }
   result=mix(sharp,sum/total,focal);
  }
  // Reduce distant contrast as the focus comes forward.
  return result*mix(1.,.74,optics.w*smoothstep(.24,1.35,difference));
 }
`

