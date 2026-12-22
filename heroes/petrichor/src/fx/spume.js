// The fine part of a splash. A tyre throws tens of thousands of drops, far too many to place one
// by one, so each card here is a handful of spray: a few dozen drops at three sizes drawn by the
// shader, thinning out as the handful flies apart. The cards follow the same arcs of ride time as the sheets.
import * as T from 'three'
import {L,grade,line,track,smooth,yaw,POOLS} from '../path.js'
import {timeAt,velocity,lapSeconds} from '../pace.js'
import {random} from '../world/ground.js'
import {vistaLookup} from '../vista.js'
const {floor,sin,hypot}=Math
export function makeSpume(base,low){
 const group=new T.Group(),list=[],uni={...base,here:{value:new T.Vector3()},now:{value:0}}
 for(const p of POOLS){
  const N=p.big?(low?230:720):(low?60:210),r=random(p.big?411:97),size=p.big?1:.60,a=new Float32Array(N*4),b=new Float32Array(N*4),c=new Float32Array(N*2),level=track(p.x)+p.level
  for(let i=0;i<N;i++){
   const wheel=r()<.42?1:0,side=r()<(p.big?.66:.5)?1:-1,reach=wheel?.6:-.62,f=r(),x=p.x+p.from-.1+(p.to-p.from+.1)*f,at=x-reach,tan=yaw(x),n=hypot(1,tan),v=velocity(at)
   const e=r()**.75,deep=smooth(-.02,.14,f)*(1-smooth(.84,1.02,f)),go=size**.5*deep*(.78+.22*sin(x*5.1+side*3+wheel*7))*(.85+.3*r()),out=p.big?(side>0?1.35:.62):.85
   const wide=side*(.35+3.1*e**1.1)*out*go,up=(.55+3.9*e**.8*(.55+.55*r()))*(wheel?.70:1.05)*(p.big&&side<0?.74:1)*go,ahead=v*(.52-.34*e+.12*(r()-.5))*(wheel?1:.55)
   a.set([x+.1*(r()-.5),level-.01,line(x)+side*.05,timeAt(at)+.05*r()],i*4)
   b.set([(ahead-wide*tan)/n,up,(ahead*tan+wide)/n,deep>.05?(.055+.15*r()**2+.05*e)*(.6+.4*size):0],i*4);c.set([r()*100,e],i*2)}
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));g.setIndex([0,1,2,2,1,3]);g.instanceCount=N
  g.setAttribute('a',new T.InstancedBufferAttribute(a,4));g.setAttribute('b',new T.InstancedBufferAttribute(b,4));g.setAttribute('c',new T.InstancedBufferAttribute(c,2))
  const u={...uni,shift:{value:new T.Vector3()},late:{value:0},level:{value:level},dirt:{value:p.big?1:.45},ride:{value:new T.Vector3()}}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
   vertexShader:`attribute vec4 a,b;attribute vec2 c;uniform vec3 here,shift,ride;uniform float now,late,level,shutter;varying vec2 q;varying vec3 vV;varying float t,sd,lng,h,R;
    void main(){t=now-a.w-late;float s=max(0.,t),drag=(1.-exp(-s*1.3))/1.3,slow=exp(-s*1.3);vec3 P=a.xyz+shift-here+vec3(b.x*drag,b.y*s-4.905*s*s,b.z*drag),V=vec3(b.x*slow,b.y-9.81*s,b.z*slow);
     R=b.w*(.45+2.3*(1.-exp(-s*2.6)));h=P.y+here.y-shift.y-level;sd=c.x;vec4 C=viewMatrix*vec4(P,1.);vec3 W=mat3(viewMatrix)*V;vec2 d=length(W.xy)>1e-3?normalize(W.xy):vec2(0.,1.);
     lng=1.+min(1.1,length(W.xy)*.24)*(1.-.5*smoothstep(.3,.9,s));q=position.xy;C.xy+=(d*q.x*lng+vec2(-d.y,d.x)*q.y*.82)*R;vV=C.xyz;
     gl_Position=projectionMatrix*C;if(t<0.||t>1.15||b.w<=0.||-C.z<.5)gl_Position=vec4(2.,2.,2.,1.);}`,
   fragmentShader:`uniform vec3 SUN;uniform mat4 camWorld;uniform sampler2D D;uniform float dirt,pixel;uniform vec2 nf;varying vec2 q;varying vec3 vV;varying float t,sd,lng,h,R;
    ${vistaLookup}
    vec3 h3(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yxz+33.33);return fract((a.xxy+a.yzz)*a.zyx);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i).x,h3(i+vec2(1,0)).x,f.x),mix(h3(i+vec2(0,1)).x,h3(i+1.).x,f.x),f.y);}
    // One drop per cell, most of them small. x: cover, y: light across the drop
    vec2 drops(vec2 p,float much,float cell){vec2 i=floor(p),f=fract(p);vec3 k=h3(i+sd*7.);float r=.05+.27*k.z*k.z*k.z*k.z*k.z;vec2 d=f-(.5+(k.xy-.5)*(1.-2.2*r));d.x*=mix(.62,.20,smoothstep(1.1,1.9,lng)*(.5+.5*k.x));float l=length(d)/r,on=step(fract(k.x*13.7+k.y*7.3),much);
     // Big enough to see into, a drop is glass: clear in the middle, bright at the rim and where the sun enters
     float spark=smoothstep(.55,.12,length(d/r-vec2(.22,.34))),glass=smoothstep(1.1,3.2,r*cell);
     float cover=smoothstep(1.,.55,l)*mix(1.,.16+.42*smoothstep(.45,.92,l)+.8*spark,glass);return vec2(cover*(.45+.55*k.y),mix(.55+.75*smoothstep(.9,.2,length(d/r-vec2(.1,.35))),.35+.5*smoothstep(.5,.95,l)+1.1*spark,glass))*on;}
    void main(){float dz=texelFetch(D,ivec2(gl_FragCoord.xy),0).r;if(gl_FragCoord.z>dz||h<-.02)discard;float gap=nf.x*nf.y/(nf.y-dz*(nf.y-nf.x))+vV.z;float rr=dot(q,q);if(rr>1.)discard;
     float body=(1.-rr)*(1.-rr),young=exp(-t*3.2);vec2 p=vec2(q.x*lng,q.y*.82)*R;
     // Drops keep their real size while the handful grows, so it opens up instead of blowing up
     float much=clamp(body*(.30+1.0*young),0.,.95),px=1./(pixel*-vV.z),near=smoothstep(.016,.005,2./px);
     // No two handfuls are alike: some are mostly mist, some are heavy clots. Inside one, the water hangs in ropes along its flight
     float kind=fract(sd*5.31),rope=smoothstep(.34,.78,.65*vn(vec2(p.x*7.,p.y*34.)+sd*3.)+.35*vn(vec2(p.x*19.,p.y*80.)+sd*9.));
     much*=mix(.25,1.15,smoothstep(.15,.8,kind))*mix(.22,1.5,rope);
     vec2 O=drops(p*21./(1.+t*.4)+sd*2.,much*.46*step(.35,kind),px*(1.+t*.4)/21.)*smoothstep(1.4,3.,-vV.z);
     vec2 A=drops(p*46./(1.+t*.5)+sd,much*.36,px*(1.+t*.5)/46.),B=drops(p*105.+sd*3.,much*.40,px/105.),C=drops(p*215.+sd*5.,much*.42,px/215.)*near;
     float a=max(O.x*.92,max(A.x*.86,max(B.x*.70,C.x*.50))),shine=max(max(O.x*O.y,A.x*A.y),max(B.x*B.y,C.x*C.y*.9));
     // Between the drops hangs a haze of the ones too small to see
     float veil=body*(.028+.27*young)*mix(1.4,.5,kind)*mix(.15,1.8,rope);a=max(a,veil);if(a<.01)discard;
     vec3 see=normalize((camWorld*vec4(normalize(vV),0.)).xyz);float to=max(0.,dot(see,SUN));
     vec3 sky=vista(vec3(see.x,.55,see.z),5.),light=sky*.95+vec3(1.,.82,.60)*(.30+2.1*pow(to,3.)+4.2*pow(to,14.));
     vec3 tint=mix(vec3(1.),mix(vec3(.44,.34,.25),vec3(1.,.93,.84),smoothstep(.0,.8,shine)),dirt*(.45+.55*fract(sd*3.7)));
     a*=mix(smoothstep(0.,R*1.5,gap),smoothstep(0.,R*.5,gap),step(veil+.01,a));
     gl_FragColor=vec4(light*tint*mix(.62,1.15,clamp(shine,0.,1.)),a*smoothstep(-.02,.04,h)*smoothstep(1.1,.6,t)*smoothstep(0.,.03,t)*smoothstep(.5,1.5,-vV.z));}`})
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=4.7;mesh.visible=false;group.add(mesh);list.push({p,mesh,u})
 }
 return {group,update(x,y,z,now){uni.here.value.set(x,y,z);uni.now.value=now
  for(const {p,mesh,u} of list){const n=floor((x-p.x+5)/L),d=x-p.x-n*L;mesh.visible=d>p.from-1.2&&d<p.to+7;u.shift.value.set(n*L,-grade*n*L,0);u.late.value=n*lapSeconds}}}
}
