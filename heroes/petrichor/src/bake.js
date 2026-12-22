// Every surface and the whole panorama are painted by the GPU at load. No image files.
import * as T from 'three'
const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
const tri=new T.BufferGeometry()
tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
const scene=new T.Scene(),quad=new T.Mesh(tri);quad.frustumCulled=false;scene.add(quad)
export const vert='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function pass(fragmentShader,uniforms={},extra={}){
 return new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:vert,fragmentShader:'precision highp float;precision highp sampler3D;in vec2 vUv;\n'+(extra.raw?'':'layout(location=0) out vec4 o;\n')+fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,...(extra.params||{})})
}
export function draw(gpu,material,target){
 quad.material=material
 const old=gpu.getRenderTarget(),auto=gpu.autoClear;gpu.autoClear=false
 gpu.setRenderTarget(target);gpu.render(scene,cam);gpu.setRenderTarget(old);gpu.autoClear=auto
}
// Repeating noise used by all tiles
const lib=`
uint H(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v.x^v.z;}
float h1(ivec2 p,int s){return float(H(uvec3(p+4096,s+17))>>8u)/16777216.;}
vec3 h3(ivec2 p,int s){uint a=H(uvec3(p+4096,s+17));uint b=a*747796405u+2891336453u;uint c=b*747796405u+2891336453u;return vec3(a>>8u,b>>8u,c>>8u)/16777216.;}
ivec2 W(ivec2 p,ivec2 n){return ((p%n)+n)%n;}
float gn(vec2 p,ivec2 n,int s){ivec2 i=ivec2(floor(p));vec2 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(o) dot(normalize(h3(W(i+ivec2(o),n),s).xy-.5+1e-4),f-vec2(o))
 return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y)*1.5;}
float fbm(vec2 uv,ivec2 n,int oct,int s){float a=.5,v=0.;for(int i=0;i<oct;i++){v+=a*gn(uv*vec2(n),n,s+i);n*=2;a*=.5;}return v;}
// distance to nearest cell point, second nearest, and the cell's random values
vec4 cell(vec2 p,ivec2 n,int s,out vec3 id){ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=9.,b=9.;vec2 r=vec2(0);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=ivec2(x,y);vec3 q=h3(W(i+g,n),s);vec2 d=vec2(g)+.12+.76*q.xy-f;float l=dot(d,d);if(l<a){b=a;a=l;r=d;id=h3(W(i+g,n),s+91);}else if(l<b)b=l;}
 return vec4(sqrt(a),sqrt(b),r);}
`
const surfaces={
 // Packed, soaked earth with stones pressed into it
 soil:`vec4 surf(vec2 u){vec3 id;
  float big=fbm(u,ivec2(4),6,1);
  float h=.38+.36*big;
  vec3 c=mix(vec3(.105,.075,.052),vec3(.20,.148,.105),smoothstep(-.35,.45,big+.35*fbm(u,ivec2(17),4,7)));
  c*=.82+.45*(fbm(u,ivec2(48),3,11)+.5);
  for(int k=0;k<4;k++){ivec2 n=ivec2(k==0?7:k==1?17:k==2?38:84);vec2 w=u+.6*vec2(gn(u*vec2(n)*2.,n*2,40+k),gn(u*vec2(n)*2.,n*2,50+k))/vec2(n)*.35;
   vec4 q=cell(w*vec2(n),n,20+k*3,id);float keep=step(id.x,k==0?.34:k==1?.42:k==2?.52:.6);
   float r=.24+.24*id.y,rock=keep*smoothstep(r,r*.55,q.x);float dome=keep*sqrt(max(0.,1.-q.x*q.x/(r*r)));
   float face=clamp(.5+dot(q.zw,(id.yz-.5)*4.),0.,1.);
   vec3 s=mix(vec3(.13,.135,.145),vec3(.34,.325,.30),id.z*id.z);s=mix(s,vec3(.24,.17,.12),step(.8,id.y));
   s*=.78+.3*face+.22*fbm(u,ivec2(60),3,33);
   c=mix(c,s,rock);c*=1.-.45*keep*smoothstep(r*1.5,r,q.x)*(1.-rock);
   float amp=k==0?.36:k==1?.24:k==2?.13:.06;h=mix(h,h*.75+amp*(.55+.6*dome+.16*face),rock);}
  h+=.045*fbm(u,ivec2(90),3,61);
  return vec4(c,h);}
  float rough(vec4 s){return .5+.25*s.a;}`,
 // Cleaved slate: tilted plates, broken edges, hairline cracks
 slate:`vec4 surf(vec2 u){vec3 id;
  vec2 w=u+.05*vec2(fbm(u,ivec2(4),4,3),fbm(u,ivec2(4),4,9));
  float big=fbm(w,ivec2(2),5,1),grain=fbm(u,ivec2(30,70),5,30),grit=fbm(u,ivec2(120),3,36);
  float h=.5+.3*big;vec3 c=vec3(0);float dark=0.,tone=0.;
  // Broken plates at four sizes. Each one is a tilted plane, so light catches whole facets.
  for(int k=0;k<4;k++){ivec2 n=k==0?ivec2(3,2):k==1?ivec2(6,5):k==2?ivec2(13,10):ivec2(31,22);
   vec4 q=cell(w*vec2(n)+.35*vec2(fbm(u,n*3,3,70+k),fbm(u,n*3,3,80+k)),n,12+k*2,id);
   float amp=k==0?.22:k==1?.15:k==2?.085:.04;float sel=k<2?1.:step(.38,id.z);
   h+=sel*amp*(dot(q.zw,(id.xy-.5)*2.6)+(id.z-.5)*1.1);
   float cr=smoothstep(k==0?.05:.075,.0,q.y-q.x)*sel*step(.3,id.x+.25*float(k==0));dark=max(dark,cr*(k==0?.45:.5-.1*float(k)));h-=cr*amp*.3;tone+=sel*(id.x-.5)*(k==0?.34:.24);}
  h+=.05*grain+.03*grit;
  c=mix(vec3(.105,.12,.135),vec3(.265,.275,.28),clamp(.45+.9*tone+.55*grain+.4*big,0.,1.));
  c=mix(c,vec3(.255,.195,.14),.55*smoothstep(.12,.5,fbm(u,ivec2(5),5,44)));
  c*=1.-.62*dark;c*=.85+.4*(grit+.4);
  float li=smoothstep(.2,.32,fbm(u,ivec2(9),5,50))*smoothstep(-.1,.25,fbm(u,ivec2(31),3,55));
  c=mix(c,vec3(.40,.42,.34),li*.5);
  return vec4(c,h);}
  float rough(vec4 s){return .42+.3*s.a;}`,
 // Needle litter, twigs and moss cushions
 duff:`vec4 surf(vec2 u){
  float m=fbm(u,ivec2(3),5,2);float moss=smoothstep(-.02,.2,m);
  float h=.25+.22*m;vec3 c=vec3(.075,.052,.036)*(.8+.6*(fbm(u,ivec2(20),4,3)+.5));
  for(int k=0;k<9;k++){ivec2 n=ivec2(14+k*5);vec2 p=u*vec2(n);ivec2 i=ivec2(floor(p));vec2 f=fract(p);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 g=ivec2(x,y);vec3 q=h3(W(i+g,n),60+k);vec3 r=h3(W(i+g,n),160+k);
    vec2 d=f-vec2(g)-q.xy;float a=q.z*6.2831853;vec2 t=vec2(cos(a),sin(a));float al=dot(d,t);float ac=dot(d,vec2(-t.y,t.x))+.25*al*al*(r.x-.5);
    float len=.42+.5*r.y,wd=(k==0?.06:.028)*(.6+.8*r.z);float s=smoothstep(wd,wd*.45,abs(ac))*smoothstep(len,len*.9,abs(al));
    vec3 col=mix(vec3(.17,.095,.05),vec3(.36,.225,.125),r.x*r.x);if(k==0)col=vec3(.13,.10,.08);
    float top=.32+.045*float(k)+.12*r.z;s*=1.-moss*.93;
    if(s>.0&&top>h-.02){c=mix(c,col*(.65+.6*r.z),s);h=mix(h,top,s*.9);}else c*=1.-.02*s;}}
  float tuft=fbm(u,ivec2(26),4,90);float fz=fbm(u,ivec2(110),3,94);
  vec3 mc=mix(vec3(.05,.085,.02),vec3(.20,.27,.065),smoothstep(-.4,.5,tuft+.8*fz));
  c=mix(c,mc,moss);h=mix(h,.5+.42*tuft+.24*fz+.25*moss,moss);
  return vec4(c,h);}
  float rough(vec4 s){return .8;}`,
 // Cedar bark in long fibrous strips
 bark:`vec4 surf(vec2 u){
  vec2 w=u+vec2(.035*fbm(u,ivec2(4,2),4,5),0.);
  float a=1.-abs(fbm(w,ivec2(9,2),5,1))*3.4;float b=1.-abs(fbm(w,ivec2(22,4),4,8))*2.6;
  float f=fbm(w,ivec2(90,9),3,15);
  float h=.2+.5*clamp(a,0.,1.)+.22*clamp(b,0.,1.)+.12*f;
  vec3 c=mix(vec3(.04,.03,.026),vec3(.21,.155,.12),smoothstep(.2,.95,h));c=mix(c,vec3(.24,.22,.2),.5*smoothstep(.1,.5,fbm(u,ivec2(6,3),4,31)));
  c*=.8+.5*(f+.5);
  float g=smoothstep(.12,.34,fbm(u,ivec2(5,4),5,77));c=mix(c,vec3(.12,.165,.05),g*.65);
  return vec4(c,h);}
  float rough(vec4 s){return .8;}`
}
export function surfaceMaps(gpu,size=1024){
 const make=(srgb)=>{const t=new T.WebGLRenderTarget(size,size,{type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:Math.min(8,gpu.capabilities.getMaxAnisotropy())});return t}
 const out={}
 for(const name in surfaces){
  const a=make(),b=make()
  const m1=pass(lib+surfaces[name]+'void main(){vec4 s=surf(vUv);o=vec4(sqrt(clamp(s.rgb,0.,1.)),clamp(s.a,0.,1.));}')
  draw(gpu,m1,a)
  const m2=pass(lib+surfaces[name]+`uniform sampler2D A;uniform float N;
   float hh(vec2 d){return textureLod(A,vUv+d/N,0.).a;}
   void main(){vec4 s=texture(A,vUv);
    vec2 g=vec2(hh(vec2(1,0))-hh(vec2(-1,0)),hh(vec2(0,1))-hh(vec2(0,-1)))+.5*vec2(hh(vec2(2,0))-hh(vec2(-2,0)),hh(vec2(0,2))-hh(vec2(0,-2)));
    vec3 n=normalize(vec3(-g*N/${name==='bark'?'90.':'75.'},1.));
    float ao=0.;for(int i=0;i<16;i++){float a=float(i)*2.4;float r=2.+float(i)*1.6;ao+=max(0.,hh(vec2(cos(a),sin(a))*r)-s.a)/(1.+r*.08);}
    o=vec4(n.xy*.5+.5,clamp(rough(vec4(s.rgb*s.rgb,s.a)),0.,1.),clamp(1.-ao*.42,0.,1.));}`,{A:{value:a.texture},N:{value:size}})
  draw(gpu,m2,b);m1.dispose();m2.dispose()
  out[name]=a.texture;out[name+'N']=b.texture
 }
 return out
}
