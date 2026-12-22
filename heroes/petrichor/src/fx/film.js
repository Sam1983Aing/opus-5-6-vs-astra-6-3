// Dirty water on the glass. A splash lands as a few hundred stretched splats. From then on the
// film is simulated: thick water runs, thin water sticks, so it drains toward the bottom in
// fingers with a fat front and leaves a thin, gritty trail that dries. Red is how thick the
// water is, green is how much dirt it carries.
import * as T from 'three'
import {pass,draw} from '../bake.js'
const {min,max,round,floor,sin,cos,atan2,hypot,PI}=Math
export function makeFilm(gpu,low){
 const rows=low?200:340,sub=low?6:8,N=low?150:300
 const make=()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 let A=make(),B=make(),aspect=1.6,life=0,queue=[],clock=0,seed=5
 const r=()=>{seed=Math.imul(seed,1664525)+1013904223|0;let t=Math.imul(seed^seed>>>15,1|seed);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}
 const noise=`float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}`
 const flow=pass(`uniform sampler2D F;uniform vec2 px;uniform float dt,aspect,salt;${noise}
  // How easily the glass lets go here. The pattern is stretched downhill, so runs keep to their lane.
  vec2 glass(vec2 u){vec2 p=u*vec2(aspect,1.);p.x+=.035*vn(p*vec2(3.,5.)+salt);float lane=smoothstep(.50,.80,vn(p*vec2(52.,1.3)+salt));return vec2(mix(.10,2.3,lane),mix(.085+.15*vn(p*vec2(30.,9.)+salt*2.),.030,lane));}
  // Cells let through per step. Thick water moves with the square of its depth.
  float run(vec2 u,float h,float mud){if(u.y>1.)return 0.;vec2 g=glass(u);float e=max(0.,h-g.y);return min(.46,dt/px.y*g.x*(1.0*e+3.4*e*e)/(1.+1.6*mud))*step(1e-4,e)*e/max(h,1e-4);}
  void main(){vec2 up=vec2(0.,px.y),s=vec2(px.x,0.);vec2 c=texture(F,vUv).rg,a=vUv.y+px.y<1.?texture(F,vUv+up).rg:vec2(0);
   float fa=run(vUv+up,a.r,a.g),fc=run(vUv,c.r,c.g);vec2 n=c+a*vec2(fa,fa*.93)-c*vec2(fc,fc*.93);
   // Surface tension pulls neighbours together where the water is deep
   vec2 l=texture(F,vUv-s).rg,q=texture(F,vUv+s).rg;float deep=smoothstep(.10,.5,c.r);n+=(l+q-2.*c)*.022*deep+(l+q+texture(F,vUv+up).rg+texture(F,vUv-up).rg-4.*c)*.0016;
   n.r=max(0.,n.r-dt*(.035+.10*n.r*step(n.r,.2)));n.g=max(0.,n.g-dt*(.012+.15*n.g*smoothstep(.10,.0,n.r)+.05*n.g));
   o=vec4(n,0.,1.);}`,{F:{value:null},px:{value:new T.Vector2()},dt:{value:0},aspect:{value:1.6},salt:{value:0}})
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
 const P=new T.InstancedBufferAttribute(new Float32Array(N*4),4),Q=new T.InstancedBufferAttribute(new Float32Array(N*4),4);P.setUsage(T.DynamicDrawUsage);Q.setUsage(T.DynamicDrawUsage);g.setAttribute('a',P);g.setAttribute('b',Q)
 const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{aspect:{value:1.6}},
  vertexShader:`attribute vec4 a,b;uniform float aspect;varying vec2 q;varying vec4 v;varying vec2 at;
   void main(){q=position.xy*1.3;v=b;float c=cos(b.x),s=sin(b.x);vec2 e=q*vec2(a.z,a.z*a.w);e=vec2(c*e.x-s*e.y,s*e.x+c*e.y);at=a.xy+e;gl_Position=vec4(at/vec2(aspect,1.)*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 q;varying vec4 v;varying vec2 at;${noise}
   void main(){float rag=vn(at*34.+v.w*9.)*.5+vn(at*90.+v.w*5.)*.3,ang=atan(q.y,q.x);
    // A splat has arms: the edge reaches out further in some directions
    float arms=vn(vec2(cos(ang),sin(ang))*2.6+v.w*37.)*.7+.3*vn(vec2(cos(ang),sin(ang))*6.+v.w*11.);vec2 e=q;e.x*=1.+.7*smoothstep(-.6,1.1,e.y);float d=length(e)*(.42+.66*rag+1.25*arms*arms);float w=1.-d*d;if(w<=0.)discard;
    float grit=.35+1.9*smoothstep(.50,.85,vn(at*vec2(60.,46.)+v.w*31.))+.8*vn(at*17.+v.w*3.);
    gl_FragColor=vec4(w*v.y,w*v.y*v.z*grit,0.,0.);}`})
 const scene=new T.Scene(),mesh=new T.Mesh(g,mat),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);mesh.frustumCulled=false;scene.add(mesh)
 const wipe=()=>{const old=gpu.getRenderTarget(),c=gpu.getClearColor(new T.Color()),al=gpu.getClearAlpha();gpu.setClearColor(0,0);for(const t of [A,B]){gpu.setRenderTarget(t);gpu.clear(true,false,false)}gpu.setRenderTarget(old);gpu.setClearColor(c,al)}
 return {
  get texture(){return A.texture},get on(){return life>0},get size(){return A},
  resize(w,h){aspect=w/h;const W=max(2,round(rows*aspect));if(W===A.width&&rows===A.height)return;A.setSize(W,rows);B.setSize(W,rows);wipe();mat.uniforms.aspect.value=flow.uniforms.aspect.value=aspect},
  clear(){queue=[];if(life>0)wipe();life=0},
  // The water comes from one place in the picture (the wheel) and fans out across the glass.
  hit(x,y,power,mud,rx=aspect*.61,ry=.54,rr=.21){
   // A splash lands in a few bursts, not evenly like rain
   const hubs=Array.from({length:6},()=>[.16+.95*r(),PI*.5+(r()-.5)*2.5+(aspect*.5-x)*.35])
   life=7;flow.uniforms.salt.value=r()*40;const n=min(N,round(N*1.0*power))
   for(let i=0;i<n;i++){
    const big=power>.4&&i<n*.007,mid=!big&&i<n*(power>.4?.115:.08),hub=!big&&r()<.74&&hubs[floor(r()*r()*6)],far=big?.10+.62*r():hub?max(.05,hub[0]+(r()+r()-1)*.17):.08+1.15*r()**.75,a=hub?hub[1]+(r()+r()-1)*.30:PI*.5+(r()-.5)*2.7+(aspect*.5-x)*.35
    const X=x+cos(a)*far*(big?1.05:1.25)*max(.72,aspect*.72),Y=y+sin(a)*far*(big?.95:1.05)+.03
    if(X<-.12||X>aspect+.12||Y>1.1||Y<-.15)continue
    // The thickest of it misses the rider, or there is nothing left to watch
    if((big||mid)&&(hypot((X-rx)*1.15,Y-ry-.03)<rr||X>rx-rr*.8&&X<rx+min(rr*2.3,aspect*.24)&&Y>ry-rr*1.5))continue
    if(r()<.52&&!big&&!mid){queue.push({at:clock+.30*far*r()**.6,v:[X,Y,.0016+.0052*r()**3,1+1.1*r()**2,(a-PI*.5)*.8+(r()-.5)*.6,.20+.18*r(),4.5+3*r(),r()]});continue}
    const R=big?.019+.020*r():mid?.0075+.0165*r()**1.6:.0035+.008*r()
    queue.push({at:clock+.30*far*r()**.6+(big?.02:.10*r()),v:[X,Y,R*(.7+.75*r()),1.05+(big?.7:1.5*max(.12,cos(a-PI*.5)))*r()**2,(a-PI*.5)*.75+(r()-.5)*.5,(big?.55+.40*r():mid?.34+.50*r():.26+.3*r())*(.6+.4*power),mud*(big?.70+.7*r():r()<.34?.04:.65+1.3*r()),r()]})}
  },
  step(dt){
   if(life<=0)return;clock+=dt;life-=dt
   const old=gpu.getRenderTarget(),au=gpu.autoClear;gpu.autoClear=false
   let n=0;if(queue.length){const later=[];for(const q of queue)if(q.at<=clock&&n<N){P.array.set(q.v.slice(0,4),n*4);Q.array.set(q.v.slice(4),n*4);n++}else later.push(q);queue=later}
   if(n){g.instanceCount=n;P.needsUpdate=Q.needsUpdate=true;gpu.setRenderTarget(A);gpu.render(scene,cam)}
   flow.uniforms.px.value.set(1/A.width,1/A.height);flow.uniforms.dt.value=dt/sub
   for(let i=0;i<sub;i++){flow.uniforms.F.value=A.texture;draw(gpu,flow,B);const t=A;A=B;B=t}
   gpu.setRenderTarget(old);gpu.autoClear=au
  }
 }
}
// Read the film in the last pass, with a smooth kernel so the coarse grid never shows.
export const filmGlsl=`
 uniform sampler2D FM;uniform float filmy;uniform vec3 who;uniform vec2 fpx;
 vec2 soft(vec2 u){vec2 p=u/fpx-.5,i=floor(p),f=p-i,f2=f*f,f3=f2*f;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=(i-.5+w1/g0+0.)*fpx,h1=(i+1.5+w3/g1)*fpx;
  return g0.y*(g0.x*texture(FM,vec2(h0.x,h0.y)).rg+g1.x*texture(FM,vec2(h1.x,h0.y)).rg)+g1.y*(g0.x*texture(FM,vec2(h0.x,h1.y)).rg+g1.x*texture(FM,vec2(h1.x,h1.y)).rg);}
 vec3 dirty(vec3 c,sampler2D S,sampler2D G,inout vec2 uv){
  vec2 m=soft(vUv);if(m.r+m.g<.004)return c;
  // The glass stays clearer where the rider is
  float keep=mix(.22,1.,smoothstep(who.z*.75,who.z*1.8,length((vUv*vec2(aspect,1.)-who.xy)*vec2(1.15,.85))));m*=keep;
  vec2 e=vec2(.0042/aspect,.0042);float r=soft(vUv+vec2(e.x,0.)).r,l=soft(vUv-vec2(e.x,0.)).r,t=soft(vUv+vec2(0.,e.y)).r,b=soft(vUv-vec2(0.,e.y)).r;r*=keep;l*=keep;t*=keep;b*=keep;
  float fine=vh(vUv*vec2(aspect,1.)*150.)-.5,p1=0.,h=0.,on=0.;vec2 pp=vUv*vec2(aspect,1.);float wide1=smoothstep(.02,.16,m.r);
  // Mud is never a clean shape: grains break its edge, clots make it thick in places
  float clot=vh(pp*46.+9.)*.55+vh(pp*110.)*.45;h=m.r+.018*fine+(clot-.5)*.16*wide1*smoothstep(.02,.14,m.g);on=smoothstep(.030,mix(.115,.17,smoothstep(.03,.25,m.g)),h);
  vec2 n=vec2(l-r,b-t);float steep=length(n);n*=1./(1.+steep*2.2);
  // Bend the picture through the water: a lot at the edges, a slow swim in the middle
  float cloud=smoothstep(.03,.30,m.g);vec2 a=vUv-n*vec2(1./aspect,1.)*mix(.13,.06,cloud)*on+(vec2(vh(vUv*vec2(aspect,1.)*7.+3.),vh(vUv*vec2(aspect,1.)*7.+31.))-.5)*.020*on*smoothstep(.1,.5,h);
  // Where the water bends the picture hard it also squeezes it, so it has to blur it as much or fine spray turns into rings
  float haze=.0030+.021*cloud+.010*smoothstep(.3,.9,m.g)+.050*min(1.,length(n))*on;vec2 k=vec2(haze/aspect,haze);float spin=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 s=min(texture(S,fold(a)).rgb,vec3(3.2));for(int i=0;i<11;i++){float g=float(i)+.5,w=g*2.39996+spin;s+=min(texture(S,fold(a+k*sqrt(g/11.)*vec2(cos(w),sin(w)))).rgb,vec3(3.2));}s/=12.;
  // The light behind it is taken straight through, wide and soft. Taken along the bent ray it drew rings
  vec3 near=vec3(0.);for(int i=0;i<6;i++){float g=float(i)+.5,w=g*2.39996+spin;near+=min(texture(S,fold(vUv+vec2(1./aspect,1.)*.045*sqrt(g/6.)*vec2(cos(w),sin(w)))).rgb,vec3(2.2));}near/=6.;
  // Dirt swallows blue first and scatters the light that is behind it
  float core=smoothstep(.06,.42,h);float d=m.g*(1.+.5*fine)*(.55+2.9*core*(.45+1.1*clot));vec3 thin=exp(-d*vec3(2.45,2.75,3.15));vec2 bump=vec2(vh(pp*110.+vec2(.9,0.))-vh(pp*110.),vh(pp*110.+vec2(0.,.9))-vh(pp*110.))*.9+vec2(vh(pp*46.+9.+vec2(.6,0.))-vh(pp*46.+9.),vh(pp*46.+9.+vec2(0.,.6))-vh(pp*46.+9.))*.8;
  // It stands off the glass: lit from above, dark underneath, with wet glints on the grains
  vec3 M=normalize(vec3(n*3.4-bump*cloud,.62));float top=clamp(.52+.95*M.y,.10,1.5);
  vec3 mudlit=(vec3(.026,.020,.014)+near*vec3(.138,.114,.086)+texture(G,a).rgb*vec3(.050,.036,.023))*top;
  mudlit+=near*pow(max(0.,dot(M,normalize(vec3(-.30,.66,.62)))),34.)*.55*cloud*core;
  vec3 w=s*thin+mudlit*(1.-exp(-d*3.2));
  vec3 N=normalize(vec3(n*2.6,.55));float g=pow(max(0.,dot(N,normalize(vec3(-.42,.62,.66)))),60.);
  w+=vec3(1.,.95,.86)*g*.75*smoothstep(.12,.7,steep)*on;w*=1.-.42*smoothstep(.25,1.1,steep)*(.6-.6*n.y);
  c=mix(c,w,on);
  // What dried on the glass after the water left
  float crust=(1.-on)*smoothstep(.015,.10,d);c=mix(c,c*vec3(.56,.47,.38)+near*vec3(.05,.036,.022),crust*.75);
  return c;}
`
