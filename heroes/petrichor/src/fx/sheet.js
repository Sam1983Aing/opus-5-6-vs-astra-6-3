// The wall of water a tyre pushes out of a pool. Each column of the sheet is the water that
// left the wheel at one moment, each row left a little faster. Every point follows its own
// arc of ride time, so the sheet rises, stretches, tears into threads and falls, and it
// stops in the air when the clock stops.
import * as T from 'three'
import {L,grade,line,track,smooth,yaw,POOLS,toBend} from '../path.js'
import {timeAt,velocity,lapSeconds} from '../pace.js'
import {vistaLookup,SUN} from '../vista.js'
const {floor,sin,hypot}=Math
export function makeSheets(base,low){
 const rows=low?12:20,group=new T.Group(),list=[]
 const uni={...base,here:{value:new T.Vector3()},now:{value:0}}
 for(const p of POOLS){
  const size=p.big?1:.40,cols=p.big?(low?110:280):(low?36:80),span=p.to-p.from,pos=[],vel=[],uvs=[],idx=[];let base0=0
  for(const wheel of [0,1])for(const side of [-1,1]){
   const reach=wheel?.6:-.62,out=p.big?(side>0?1.35:.62):.85,k=side*3+wheel*7
   for(let i=0;i<=cols;i++){
    const f=i/cols,x=p.x+p.from-.12+(span+.1)*f,at=x-reach,t0=timeAt(at),tan=yaw(x),v=velocity(at),level=track(p.x)+p.level,n=hypot(1,tan)
    // How much water is there to throw: none at the lip, all of it in the middle
    const deep=smooth(-.02,.16,f)*(1-smooth(.80,1.02,f)),lump=.80+.14*sin(x*5.1+k)+.10*sin(x*11.7+k*2)+.07*sin(x*23.+k*3)+.05*sin(x*47.+k)
    for(let j=0;j<=rows;j++){
     const e=j/rows,go=size**.5*deep*lump,wide=side*(.40+3.0*e**1.1)*out*go,up=(.5+3.7*e**.75*(wheel?.80:1.12))*(p.big&&side<0?.72:1)*go,ahead=v*(.50-.34*e)*(wheel?1:.5)
     pos.push(x,level-.02,line(x)+side*.035);vel.push((ahead-wide*tan)/n,up,(ahead*tan+wide)/n);uvs.push(x*1.7+k,e,t0,size*deep)
     if(i<cols&&j<rows){const a=base0+i*(rows+1)+j,b=a+rows+1;idx.push(a,b,a+1,a+1,b,b+1)}}}
   base0+=(cols+1)*(rows+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('vel',new T.Float32BufferAttribute(vel,3));g.setAttribute('info',new T.Float32BufferAttribute(uvs,4));g.setIndex(idx)
  const u={...uni,shift:{value:new T.Vector3()},late:{value:0},level:{value:track(p.x)+p.level},dirt:{value:p.big?1:.35}}
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,
   vertexShader:`attribute vec3 vel;attribute vec4 info;uniform vec3 here,shift;uniform float now,late,level;varying vec4 vI;varying vec3 vV;varying float age,under;
    void main(){float t=now-info.z-late;age=t;float s=max(0.,t),drag=(1.-exp(-s*1.1))/1.1;vec3 P=position+vec3(vel.x*drag,vel.y*s-4.905*s*s,vel.z*drag);
     // The rim frays: neighbouring threads leave at slightly different speeds
     P+=vel*vec3(.6,1.,1.)*drag*.07*info.y*info.y*(sin(info.x*31.)+sin(info.x*53.7+2.));
     under=P.y-level;P+=shift-here;vI=info;vec4 c=viewMatrix*vec4(P,1.);vV=c.xyz;gl_Position=projectionMatrix*c;if(t<-.02||t>1.1)gl_Position=vec4(2.,2.,2.,1.);}`,
   fragmentShader:`uniform vec3 SUN;uniform mat4 camWorld;uniform sampler2D D;uniform float dirt;varying vec4 vI;varying vec3 vV;varying float age,under;
    ${vistaLookup}
    float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
    void main(){if(age<0.||under<-.015||gl_FragCoord.z>texelFetch(D,ivec2(gl_FragCoord.xy),0).r)discard;
     float e=vI.y;vec2 q=vec2(vI.x*2.2,e*3.+age*1.5);
     // A sheet of water does not fray, it opens in round holes. They grow until only a net of threads is left
     // between them, and then the threads let go too. Every hole has its own moment, so no two parts look alike.
     vec2 g=vec2(vI.x*9.5,e*10.-age*1.2);g+=(vec2(vn(g*.9+3.),vn(g*.9+17.))-.5)*1.1;vec2 gi=floor(g),gf=fract(g);float near1=9.,lot=0.;
     for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),k=gi+o;vec2 h2=vec2(hs(k),hs(k+37.));vec2 dd=o+h2-gf;float l=dot(dd,dd);if(l<near1){near1=l;lot=hs(k+71.);}}near1=sqrt(near1);
     float ripe=1.5*age+3.*age*age+.42*e*e-.30*lot-.16+.35*(vn(vec2(vI.x*2.3,age*2.))-.5),rad=.92*smoothstep(-.05,.95,ripe),film=near1-rad-.20*vn(g*4.)-.14*vn(g*11.)*smoothstep(.03,.25,age);
     // The upper rim ends in fingers, and close to the drops everything is grain
     film-=.34*smoothstep(.03,.22,age)*vn(vec2(vI.x*44.,e*30.));
     film-=1.2*smoothstep(.0,.30,e-(.62+.45*vn(vec2(vI.x*7.,2.))-.5*age));
     float a=smoothstep(.0,.05+.34*smoothstep(.05,.24,age)+.08*e,film);if(a<.01)discard;
     float lip=1.-smoothstep(.03,.20,film);
     // Seen from its edge the sheet is only a pale blade, so it fades as it turns away
     vec3 flat0=normalize(cross(dFdx(vV),dFdy(vV)));a*=smoothstep(.10,.50,abs(dot(flat0,normalize(vV))));if(a<.01)discard;
     vec3 n=normalize(flat0+vec3(0.,0.,.9));float b1=vn(q*4.+9.),b2=vn(q*4.+vec2(9.35,9.)),b3=vn(q*4.+vec2(9.,9.35));float f1=vn(q*19.),f2=vn(q*19.+vec2(.6,0.)),f3=vn(q*19.+vec2(0.,.6));n=normalize(n+vec3(b1-b2,b1-b3,0.)*2.2+vec3(f1-f2,f1-f3,0.)*1.5);
     vec3 v=normalize(vV);if(dot(n,v)>0.)n=-n;float c=max(0.,dot(-v,n)),F=.03+.97*pow(1.-c,5.);
     vec3 thru=normalize((camWorld*vec4(normalize(v-n*.30*(1.+lip)),0.)).xyz),up=normalize((camWorld*vec4(reflect(v,n),0.)).xyz),see=normalize((camWorld*vec4(v,0.)).xyz);
     vec3 behind=vista(thru,2.5),sky=vista(up,1.5);float to=max(0.,dot(see,SUN));
     // Muddy water glows amber when the sun is behind it
     float thick=mix(.35,1.,lip)*mix(1.,.55,e);vec3 clear=behind*mix(vec3(.90,.92,.92),vec3(.52,.40,.28),dirt*thick);
     // Air caught in the water turns it milky, and milky water lights up
     float froth=smoothstep(.25,.75,vn(q*vec2(9.,5.)+3.)*.6+.4*vn(q*23.))*mix(.45,1.,e);
     vec3 lit=vista(vec3(see.x,.5,see.z),5.)*.85+vec3(1.,.78,.55)*(.60+3.0*pow(to,3.)+5.*pow(to,16.));
     clear=mix(clear,lit*mix(vec3(1.),vec3(.80,.62,.44),dirt*thick),mix(.45,.95,froth)*mix(.75,1.,lip));
     vec3 col=mix(clear,sky,F)+vec3(1.,.80,.56)*(pow(max(0.,dot(up,SUN)),160.)*14.+pow(max(0.,dot(thru,SUN)),60.)*5.);
     float solid=mix(.34,.96,max(lip*.95,max(F,froth*.80)));
     gl_FragColor=vec4(col,min(1.,a*solid)*smoothstep(.31,.12,age)*smoothstep(-.015,.02,under)*vI.w*smoothstep(.55,1.7,length(vV)));}`})
  const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=4.5;mesh.visible=false;group.add(mesh);list.push({p,mesh,u})
 }
 return {group,update(x,y,z,now){
  uni.here.value.set(x,y,z);uni.now.value=now
  for(const {p,mesh,u} of list){const n=floor((x-p.x+5)/L),d=x-p.x-n*L;mesh.visible=d>p.from-1.2&&d<p.to+7;u.shift.value.set(n*L,-grade*n*L,0);u.late.value=n*lapSeconds}
 }}
}
