import {shutter,motion} from './shutter.js'
import {closeFocus} from './macro.js'
import {sunlight} from './sun.js'
import * as T from 'three'
import {timeAt,lapSeconds} from './pace'
import {pools} from './water'
const {min,max,sin,cos,abs,hypot,ceil,atan2}=Math
const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp

// This film lives between the camera and the scene. Quantities in red, green
// and blue measure the height of a bead, suspended soil, and the wet footprint.
// Adding the fields before lighting lets touching droplets merge and divide.
const fieldVertex=`
 uniform float aspect;
 attribute vec4 drop,flow;
 varying vec2 xy;
 varying vec4 params;
 void main(){
   xy=position.xy;
   vec2 q=xy*drop.zw;
   float c=cos(flow.x),s=sin(flow.x);
   q=mat2(c,s,-s,c)*q;
   gl_Position=vec4(2.*(drop.xy+q/vec2(aspect,1.))-1.,0.,1.);
   params=flow;
 }`
const fieldFragment=`
 varying vec2 xy;
 varying vec4 params;
 void main(){
   vec2 p=xy;
   float soil=params.y,seed=params.w;
   float x=p.x;
   p.x+=.056*sin(4.1*p.y+seed)+.018*sin(9.4*p.y-1.1*seed);
   p.y+=.032*cos(7.*x+seed)+.068*x*x;
   // Small-scale breakup belongs to the soil, not clean water.
   float lumps=.17*sin(11.*p.x+seed+3.*p.y)*cos(9.*p.y-seed)
               +.1*cos(22.*p.y+7.*p.x-seed)*sin(18.*p.x+seed);
   float clump=sin(5.2*p.x+seed)*cos(4.2*p.y-.3*seed);
   float rind=.13*sin(26.*p.x+seed-4.*p.y)*cos(17.*p.y+seed+7.*p.x);
   float strength=soil*(.46+.54*smoothstep(.1,.6,soil));
   float h=max(0.,1.-dot(p,p)*(1.34+.25*p.y+strength*(.28+lumps*2.33+.43*clump+rind)));
   if(h==0.)discard;
   // The body sticks, the thin watery ring round it can drain away.
   float sediment=soil*pow(h,.49)*(.87+1.46*lumps+.37*clump+.66*rind);
   float bead=(.93-.65*soil)*h*(.52+.48*h);
   gl_FragColor=vec4(vec3(bead*.64,sediment,sqrt(h)*.60)*params.z,1.);
 }`
// Heights are differentiated in fixed screen units, keeping the refraction
// similar on a high density display and at a reduced render resolution.
const finish=`
 varying vec2 at;
 uniform vec2 inv;
 uniform float aspect,amount,speed;
 uniform vec3 sunDisc;
 uniform sampler2D base,field;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 ${closeFocus}
 ${motion}
 void main(){
  vec2 uv=at;
  vec2 dx=vec2(inv.x,0.),dy=vec2(0.,inv.y);
  float unit=min(1.,pow(aspect,.83));
  float lod=clamp(log2(.002*unit/inv.y)+.25,.34,1.36);
  vec3 wet=textureLod(field,uv,lod).rgb*amount;
  vec2 sx=(textureLod(field,uv+1.16*dx,lod).rg-textureLod(field,uv-1.16*dx,lod).rg)*amount;
  vec2 sy=(textureLod(field,uv+1.16*dy,lod).rg-textureLod(field,uv-1.16*dy,lod).rg)*amount;
  vec2 slope=vec2(sx.x,sy.x)*(.0021*unit/inv.y);
  float power=length(slope);
  vec2 ray=slope/(.113+power);
  float edge=smoothstep(.0,.086,wet.b);
  vec2 bend=unit*.048*ray*edge/vec2(aspect,1.);
  vec2 wp=uv+bend;
  vec3 col=texture2D(base,wp).rgb;
  vec2 outward=uv-vec2(.62,.5);
  float blur=speed*smoothstep(.31,.62,length(outward*vec2(.88,.88)));
  vec2 u=outward*.008*blur;
  col=mix(col,.25*(texture2D(base,wp+u).rgb+texture2D(base,wp-u).rgb+texture2D(base,wp+u*2.).rgb+texture2D(base,wp-u*2.).rgb),.77*blur);
  col=turning(col,wp,frontDisk,frontPlane,shutterTravel.x,.377);
  col=turning(col,wp,rearDisk,rearPlane,shutterTravel.y,.358);
  col=rack(col,wp);
  if(wet.b>.001){
   // A broad reflected horizon, dark inner rim, a hot sun glint and the
   // inverted caustic on the opposite side of each curved water surface.
   vec2 n=ray;
   float facing=dot(n,normalize(vec2(.44,-.89)+.17*(uv-.5)));
   float horizon=smoothstep(-.16,.27,n.y-.24*n.x);
   // The small inverted image in each drop picks up the actual view.
   vec2 reflected=vec2(.52,.54)+.46*(uv-.5)-vec2(.39,.58)*n;
   vec3 tiny=texture2D(base,clamp(reflected,.003,.997)).rgb;
   float skyLight=smoothstep(.024,.57,dot(tiny,vec3(.24,.66,.1)));
   vec3 env=mix(vec3(.013,.029,.031),vec3(.65,.89,1.2),horizon);
   env=mix(env,min(tiny,vec3(1.4)),.57);
   float spec=smoothstep(.396,.82,facing)*smoothstep(.015,.27,wet.b);
   float caustic=smoothstep(.216,.78,-facing)*smoothstep(.02,.29,wet.b);
   float contact=smoothstep(.012,.14,power)*(1.-smoothstep(.05,.33,wet.b));
   float curve=smoothstep(.0,.39,power);
   vec3 through=col;
   if(power>.012){
    vec2 fringe=bend*.061;
    vec2 defocus=vec2(inv.x,inv.y)*(.64+1.68*curve);
    vec3 l=texture2D(base,wp+fringe+defocus).rgb,r=texture2D(base,wp-fringe-defocus).rgb;
    vec3 m=texture2D(base,wp+defocus*vec2(-.94,.94)).rgb;
    vec3 p=texture2D(base,wp+defocus*vec2(.94,-.94)).rgb;
    through=.18*col+.205*(l+r+m+p)+.035*(l-r)*vec3(1.,0.,-1.);
   }
   float inside=smoothstep(-.35,.31,n.y);
   vec3 body=through*vec3(.982,.998,1.)*(1.-.29*contact-.12*curve)*(.94-.24*inside);
   body=mix(body,env,.012+.134*curve);
   float sharp=smoothstep(.63,.83,facing);
   float sparkle=spec*spec*(.47+1.1*skyLight+sharp*1.18);
   body+=vec3(.86,.93,1.)*sparkle+vec3(.18,.24,.28)*caustic*(.42+1.39*skyLight);
   col=mix(col,body,edge);
  }
  if(wet.g>.001){
   vec2 q=uv/inv;
   float grit=hash(floor(q))-.5;
   float silt=hash(floor(q*.39))-.5;
   float sharpMass=textureLod(field,uv,0.).g*amount;
   float mass=max(0.,mix(wet.g,sharpMass,.71)*(1.+.36*grit+.24*silt));
   float wash=clamp(wet.b-wet.g*.58,0.,.5);
   float dense=1.-exp(-5.5*mass);
   vec2 N=vec2(sx.y,sy.y);
   float light=dot(N,vec2(.53,-.85));
   vec3 pigment=mix(vec3(.219,.114,.052),vec3(.027,.012,.004),smoothstep(.07,.63,mass));
   pigment*=.83+.55*grit+.4*silt+.71*light;
   pigment=mix(pigment,vec3(.102,.058,.029),.7*wash);
   vec3 thin=col*vec3(.83,.59,.36)*.76;
   vec3 earth=mix(thin,pigment,smoothstep(.018,.43,mass));
   float glaze=pow(max(0.,light*1.77),2.)*(.63+.58*grit);
   glaze+=.28*wash*smoothstep(.218,.35,grit)*smoothstep(.066,.35,mass);
   glaze+=.36*smoothstep(.17,.36,light)*smoothstep(.17,.3,silt);
   col=mix(col,earth+vec3(.43,.48,.53)*glaze,dense);
  }
  if(sunDisc.z>.002){
   vec2 offset=uv-sunDisc.xy;
   float distanceSun=length(offset*vec2(aspect,1.));
   // Blend only where light is visible through the actual canopy. Nine
   // neighbouring taps let branches cut the scattering into small flashes.
   vec2 softness=vec2(.014/aspect,.014);
   float warm=0.;
   for(int i=0;i<9;i++){
    float a=float(i)*2.39996;
    vec2 p=sunDisc.xy+vec2(cos(a),sin(a))*softness*sqrt(float(i));
    float ray=texture2D(base,p).r;
    warm+=smoothstep(.43,1.9,ray);
   }
   float halation=warm*sunDisc.z*(.067*exp(-distanceSun*11.)+.017*exp(-distanceSun*2.75));
   col+=vec3(1.,.586,.238)*halation*(1.+.33*edge);
  }
  col*=vec3(.926,1.002,1.046);
  col*=1.-.35*dot(uv-.5,uv-.5);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.41)*1.074+.41+vec3(.008,.022,.031)+.019*(hash(gl_FragCoord.xy)-.5),0.,1.);
 }`

export function glass(gpu,bike,{type=T.HalfFloatType,samples=2}={}){
 const blur=shutter(bike)
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(1,1,{type,samples,depthTexture:depth})
 const optics={value:new T.Vector4(.055,138,1,0)}
 const field=new T.WebGLRenderTarget(1,1,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const quad=new T.PlaneGeometry(2,2),geometry=new T.InstancedBufferGeometry()
 geometry.setIndex(quad.index);geometry.setAttribute('position',quad.attributes.position)
 const cap=6400
 const ori=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
 const data=new T.InstancedBufferAttribute(new Float32Array(cap*4),4)
 geometry.setAttribute('drop',ori);geometry.setAttribute('flow',data)
 const sunDisc={value:new T.Vector3()}
 const sunVector=new T.Vector3()
 const inv={value:new T.Vector2()},aspect={value:1},amount={value:1},speed={value:1}
 const water=new T.Mesh(geometry,new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:{aspect},vertexShader:fieldVertex,fragmentShader:fieldFragment}))
 const coating=new T.Scene(),screen=new T.Scene(),cam=new T.Camera()
 coating.add(water);water.frustumCulled=false
 const final=new T.Mesh(quad,new T.ShaderMaterial({depthTest:false,depthWrite:false,
 uniforms:{...blur.uniforms,optics,rangeMap:{value:depth},base:{value:target.texture},field:{value:field.texture},inv,aspect,amount,speed,sunDisc},
 vertexShader:`varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:finish}))
 final.frustumCulled=false;screen.add(final)
 let seed=601
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const beads=Array.from({length:570},()=>[r(),r(),r(),r(),r(),r()])
 const strikes=Array.from({length:364},(_,i)=>{
  const theta=r()*6.283,rho=r()**.78
  const mud=r()>.77
  const chips=Array.from({length:1+Math.floor(11*r()**2)},()=>{
   const a=(r()-.5)*5.15,d=.71+4.2*r()**3
   return [cos(a)*d,sin(a)*d,(.11+.5*r()**2)/d,.58+r()*1.8,r()]
  })
  return {a:cos(theta)*rho,b:sin(theta)*rho,c:r(),d:r(),e:r(),f:r(),g:r(),mud, chips}
 })
 let n=0
 const hits=pools.map(([x],i)=>timeAt(x)+(i===7?.076:.134))
 function dot(x,y,w,h,angle,mud,p,a){
  if(y<-.16||y>1.29||x<-.11||x>1.11||p<.004||w<.0001||n>=cap)return
  ori.setXYZW(n,x,y,w,h);data.setXYZW(n++,angle,mud,p,a)
 }
 // A path depends on fall distance. As the head descends, each bend of
 // the thinner film behind it stays attached to the same piece of glass.
 const slip=(s,a)=>.0061*(sin(18*s+a)-sin(a))+.0023*(cos(59*s-a)-cos(a))+.033*s*sin(a*7)
 function stream(x,y,fall,w,p,seed,soil){
  const ratio=aspect.value
  const step=.026, m=Math.floor(fall/step)
  for(let i=max(0,m-18);i<=m;i++){
   const s=i*step,h=min(s+step,fall)
   const dx=slip(h,seed)-slip(s,seed),x2=x+slip(s,seed)
   const r=w*(.74+.21*sin(46*s+seed)+.13*cos(94*s+seed))
   const fade=1-smooth(fall-s,.061,.45)
   const v=p*fade*(.7+.3*sin(151*s+seed))*smooth(h-s,0,.011)
   dot(x2+dx*.5,y-.5*(s+h),r*(.55+.45*fade),.94*hypot(h-s,dx*ratio)+.45*r,atan2(dx*ratio,h-s),soil,v,seed)
   if(i%3===1)dot(x2,y-s,.61*r,.72*r,0,soil,v*.86,seed+1)
  }
 }
 function frame(world,eye,t,inspect,still,travel=0){
  n=0
  const sun=sunVector.copy(sunlight).transformDirection(eye.matrixWorldInverse)
  const z=-sun.z
  if(Math.abs(z)<1e-6)sun.z=-.000001
  sun.applyMatrix4(eye.projectionMatrix)
  const exposure=(1-smooth(max(abs(sun.x),abs(sun.y)),.88,1.085))*smooth(z,.12,.42)
  sunDisc.value.set(sun.x*.5+.5,sun.y*.5+.5,exposure*(1-inspect))
  const ratio=aspect.value,k=min(1,ratio**.83),phone=1-smooth(ratio,.62,1.29)
  for(const [x,y,a,b,c,d] of beads){
   const age=(t*(.118+.26*c)+d)%1,life=smooth(age,0,.018)*(1-smooth(age,.69,1))
   const R=(.0021+.0098*a**5)*k*life,fall=max(0,age-.4)**2*max(0,a-.76)*5.8
   const away=abs(x-mix(.68,.53,phone))+.59*abs(y-mix(.63,.5,phone))
   const p=life*(.35+.58*b)*(.29+.71*smooth(away,.1,.39))
   dot(x+slip(fall,b*51),y-fall,R,R*(.94+.35*d+1.2*fall),c-.5,0,p,b*25)
   if(fall>.01)stream(x,y,fall,R*.29,.32*p,b*51,0)
  }
  for(let i=0;i<hits.length;i++){
   const dt=(t-hits[i]+lapSeconds*2)%lapSeconds,big=i===7
   if(dt>(big?3.1:1.52)||i===15||i%3===2||i===10||i===12)continue
   const baseX=big?.803:.61+.23*cos(i*2.56),baseY=big?mix(.346,.265,phone):.19
   for(let j=0;j<(big?strikes.length:31);j++){
    const {a,b,c,d,e,f,g,mud,chips}=strikes[big?j:(j+i*29)%strikes.length]
    const arrival=dt-c*(big?.304:.16)
    const life=(big?(mud?2.76:2.56):1.31)*(.55+.45*e),age=arrival/life
    if(age<0||age>1)continue
    const scale=smooth(arrival,0,.052)*(.67+.33*(1-age))
    const X=baseX+a*(big?.418:.39)
    const Y=baseY+b*(big?.422:.28)+a*(big?.179:.09)
    const central=smooth(abs(X-(phone>.5?.617:.68)),.16,.32)
    const protect=1-(1-central)*smooth(Y,.34,.61)*(.68+.24*phone)
    const R=k*(big?.0026+(mud?.025:.038)*f**4:.0021+.011*f**3)*scale*protect
    const slide=max(0,age-.049-.19*(1-f))**1.68*(mud?.058+.31*e:1.56)*(.39+.79*f)
    const p=(1-smooth(age,.51,1))*(.59+.39*d)
    const x=X+slip(slide,e*27),y=Y-slide
    const theta=(.51-g)*(mud?2.48:1.56)*(1-(mud?.46:1)*smooth(slide,0,.09))+.066*sin(e*22)
    const elong=1+.71*g+(mud?.73*d-.38:.52*slide)
    const dirt=mud?.62+.38*d:0
    dot(x,y,R,R*elong,theta,dirt,p,c*111)
    // Small grains leave the wet mass at impact and pin themselves to the
    // lens. Heavy grains travel a little further with the draining water.
    if(mud&&big&&f>.44){
     const burst=.39+.61*smooth(arrival,.006,.069)
     for(let j=0;j<17;j++){
      const h=(c+5.623*j)%1,u=6.283*(g+.382*j)+.31*sin(j)
      const dy=slide*(.074+.84*h**4),D=(.57+2.42*h**2)*R*burst
      const Q=R*(.046+.163*((d+3.731*j)%1)**3)
      dot(X+(D*(cos(u)-.41*g))/ratio+slip(dy,e*27),Y+elong*D*sin(u)-dy,Q,Q*(.9+h**2),u-1.57,.87,p*(.67+.28*h),c*3+j*14.2)
     }
    }
    if(f>.64){
     for(const [u,v,r,h,q] of chips){
      const dy=slide*min(1,.17+.9*r)
      dot(X+(u-.39*v)*R/ratio+slip(dy,e*27),Y+v*R*elong-dy,R*r,R*r*h,theta+q,dirt*(.5+.5*q),p*(.51+.49*h),g*91+q*12)
     }
     if(slide>.009)stream(X,Y,slide,R*(mud?.48:.32),p*.27,e*27,dirt*.67)
    }
   }
   if(big){
    // Separate vent off the back tire. It hits the other side of the
    // lens a fraction later and spreads into sparse, sticky dirt flecks.
    for(let j=0;j<82;j++){
     const {a,b,c,d,e,f,g}=strikes[268+j]
     const age=dt-.16-.217*c
     if(age<=0)continue
     const X=mix(.441,.081,phone)+a*.119
     const Y=mix(.597,.398,phone)+.31*b+.087*a
     const R=k*(.003+.021*f**4)*(1-smooth(age,.6,1.79))*smooth(age,0,.035)
     const soil=e>.68?.36+.64*d:0
     const p=(.5+.38*g)*(1-smooth(age,.81,1.76))
     const fall=max(0,age-.081-.4*d)**1.69*(soil?.08:.22+.21*e)
     const x=X+slip(fall,e*23),y=Y-fall
     dot(x,y,R,R*(1+.64*g+fall),1.04*(f-.5),soil,p,19*d)
     if(R>.006*k){
      dot(x-R*(.6+g)/ratio,y+R*d*1.35,R*.7,R*(.2+g),e*5,soil*.78,p*.88,d*63)
      if(fall>.008)stream(X,Y,fall,R*.52,p*.49,e*23,soil*.4)
     }
    }
    // A low curling front hits the windward edge first. Variations in
    // adhesion separate the scalloped edge into independently draining lobes.
    for(let j=0;j<54;j++){
     const f=j/53
     const age=dt-.015-.161*(1-f)+.019*sin(f*29)
     if(age<=0)continue
     const e=f*14.9
     const speed=.355+.118*sin(e*1.78)+.065*cos(e*3.71)
     const fall=max(0,age-.105-.09*sin(e*.69))**1.62*speed
     const life=(1-smooth(age,.93,2.14))*smooth(age,0,.059)
     const tear=(1-smooth(age,.21,.84))*(.065+.043*sin(2.32*e))*k
     const Y=mix(.268,.229,phone)+.12*sin(f*3.15)+.36*f**4+.037*sin(e)+.013*cos(3.28*e)
     const X=.47-.117*phone+(.495+.117*phone)*f+.038*sin(e*.61)+.011*cos(e*2.55)
     const R=k*(1+.16*phone)*(.046+.015*sin(e*1.62)+.008*cos(e*4.44))*(.54+.46*smooth(f,0,.67))
     const x=X+slip(fall,e),y=Y-fall
     const skew=-.67+.27*cos(e)
     dot(x,y,R*(1.91-.68*smooth(age,.18,.76)),R*(1.34+.25*cos(e)),skew,0,.51*life,e*8)
     if(j%3===2){
      dot(x+.47*R/ratio,y+.53*R,R*.56,R*1.58,skew,.038,.58*life,e*18)
      if(fall>.005)stream(X,Y,fall,R*.57,life*.45,e,.01)
     }
     if(tear>.001&&j%4===1)for(let i=1;i<=5;i++){
      const t=i/5,angle=.12+.88*cos(e-1.)-.48*t
      const radius=R*(.21+.36*(1-t)+.17*sin(2.91*i+e))
      dot(x+t*tear*sin(angle)/ratio,y+t*tear*cos(angle),radius,radius*1.46,-angle,0,(.57-.43*t)*life,e*12)
     }
    }
   }
  }
  amount.value=(1-inspect)*(1-.57*still)
  speed.value=(1-inspect)*(1-still)
  geometry.instanceCount=n;ori.needsUpdate=data.needsUpdate=true
  const a=smooth(inspect,.24,.93)
  optics.value.set(eye.near,eye.far,eye.userData.focusDistance||1,a)
  target.resolveDepthBuffer=a>.001||travel>.0001
  gpu.setRenderTarget(target);gpu.render(world,eye)
  blur.update(eye,travel)
  gpu.setRenderTarget(field);gpu.render(coating,cam)
  gpu.setRenderTarget(null);gpu.render(screen,cam)
 }
 function resize(w,h){
   target.setSize(w,h)
   field.setSize(ceil(.72*w),ceil(.72*h))
   inv.value.set(1/field.width,1/field.height);aspect.value=w/h
 }
 return {frame,resize}
}
