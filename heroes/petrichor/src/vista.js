// The far world. Mountains, a cloud sea and a broken storm ceiling are ray-marched
// once into a wide panorama. It is real 3D when it is painted, and it costs one
// texture lookup per pixel afterwards. The same panorama lights every wet surface.
import * as T from 'three'
import {pass,draw} from './bake.js'
export const SUN=new T.Vector3(.80,.318,-.53).normalize()
export const HI=[-28,46]
const code=`
uniform sampler3D N3;uniform vec3 SUN;
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(N3,(i+f+.5)/64.).r;}
float n2(vec2 p){return n3(vec3(p,7.3));}
float f3(vec3 p,int o){float a=.5,v=0.;for(int i=0;i<o;i++){v+=a*n3(p);p=p*2.03+vec3(17.1,9.2,3.7);a*=.5;}return v;}
const mat2 R=mat2(.8,-.6,.6,.8);
float ridge(vec2 p){float a=.5,v=0.,w=1.;vec2 q=p;for(int i=0;i<9;i++){float n=1.-abs(2.*n2(q)-1.);n*=n;v+=a*n*w;w=clamp(n*1.55,0.,1.);q=R*q*2.02+vec2(31.7,11.3);a*=.5;}return v;}
// Metres, relative to the rider. Sharp ranges to the left and ahead, lower ones behind.
float land(vec2 p){float r=length(p);vec2 q=p+900.*vec2(n2(p/5200.+3.),n2(p/5200.+19.));
 float peaks=ridge(q/6400.+vec2(4.35,1.72));
 float lift=smoothstep(2600.,8200.,r);
 float h=-1250.+peaks*mix(1050.,3250.,lift)+260.*(n2(p/2600.)-.5)*lift;
 return h-r*r/12742000.*1.;}
vec3 airTone(vec3 rd){float s=max(0.,dot(rd,SUN));float up=clamp(rd.y,0.,1.);
 vec3 far=mix(vec3(.37,.45,.52),vec3(1.22,.86,.52),pow(s,5.));far=mix(far,vec3(.24,.30,.37),smoothstep(.1,-1.,dot(normalize(rd.xz),normalize(SUN.xz))));
 vec3 zen=mix(vec3(.10,.17,.27),vec3(.24,.32,.42),pow(s,3.));
 vec3 c=mix(far,zen,1.-exp(-up*4.2));return c+vec3(2.4,1.35,.58)*pow(s,26.)*.6+vec3(6.,3.9,1.9)*pow(s,260.)*.7;}
float puff(vec2 p,float z){float a=.5,v=0.;for(int i=0;i<4;i++){float n=abs(2.*n3(vec3(p,z))-1.);v+=a*n;p=R*p*2.07+7.3;a*=.5;}return v;}
float sheet(vec2 p){return -520.+470.*(f3(vec3(p/2300.,1.),3)-.42)+230.*(puff(p/980.,4.)-.4)+70.*(puff(p/260.,9.)-.4);}
float cover(vec3 p){vec2 d=normalize(p.xz+1.);float toward=dot(d,normalize(SUN.xz));
 return mix(.64,.445,smoothstep(-.45,.9,toward));}
float cloud(vec3 p,int o){float y=(p.y-1500.)/1700.;if(y<0.||y>1.)return 0.;
 float shape=f3(p/vec3(2300.,1500.,2300.)+vec3(2.7,0.,8.1),o);
 float prof=smoothstep(0.,.12,y)*(1.-smoothstep(.45,1.,y));
 float body=shape-(1.-cover(p));if(body<-.02)return 0.;
 if(o>5){float e=0.,a=.5;vec3 q=p/330.;for(int i=0;i<4;i++){e+=a*abs(2.*n3(q)-1.);q=q*2.1+4.7;a*=.5;}body-=.15*e*(1.-smoothstep(0.,.30,body));body+=.035;}
 return clamp(body*3.6*prof,0.,1.);}
float hg(float c,float g){return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25;}
vec3 view(vec3 rd,float j,int q){
 vec3 sky=airTone(rd);float s=dot(rd,SUN);
 // the ceiling
 vec3 col=vec3(0);float T=1.;
 if(rd.y>.012){float a=1500./rd.y,b=min(3200./rd.y,a+26000.);int n=q==1?72:28;float ds=(b-a)/float(n),t=a+ds*j;float reach=exp(-a/30000.);
  float ph=.55*hg(s,.72)+.45*hg(s,-.12)+.12;
  for(int i=0;i<n;i++){vec3 p=rd*t;float d=cloud(p,6);if(d>.004){float od=0.;for(int k=1;k<=5;k++)od+=cloud(p+SUN*(70.*float(k*k)),4)*70.*float(2*k-1);
    float light=exp(-od*.0052)+.20*exp(-od*.0014);float y=(p.y-1500.)/1700.;
    vec3 amb=mix(vec3(.060,.076,.098),vec3(.26,.33,.43),y*y+.12)*(.55+.6*smoothstep(-.4,1.,s));
    vec3 lit=amb+vec3(4.2,3.35,2.5)*light*ph;float ext=d*.0052;float tr=exp(-ext*ds);col+=T*(1.-tr)*lit;T*=tr;if(T<.01)break;}
   t+=ds;}
  vec3 haze=airTone(normalize(vec3(rd.x,.03,rd.z)));col=mix(haze*(1.-T),col,reach);}
 {vec2 az=normalize(rd.xz);float veil=smoothstep(.45,.8,n3(vec3(az*5.,3.))*.7+.3*n3(vec3(az*34.,rd.y*1.2)))*smoothstep(.30,.02,rd.y)*smoothstep(.25,-.5,dot(normalize(rd.xz),normalize(SUN.xz)));vec3 gr=vec3(.105,.13,.155);col=mix(col,gr*(1.-T*.0),veil*.75);T*=1.-veil*.75;}
 vec3 sun=vec3(46.,31.,16.)*smoothstep(.99989,.99996,s);
 vec3 back=(sky+sun)*T+col;
 // the ranges
 float t=600.+90.*j,hit=0.;int n=q==1?230:90;
 if(rd.y<.36)for(int i=0;i<n;i++){vec3 p=rd*t;float h=land(p.xz);float d=p.y-h;if(d<t*.0004){hit=t;break;}t+=max(7.,d*(q==1?.36:.6));if(t>26000.||p.y>2400.)break;}
 float end=hit>0.?hit:26000.;
 if(hit>0.){vec3 p=rd*hit;float e=max(9.,hit*.0014);
  vec3 nn=normalize(vec3(land(p.xz-vec2(e,0))-land(p.xz+vec2(e,0)),2.*e,land(p.xz-vec2(0,e))-land(p.xz+vec2(0,e))));
  float sh=1.;if(q==1){float u=40.;for(int i=0;i<34;i++){vec3 w=p+SUN*u;float d=w.y-land(w.xz);sh=min(sh,max(0.,.5+d/(u*.05)));if(sh<.02||w.y>2200.)break;u+=max(26.,d*.7);}sh=clamp(sh,0.,1.);}
  float rough=f3(vec3(p.xz/210.,p.y/160.),4);
  float snow=smoothstep(170.,520.,p.y+330.*(rough-.5))*smoothstep(.50,.74,nn.y+.35*(rough-.5));
  float trees=(1.-smoothstep(-160.,190.,p.y+260.*(rough-.5)))*smoothstep(.42,.72,nn.y);
  vec3 alb=mix(vec3(.105,.105,.112),vec3(.19,.175,.16),rough);alb=mix(alb,vec3(.022,.034,.022)*(.6+rough),trees);alb=mix(alb,vec3(.78,.82,.88),snow);
  // cloud shadows drift over the faces
  float patchy=smoothstep(.36,.6,f3(vec3(p.xz/2100.,3.),3));
  vec3 L=vec3(5.3,3.5,2.05)*max(0.,dot(nn,SUN))*sh*mix(.22,1.,patchy)+vec3(.30,.38,.50)*(.55+.45*nn.y);
  vec3 c=alb*L;float fog=1.-exp(-hit/9800.-.62*smoothstep(80.,-380.,p.y));vec3 air=airTone(normalize(vec3(rd.x,max(.02,rd.y),rd.z)));
  back=mix(c,air*.86,fog);}
 // the cloud sea in the valleys
 if(rd.y<.03){float a=max(150.,(-60.)/min(-1e-4,rd.y));if(rd.y>=-.004)a=max(a,6000.);float b=min(end,rd.y<-.004?-900./rd.y:end);
  if(b>a){int m=q==1?96:28;float ds=(b-a)/float(m);ds=min(ds,420.);float u=a+ds*j,V=1.;vec3 acc=vec3(0);
   for(int i=0;i<m;i++){vec3 p=rd*u;float top=sheet(p.xz);float d=smoothstep(45.,-60.,p.y-top);
    if(d>.003){float up=smoothstep(-560.,-180.,p.y);float od=max(0.,sheet(p.xz+SUN.xz*120.)-(p.y+SUN.y*120.))*.010+max(0.,sheet(p.xz+SUN.xz*330.)-(p.y+SUN.y*330.))*.008+max(0.,sheet(p.xz+SUN.xz*760.)-(p.y+SUN.y*760.))*.006;
     vec3 lit=vec3(.17,.235,.315)*(.35+1.05*up)+vec3(2.75,2.28,1.72)*exp(-od)*(.13+.30*hg(s,.55));
     float tr=exp(-d*.0065*ds);acc+=V*(1.-tr)*lit;V*=tr;if(V<.01)break;}u+=ds;if(u>b)break;}
   float fade=1.-exp(-a/17000.);vec3 air=airTone(normalize(vec3(rd.x,.02,rd.z)));acc=mix(acc,air*.9*(1.-V),fade);back=back*V+acc;}
  }
 return max(back,vec3(0));}
`
export function noiseVolume(){
 const n=64,a=new Uint8Array(n**3);let s=90210
 for(let i=0;i<a.length;i++){s=Math.imul(s,1664525)+1013904223|0;a[i]=s>>>24}
 const t=new T.Data3DTexture(a,n,n,n);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter
 t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t
}
export function makeVista(gpu,width,height){
 const noise=noiseVolume(),shared={N3:{value:noise},SUN:{value:SUN}}
 const full=new T.WebGLRenderTarget(1024,512,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const wide=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 full.texture.mapping=T.EquirectangularReflectionMapping
 const jitter='float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));'
 const dir='float a=(vUv.x-.5)*6.2831853;vec3 rd=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e));'
 const small=pass(code+`void main(){${jitter}float e=(vUv.y-.5)*3.14159265;${dir}
   vec3 c=view(rd,j,0);
   // Below the horizon the reflections should see dark, wet hillside.
   c=mix(c,vec3(.032,.036,.03),smoothstep(-.02,-.35,rd.y)*.85);o=vec4(min(c,vec3(30.)),1.);}`,shared)
 const large=pass(code+`uniform vec2 span;uniform vec2 px;void main(){${jitter}vec3 c=vec3(0);
   {float e=mix(span.x,span.y,vUv.y);${dir}c+=view(rd,j,1);}
   o=vec4(min(c,vec3(60.)),1.);}`,{...shared,span:{value:new T.Vector2(HI[0],HI[1]).multiplyScalar(Math.PI/180)},px:{value:new T.Vector2(1/width,1/height)}})
 draw(gpu,small,full);small.dispose()
 const strips=Math.max(12,Math.round(width/96))
 // Paint in strips so the page stays alive while it loads.
 async function paint(progress){
  wide.scissorTest=true
  for(let i=0;i<strips;i++){
   const x=Math.floor(i*width/strips);wide.scissor.set(x,0,Math.floor((i+1)*width/strips)-x,height)
   draw(gpu,large,wide)
   if(i%4===3){gpu.getContext().flush();progress?.(i/strips);await new Promise(r=>setTimeout(r,0))}
  }
  wide.scissorTest=false;large.dispose()
 }
 return {full:full.texture,wide:wide.texture,noise,paint}
}
export const vistaLookup=`
uniform sampler2D vistaWide,vistaFull;
vec3 vista(vec3 d,float lod){float e=asin(clamp(d.y,-1.,1.)),a=atan(d.z,d.x)/6.2831853+.5;
 vec3 low=textureLod(vistaFull,vec2(a,e/3.14159265+.5),lod).rgb;
 if(lod>1.5)return low;
 float v=(e-(${(HI[0]*Math.PI/180).toFixed(5)}))/${((HI[1]-HI[0])*Math.PI/180).toFixed(5)};
 vec3 hi=textureLod(vistaWide,vec2(a,clamp(v,.001,.999)),0.).rgb;
 return mix(low,hi,smoothstep(0.,.05,v)*smoothstep(1.,.93,v));}
`
