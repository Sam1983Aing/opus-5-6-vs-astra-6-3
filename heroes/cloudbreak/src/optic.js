import * as T from 'three'
// A toric shield in a turned rubber gasket. The original mountain plate
// supplies the warm reflected horizon. Sample it in reflected world space
// rather than screen space so the image rolls when the rider looks ahead.
function mirror(plate){
 const m=new T.MeshPhysicalMaterial({color:0xc3400e,metalness:.81,roughness:.186,
  clearcoat:.74,clearcoatRoughness:.14,side:T.DoubleSide})
 if(!plate)return m
 m.customProgramCacheKey=()=> 'afterlift.goggle.2'
 m.onBeforeCompile=shader=>{
  shader.uniforms.ridgeline={value:plate}
  shader.fragmentShader='uniform sampler2D ridgeline;\n'+shader.fragmentShader
    .replace('#include <opaque_fragment>',`
     vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float edge=1.0-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
     float low=1.-smoothstep(-.63,.22,reflected.y);
     vec2 coord=vec2(.5+.48*reflected.z,.65+.66*reflected.y);
     vec3 plate=texture2D(ridgeline,clamp(coord,vec2(.014),vec2(.986)),1.4).rgb;
     vec3 sunset=mix(vec3(1.52,.38,.046),vec3(1.75,.76,.28),smoothstep(.07,.7,reflected.y));
     vec3 fir=mix(vec3(.15,.018,.018),vec3(.022,.014,.031),low);
     vec3 mirrored=fir+sunset*plate*1.81;
     float iridescence=smoothstep(.145,.9,edge);
     mirrored=mix(mirrored,vec3(.8,.065,.022)*(.3+plate.r),iridescence*.61);
     float flash=smoothstep(.70,1.,dot(reflected,normalize(vec3(.80,.36,-.33))));
     outgoingLight=outgoingLight*.33+mirrored+pow(flash,9.)*vec3(1.,.42,.21)*.93;
     #include <opaque_fragment>
    `)
 }
 return m
}
const {sin,cos,exp,abs,PI}=Math
export function eyewear({shell,graphite,rim,dark,rubber,safety,plate,skin,mesh,p,bolt}){
 const m=mirror(plate)
 const contour=(t,u,step=0,rise=0,depth=0)=>{
  const b=2*t-1,x=abs(b),edge=x**6,high=.017+.005*cos(2.23*b)-.006*x*x
  const nose=.021*exp(-b*b/.018)
  const low=-.083+nose+.019*x*x+.004*edge
  const q=x**11*.006+.002*x*x
  const y=T.MathUtils.lerp(low+q-rise,high-q+rise,u)
  const a=b*(1.165+.024*sin(PI*u)+step-.055*(1-u))
  const r=.0075*sin(PI*u)-.001*(y+.025)*5
  return [.036+(.164+r+depth)*cos(a),y,(.146+depth*.78+r*.76)*sin(a)]
 }
 function bound(a,b,mat){
  for(let s of [0,1]){
   skin(mat,66,3,(t,u)=>contour(t,s,...a.map((n,i)=>T.MathUtils.lerp(n,b[i],u))))
   skin(mat,4,16,(t,u)=>contour(s,u,...a.map((n,i)=>T.MathUtils.lerp(n,b[i],t))))
  }
 }
 // Nose foam, deep vented rim, rolled lip, and recessed lens.
 const edge=[[.09,.008,-.043],[.069,.009,-.018],[.052,.007,-.003],[.026,.004,.002],[.006,.001,.0025],[0,0,0]]
 ;[rubber,dark,graphite,rim,rubber].forEach((g,i)=>bound(edge[i],edge[i+1],g))
 skin(m,68,21,(u,v)=>contour(u,v))
 for(const sign of [-1,1]){
  function frame(t,u,offset){
   const a=.964+.355*t
   return [.036+(.164+offset)*cos(a),-.059+.066*u+.008*t,sign*(.146+offset)*sin(a)]
  }
  // Lateral outrigger joins the lens to the strap at temple level.
  skin(rim,14,6,(t,u)=>frame(t,u,.011))
  for(let q of [0,1]){
   skin(graphite,12,3,(t,u)=>frame(t,q,.012-.016*u))
   skin(rim,4,8,(t,u)=>frame(q,u,.012-.016*t))
  }
  skin(safety,6,3,(t,u)=>frame(.173+.07*t+.113*u,.21+.54*u,.0119))
  skin(graphite,6,3,(t,u)=>frame(.35+.127*t+.113*u,.21+.54*u,.0121))
  for(let j=0;j<2;j++){
   const b=frame(.831,j?.832:.168,.012)
   mesh(p,new T.CylinderGeometry(.003,.003,.002,12).rotateX(Math.PI/2),bolt,...b)
  }
 }
}
