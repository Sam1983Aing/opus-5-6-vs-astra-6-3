import * as T from 'three'
export const waterClock={value:0},plate={value:null}
export const pools=Array.from({length:24},(_,i)=>[i*7+2.6+1.17*Math.sin(i*7.63),.24*Math.sin(i*1.65),.94+.44*Math.cos(i*2.34),.42+.19*Math.sin(i*7.86)])
pools[7]=[51,.05,2.44,1.03]
pools[15]=[106,1.7,1,.23]
pools[0]=[1.61,.03,1.43,.51]
const basins=new T.DataTexture(new Float32Array(pools.flat()),24,1,T.RGBAFormat,T.FloatType)
basins.needsUpdate=true
// Shift each lookup boundary into dry ground. The long corner starts
// before 49 m, well inside the preceding cell in the old uniform grid.
export function basinAt(u){
 return u>=47.39&&u<54.93?7:Math.min(23,Math.floor((u+.82)/7))
}
export function puddle(x,side=0){
 const u=T.MathUtils.euclideanModulo(x,168),[m,z,r,w]=pools[basinAt(u)]
 return 1-T.MathUtils.smoothstep(((u-m)/r)**2+((z-side)/w)**2,.48,1.16)
}
// The front tire compresses into a shallow pool, then rebounds on exit.
// Spread pressure across the patch so the narrowest ruts do not snap the fork.
export function waterLoad(x){
 const a=puddle(x-.23),b=puddle(x),c=puddle(x+.23)
 return .072*b+.124*c-.078*a
}
const slopeMap=new T.DataTexture(new Float32Array(24),24,1,T.RedFormat,T.FloatType)
export const waterView={
 reflected:{value:null},reflectionVP:{value:new T.Matrix4()},
 mirrorControl:{value:new T.Vector4()},pitches:{value:slopeMap},
 frontPatch:{value:new T.Vector4()},rearPatch:{value:new T.Vector4()}
}
export function wetGround(s){
 Object.assign(s.uniforms,waterView,{waterClock,plate,basins:{value:basins}})
 s.fragmentShader=`
 uniform float waterClock;
 uniform sampler2D basins,plate,reflected,pitches;
 uniform mat4 reflectionVP;
 uniform vec4 mirrorControl,frontPatch,rearPatch;
 vec3 disturb(vec2 pos,float side,vec4 tire){
   vec2 d=pos-tire.xy;
   float radius=length(d);
   float ring=radius-.17;
   float concentric=exp(-abs(ring)*6.4)*tire.z;
   vec2 flow=d/max(radius,.01)*concentric*(sin(56.*ring)*.072+.022*sin(103.*ring));
   float age=-d.x;
   float trail=smoothstep(.019,.146,age)*(1.-smoothstep(1.,3.2,age));
   float wakeLine=abs(side)-.083-.315*age;
   float vee=exp(-abs(wakeLine)*12.)*trail*tire.w;
   flow+=vec2(.24,sign(side))*sin(69.*wakeLine+1.3*sin(pos.x*11.))*.094*vee;
   float churn=exp(-abs(side)*7.)*trail;
   flow+=.033*churn*vec2(sin(d.x*49.+side*17.),cos(d.y*86.+d.x*24.));
   return vec3(flow,.46*concentric+.43*vee+.48*churn);
 }
 float salt(vec2 p){
  vec3 q=fract(p.xyx*vec3(.11369,.13787,.12839));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
 }
 vec2 rings(vec2 p){
   vec2 cell=floor(p);float a=salt(cell),t=waterClock*1.84+a;
   vec2 q=fract(p)-.34-.32*vec2(salt(cell+floor(t)),salt(cell-9.-floor(t)));
   float d=length(q),v=d-.31*fract(t);
   return q/max(d,.001)*cos(120.*v)*exp(-abs(v)*39.)*sin(3.14*fract(t))*smoothstep(.28,.68,a);
 }
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
 float bin=pathHere.x>=47.39&&pathHere.x<54.93?7.:min(23.,floor((pathHere.x+.82)/7.));
 vec4 basin=texture2D(basins,vec2((bin+.5)/24.,.5));
 vec2 q=(pathHere.xy-basin.xy)/basin.zw;
 vec2 p=pathHere.xy;
 // Runnel and gravel scales break the margins. The film still glints in
 // the last few centimetres outside the basin itself.
 float jag=.178*sin(p.x*6.8+p.y*9.+.82*sin(p.x*16.3))+.094*cos(p.y*22.-p.x*12.);
 float pool=dot(q,q)+.53*(sand.r-.37)+.68*(fines.g-.34)+jag;
 float depth=1.-smoothstep(.784,1.054,pool);
 float edge=1.-smoothstep(.0,.253,abs(pool-.94));
 float damp=1.-smoothstep(1.03,1.97,pool);
 vec3 V=normalize(vViewPosition);
 float slick=pow(1.-clamp(dot(V,normal),0.,1.),3.);
 outgoingLight*=(.66+.26*(1.-damp))*(1.-humus*.26);
 outgoingLight+=vec3(.054,.097,.123)*slick*(.26+fines.g+.62*damp)*(1.-.6*humus);
 outgoingLight+=vec3(.047,.064,.066)*edge*(.38+.61*fines.g);
 if(depth>.001){
  bool major=basin.z>2.;
  vec2 ripple=rings(p*2.06)*.059+rings(p*3.62+3.65)*.027;
  float grain=.42*salt(floor(p*96.))+.58*fines.g;
  float turbulence=.006+.024*(1.-depth);
  ripple+=turbulence*vec2(sin(p.x*19.+waterClock*2.+7.*fines.b),cos(p.y*29.-waterClock+5.*sand.g));
  vec3 first=disturb(roadPos,p.y,frontPatch);
  vec3 last=disturb(roadPos,p.y,rearPatch);
  ripple+=first.xy+last.xy;
  float wake=(first.z+last.z);
  vec3 W=inverseTransformDirection(V,viewMatrix);
  float slope=major?0.:texture2D(pitches,vec2((bin+.5)/24.,.5)).r;
  vec3 N=normalize(vec3(ripple.x+slope,1.,ripple.y));
  vec3 R=reflect(-W,N);
  float f=pow(1.-clamp(dot(W,N),0.,1.),4.);
  vec2 st=vec2(.574+.35*R.x+.081*R.z,.67+.37*R.y+.031*R.z);
  float exposed=major?.905:.844;
  vec3 sky=texture2D(plate,clamp(st,.1,.994),1.6).rgb*vec3(.83,1.19,1.33)+vec3(.045,.066,.084);
  sky=mix(sky,vec3(.17,.295,.358),smoothstep(.77,1.,R.y));
  vec3 sun=normalize(vec3(-.755,.338,.52));
  float glint=pow(clamp(dot(R,sun),0.,1.),225.);
  float key=pow(clamp(dot(R,normalize(vec3(.21,.63,-.87))),0.,1.),57.);
  sky+=vec3(.38,.26,.13)*key;
  float shade=smoothstep(.21,.64,abs(R.x-.29))*(1.-smoothstep(.09,.63,R.y));
  sky=mix(sky,vec3(.025,.065,.056),shade*.53);
  vec3 reflectedLight=sky*exposed;
  // Projection of the reflected eye ray into this frame's live subject pass.
  if(abs(basin.x-mirrorControl.x)<.1 && mirrorControl.y>.0){
   vec4 ray=reflectionVP*vec4(R,0.);
   vec2 screen=ray.xy/max(.001,ray.w)*.5+.5;
   vec2 margin=min(screen,1.-screen);
   if(ray.w>.0&&min(margin.x,margin.y)>.0){
    vec4 subject=textureLod(reflected,screen,.35+min(2.,8.*length(ripple)));
    float influence=mirrorControl.y*smoothstep(.0,.032,min(margin.x,margin.y));
    reflectedLight=reflectedLight*(1.-influence*subject.a)+subject.rgb*influence*.84;
    glint*=1.-subject.a*influence;
   }
  }
  float dim=1.-.47*exp(-dot(roadPos*vec2(1.68,3.31),roadPos));
  vec3 soil=outgoingLight*.42+vec3(.017,.013,.009)*(1.+grain);
  float sheen=.447+.411*f+.061*float(major);
  vec3 wet=mix(soil,reflectedLight,sheen)*dim+glint*vec3(1.38,.942,.481);
  wet+=(.061+.142*f)*wake*vec3(.92,1.24,1.36);
  wet+=smoothstep(.57,.81,wake*.69+grain*.57)*vec3(.215,.288,.31);
  wet*=1.-.35*edge;
  outgoingLight=mix(outgoingLight,wet,depth*.978);
 }
 #include <opaque_fragment>

 `)
}
