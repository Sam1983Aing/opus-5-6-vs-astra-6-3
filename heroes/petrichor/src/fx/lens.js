// Water on the glass. Every drop is a small body with its own size: it lands,
// sticks, swallows the ones it touches, and once it is heavy enough it lets go,
// runs down in fits and starts and leaves beads behind. The drops are drawn into
// their own layer as soft lenses. The last pass reads that layer to bend the picture.
import * as T from 'three'
const {min,max,abs,exp,sin,cos,hypot,cbrt,PI}=Math
function random(seed){let z=seed|0;return()=>{z=Math.imul(z,1664525)+1013904223|0;let t=Math.imul(z^z>>>15,1|z);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
const HEAVY=.0125
export function makeLens(gpu,low){
 const N=low?170:340,r=random(907),drops=[]
 for(let i=0;i<N;i++)drops.push({r:0})
 const A=new T.InstancedBufferAttribute(new Float32Array(N*4),4),B=new T.InstancedBufferAttribute(new Float32Array(N*4),4)
 A.setUsage(T.DynamicDrawUsage);B.setUsage(T.DynamicDrawUsage)
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('a',A);g.setAttribute('b',B)
 const mat=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{aspect:{value:1}},
  vertexShader:`attribute vec4 a,b;uniform float aspect;varying vec2 q;varying vec4 v;
   void main(){q=position.xy*1.25;v=b;float c=cos(b.w),s=sin(b.w);vec2 e=q*vec2(a.z,a.z*(1.+b.y));e=vec2(c*e.x-s*e.y,s*e.x+c*e.y);
    vec2 p=(a.xy+e)/vec2(aspect,1.);gl_Position=vec4(p*2.-1.,0.,1.);}`,
  fragmentShader:`varying vec2 q;varying vec4 v;
   void main(){
    // No drop on a lens is round. The outline wobbles, and a runner is thinner at the top.
    float t=atan(q.y,q.x),k=v.x*6.2832;vec2 e=q;e.x*=1.+v.y*.55*smoothstep(-.2,1.,q.y);
    float d=length(e)/(1.+.10*sin(2.*t+k)+.07*sin(3.*t+k*2.3)+.035*sin(5.*t+k*4.1));
    float w=1.-d*d;if(w<=0.)discard;w*=w*v.z;gl_FragColor=vec4(e*w,w,w*w);}`})
 const scene=new T.Scene(),mesh=new T.Mesh(g,mat),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);mesh.frustumCulled=false;scene.add(mesh)
 const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,generateMipmaps:false})
 let aspect=1.6,queue=[],sheet=0,rain=0,clock=0,live=0,next=0
 const free=()=>{for(let i=0;i<N;i++){const j=(next+i)%N;if(drops[j].r<=0){next=j+1;return drops[j]}}return null}
 function put(x,y,R,life,o={}){const d=free();if(!d)return null;return Object.assign(d,{x,y,r:R,vx:0,vy:0,age:0,life,seed:r(),go:0,wait:.1+.8*r(),left:0,stretch:o.stretch||0,angle:o.angle||0,home:o.stretch||0},o)}
 return {
  texture:target.texture,
  get sheet(){return sheet},get count(){return live},
  resize(w,h){aspect=w/h;mat.uniforms.aspect.value=aspect;const k=min(1,(low?360:620)/h);target.setSize(max(2,Math.round(w*k)),max(2,Math.round(h*k)))},
  clear(){for(const d of drops)d.r=0;queue=[];sheet=0;live=0},
  // A splash arrives from below over a third of a second: a few fat ones, many small ones.
  splash(power){
   sheet=max(sheet,power>.8?1:0)
   const n=Math.round((low?46:104)*power),cx=aspect*(.35+.4*r())
   for(let i=0;i<n;i++){
    const big=r()<.085,mid=!big&&r()<.24,a=-PI*.5+(r()-.5)*2.9,far=.12+1.05*r()**.7
    queue.push({at:clock+.02+.30*r()**1.6,x:cx-cos(a+PI*.5)*0+sin((r()-.5)*2.5)*far*aspect*.62,y:-.08+far*(1.05*r()**.55+.08),r:big?.017+.017*r():mid?.0075+.006*r():.0018+.0042*r()**2,life:big?9:mid?5+3*r():1.6+3.6*r(),stretch:big?.12*r():.15+1.1*r()**3,angle:(r()-.5)*1.5})
   }
  },
  step(dt,wet,speed){
   clock+=dt
   if(queue.length){const later=[];for(const q of queue)if(q.at<=clock){if(q.x>-.02&&q.x<aspect+.02&&q.y<1.03)put(q.x,q.y,q.r,q.life,{stretch:q.stretch,angle:q.angle})}else later.push(q);queue=later}
   sheet=max(0,sheet-dt*1.15)
   // The last of the rain
   rain+=dt*wet;while(rain>.42){rain-=.42;put(r()*aspect,r(),.0016+.0042*r()**2,2.5+3*r(),{stretch:.25*r(),angle:.6*(r()-.5)})}
   live=0
   for(const d of drops){
    if(d.r<=0)continue
    d.age+=dt
    if(d.r>HEAVY){
     // Stick, slip, stick again
     d.wait-=dt;if(d.wait<0){d.go=d.go>.5?0:1;d.wait=d.go?.18+.75*r():.05+.42*r()*(1-min(1,(d.r-HEAVY)*40))}
     const top=d.go*min(1.15,(d.r-HEAVY)*46+.09)
     d.vy+=(-top-d.vy)*(1-exp(-dt*(d.go?5:11)))
     d.vx+=((d.go*(.10*sin(d.y*23+d.seed*40)+.05*(d.x/aspect-.5)*speed)*min(1,top*2.5))-d.vx)*(1-exp(-dt*6))
     const s=hypot(d.vx,d.vy)*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.left+=s
     d.stretch+=(min(.85,abs(d.vy)*1.5)-d.stretch)*(1-exp(-dt*7));d.angle+=(Math.atan2(d.vx,-d.vy+.02)*.8-d.angle)*(1-exp(-dt*7))
     if(d.left>d.r*1.15){d.left=0;const R=d.r*(.13+.22*r());if(put(d.x+(r()-.5)*d.r*.5,d.y+d.r*1.05,R,1.8+3*r(),{stretch:.35*r()}))d.r=cbrt(max(1e-9,d.r**3-R**3*1.9))}
    }
    if(d.age>d.life)d.r-=dt*(.004+d.r*.55)
    if(d.r<.0011||d.y<-.07)d.r=0
   }
   // Heavy drops swallow what they touch
   for(const d of drops)if(d.r>HEAVY*.8)for(const o of drops){if(o===d||o.r<=0||o.r>d.r)continue;const dx=o.x-d.x,dy=o.y-d.y,R=d.r*.86+o.r*.45;if(dx*dx+dy*dy<R*R){d.r=min(.042,cbrt(d.r**3+o.r**3*.85));d.life=max(d.life,d.age+2.2);d.x+=dx*.10;o.r=0}}
   for(let i=0;i<N;i++){const d=drops[i],k=i*4;if(d.r<=0){A.array[k+2]=0;B.array[k+2]=0;continue}live++
    const land=min(1,d.age/.09),R=d.r*(1+.5*(1-land)**2)
    A.array[k]=d.x;A.array[k+1]=d.y;A.array[k+2]=R;A.array[k+3]=0;B.array[k]=d.seed;B.array[k+1]=d.stretch;B.array[k+2]=min(1,.35+land);B.array[k+3]=d.angle}
   A.needsUpdate=B.needsUpdate=true
  },
  draw(){const old=gpu.getRenderTarget(),c=gpu.autoClear,col=gpu.getClearColor(new T.Color()),al=gpu.getClearAlpha();gpu.autoClear=false;gpu.setClearColor(0,0);gpu.setRenderTarget(target);gpu.clear(true,false,false);if(live)gpu.render(scene,cam);gpu.setRenderTarget(old);gpu.setClearColor(col,al);gpu.autoClear=c}
 }
}
// Read the layer in the last pass. n points out from the middle of the drop, 1 at its edge.
export const lensGlsl=`
 uniform sampler2D W;uniform float wet,sheet;
 float vh(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
 vec2 wash(vec2 uv,float t){
  // A sheet of water slides off the glass from the top down.
  vec2 p=uv*vec2(aspect,1.);float edge=.10*vh(p*vec2(5.,1.)+3.)+.05*vh(p*vec2(14.,2.));
  float on=smoothstep(0.,.30,sheet*1.35-uv.y-edge+.05)*smoothstep(0.,.25,sheet);
  vec2 a=p*vec2(5.5,1.7)+vec2(0.,t*2.6),b=p*vec2(13.,4.2)+vec2(7.,t*3.9);
  return on*(vec2(vh(a)-.5,vh(a+17.)-.5)*.012+vec2(vh(b)-.5,vh(b+9.)-.5)*.009);}
 // Past the edge of the picture, look back into it instead of smearing the last pixel
 vec2 fold(vec2 p){return 1.-abs(1.-abs(p));}
 vec3 beads(vec3 c,vec2 uv,sampler2D S){
  vec4 d=texture(W,vUv);float k=smoothstep(.085,.20,d.b)*wet;
  // A thin dark line under each drop, where it lifts off the glass
  float near=smoothstep(.02,.16,texture(W,vUv+vec2(-.0012,.0052)).b)*wet;c*=1.-.24*near*(1.-k);
  if(k<.002)return c;
  vec2 n=d.rg/max(d.b,1e-3)/.80;float l=length(n),L=min(1.,l);
  // Seen through a drop the world is wide, sharp in the middle and upside down.
  vec2 a=vUv-n*vec2(1./aspect,1.)*(.115+.17*L*L);vec2 e=vec2(.0032/aspect,.0032)*(1.+1.5*L);
  vec3 s=texture(S,fold(a)).rgb*.36;
  s+=(texture(S,fold(a+e)).rgb+texture(S,fold(a-e)).rgb+texture(S,fold(a+vec2(e.x,-e.y))).rgb+texture(S,fold(a-vec2(e.x,-e.y))).rgb)*.16;
  float rim=smoothstep(.56,1.04,l);s*=1.-rim*(.33+.27*n.y);
  s*=1.10;
  vec3 N=normalize(vec3(n,sqrt(max(.03,1.-L*L))*1.15));
  float g=pow(max(0.,dot(N,normalize(vec3(-.42,.58,.70)))),90.);s+=vec3(1.,.96,.88)*g*1.5*smoothstep(.12,.32,d.b);
  s+=vec3(.75,.85,1.)*.10*smoothstep(.55,.9,l)*smoothstep(.2,-.9,n.y);
  return mix(c,s,k);}
`
