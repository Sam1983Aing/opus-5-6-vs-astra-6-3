import * as T from 'three'
// Project a short exposure with the actual hub transform, including
// the loaded fork, moving rear axle and rider lean. All distances in m.
export function shutter(bike){
 const front=bike?.getObjectByName('front'),rear=bike?.getObjectByName('rear')
 const vp=new T.Matrix4(),m=new T.Matrix4()
 const locate=new T.Vector3(),normal=new T.Vector3()
 const frontDisk={value:new T.Matrix3()},rearDisk={value:new T.Matrix3()}
 const frontPlane={value:new T.Matrix3()},rearPlane={value:new T.Matrix3()}
 const shutterTravel={value:new T.Vector2()}
 function fit(eye,wheel,project,plane){
  locate.setFromMatrixPosition(wheel.matrixWorld).sub(eye.position).normalize()
  normal.setFromMatrixColumn(wheel.matrixWorld,2).normalize()
  const facing=Math.abs(locate.dot(normal))
  if(facing<.23)return 0
  const a=m.multiplyMatrices(vp,wheel.matrixWorld).elements
  project.value.set(
   .5*(a[0]+a[3]),.5*(a[4]+a[7]),.5*(a[12]+a[15]),
   .5*(a[1]+a[3]),.5*(a[5]+a[7]),.5*(a[13]+a[15]),
   a[3],a[7],a[15])
  plane.value.copy(project.value).invert()
  return T.MathUtils.smoothstep(facing,.23,.63)
 }
 function update(eye,distance){
  const d=shutterTravel.value
  if(!front||!rear||distance<.0001){d.set(0,0);return}
  vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
  d.set(distance*fit(eye,front,frontDisk,frontPlane)/.377,
        distance*fit(eye,rear,rearDisk,rearPlane)/.358)
 }
 return {uniforms:{frontDisk,rearDisk,frontPlane,rearPlane,shutterTravel},update}
}
export const motion= `
 uniform mat3 frontDisk,rearDisk,frontPlane,rearPlane;
 uniform vec2 shutterTravel;
 vec3 turning(vec3 c,vec2 uv,mat3 toScreen,mat3 toHub,float theta,float R){
  if(theta<.0009)return c;
  vec3 p=toHub*vec3(uv,1.);
  if(p.z<=.001)return c;
  float z=1./p.z;
  vec2 xy=p.xy*z;
  float r2=dot(xy,xy);
  if(r2>R*R||r2<.0016)return c;
  float r=sqrt(r2);
  float a=smoothstep(.04,.122,r)*(1.-smoothstep(R-.019,R,r));
  float d=depthM(uv)-z;
  // The far side can be seen between the spokes. Keep the foreground
  // sharp, in particular the rider's shoe, chainstay and brake.
  float protect=smoothstep(-.058,-.036,d);
  if(protect<.01)return c;
  vec3 tangent=toScreen*vec3(-xy.y,xy.x,0.);
  vec2 delta=(tangent.xy-uv*tangent.z)*(theta/z);
  float px=length(delta/inv);
  a*=smoothstep(.48,2.41,px);
  if(a<.003)return c;
  delta*=min(1.,10./max(px,.001));
  vec3 sum=c*1.6;
  float total=1.6;
  float surface=1.-smoothstep(.039,.082,d);
  for(int i=-5;i<=5;i++){
   if(i==0)continue;
   float phase=float(i)/11.;
   vec2 q=uv+phase*delta;
   float t=depthM(q)-z;
   float nearSpoke=1.-smoothstep(.047,.078,abs(t));
   float w=max(nearSpoke,surface)*smoothstep(-.061,-.038,t)*(1.-.49*phase*phase);
   vec3 sampleColor=texture2D(base,q).rgb;
   sum+=mix(c,sampleColor,w);
   total+=1.;
  }
  return mix(c,sum/total,.81*a*protect);
 }`

