import * as T from 'three'
const {PI,sin,cos,min,max,pow,floor,sqrt,abs}=Math
// Two fir silhouettes and one layer of projecting boughs in a single
// filtered atlas. The same draw call covers every tree in a trail block.
export function nursery(random){
 const atlas=document.createElement('canvas')
 atlas.width=2048;atlas.height=1536
 const c=atlas.getContext('2d')
 c.lineCap='round';c.lineJoin='round'
 const deep=['#1d2922','#232c26','#181e1c','#1b221f','#273026']
 const bark=['#604637','#463829','#3a3228','#3c3027','#6e5841']
 const lower=['#26352d','#29342a','#2e3b30','#303c2f','#202d29']
 const middle=['#3a4734','#33412e','#35412e','#444c34','#353e2c']
 const spring=['#636238','#60603c','#515737','#606339','#796d3f']
 const glint=['#998145','#ab8c51','#857441','#71663e','#caa562']
 function limb(x,y,X,Y,w,col){
  c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 }
 const choose=(pool,r)=>pool[floor(r()*pool.length)]
 function spray(r,x,y,X,Y,w,light){
  const dx=X-x,dy=Y-y
  const high=light>.63,lo=light<.34
  const dark=choose(lo?deep:lower,r),mid=choose(high?middle:lo?deep:lower,r)
  limb(x,y,X,Y,1.24*w,dark)
  // Clumps retain mass when viewed from far away. Taper the individual
  // needles differently at the light-facing and shaded ends of a spray.
  const d=Math.sqrt(dx*dx+dy*dy)+.001
  const ux=dx/d,uy=dy/d
  for(let k=0;k<17;k++){
   const f=k/17,l=(.63+r()*.78)*(1-f*.44)*w
   const q=k%2?1:-1,a=3.6+5*r(),b=q*(2.2+r()*4.9)
   const tx=x+f*dx,ty=y+f*dy
   const hot=light>.779&&r()>.73
   const col=hot?choose(glint,r):high&&r()>.78?choose(spring,r):q===1?mid:dark
   limb(tx,ty,tx+(ux*a-uy*b)*l,ty+(uy*a+ux*b)*l,1.048*l+.13,col)
  }
 }
 function branch(r,x,y,n,drop,w,light,direction){
  const bend=.045+r()*.14,stages=12+floor(r()*7)
  const X=t=>x+n*t*direction
  const Y=t=>y+drop*t+n*(sin(t*PI)*bend-.061*t*t+.015*sin(13*t))
  let px=x,py=y
  const thick=w*min(2.2,max(.8,n/145))
  for(let i=1;i<=stages;i++){
   const t=i/stages,tx=X(t),ty=Y(t)
   const radius=thick*(1-t)+.65
   limb(px,py,tx,ty,radius*2.1,'#342d25')
   limb(px,py-radius*.56,tx,ty-radius*.56,radius*.6,light>.66?'#957248':'#594831')
   const len=(9+w*9.35)*(1-.625*t)
   const flare=light+.23*(t-.5)+.154*sin(t*9)
   for(let j=0;j<3;j++){
    if(i<4&&r()<.4)continue
    const share=r(),sx=tx+(px-tx)*share,sy=ty+(py-ty)*share
    const down=j===1||j===2&&r()<.5
    const f=.62+.84*r(),size=len*f
    spray(r,sx,sy,sx+direction*(.14+.76*r())*size,sy+size*(down?.45+r()*.28:-.38-r()*.48),(.525+w*.312)*(.72+r()*.42),flare+(down?-.28:.12))
   }
   px=tx;py=ty
  }
 }
 function tree(seed,offset,narrow){
  const r=random(seed)
  c.save();c.translate(offset,0);c.beginPath();c.rect(2,2,636,1532);c.clip()
  const axis=y=>320+4*sin(y*.008)+2*sin(y*.029+.3)
  const width=y=>1+17.3*y/1536
  for(let i=0;i<220;i++){
   const y=10+i*6.98,b=width(y)
   limb(axis(y),y,axis(y+7),y+7,2.08*b,'#46392b')
   limb(axis(y)+.39*b,y,axis(y+7)+.4*b,y+7,.928*b,'#272a21')
   for(let j=0;j<6;j++){
    const d=(r()-.5)*1.62
    limb(axis(y)+b*d,y,axis(y+2)+b*d+.7-r(),y+3+r()*18,.75+r()*1.53,d<-.42&&r()>.67?'#946943':choose(bark,r))
   }
  }
  for(let i=0;i<25;i++){
   const y=1190+r()*307,s=i%2?1:-1
   limb(axis(y),y,axis(y)+s*(17+r()*71),y-13+r()*65,2+r()*3,choose(bark,r))
  }
  // Whorls gather around a common node with occasional broken leaders
  // and a distinct sun-facing edge. Draw from the base toward the tip.
  for(let j=39;j>=0;j--){
   const t=(j+.24)/40,y=28+t*(narrow?1210:1288)
   const W=(3+259*pow(t,.81))*(narrow?.934:1)*(1+.083*sin(j*3.1))
   const size=3+(j%3===0?2:1)
   for(let i=0;i<size;i++){
    const direction=i%2?-1:1,ft=i<2?.66+.34*r():.12+.6*r()
    if(r()<.082&&j>3)continue
    const yy=y+(r()-.5)*34
    const length=ft*W
    const drop=length*(.31*t+.31*r()-.143)-4-(1-t)*13
    const edge=direction<0?.226:.024
    const light=.18+.42*r()+edge+.062*sin(23*t)-.11*t
    branch(r,axis(yy),yy,length,drop,.31+1.96*sqrt(t),light,direction)
   }
  }
  c.restore()
 }
 tree(61,0,false);tree(272,640,true)
 // A projecting limb and its secondary stems. View from the top or side.
 for(let j=0;j<3;j++){
  const r=random(471+j*551)
  c.save();c.translate(1280,512*j)
  c.beginPath();c.rect(4,4,760,504);c.clip()
  limb(0,252,719,254,7,'#382e23')
  for(let i=0;i<30;i++){
   const x=14+i*22.8,k=i/31,s=i%2?1:-1
   const n=(117+72*r())*(1-.61*k)
   branch(r,x,252,n,s*(.85+.4*r())*n,1.68+r()*.64,.29+.27*r()+j*.057,1)
  }
  c.restore()
 }
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const wind={value:0},hill={value:new T.Vector3(0,1,1)}
 const fur=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.365,alphaToCoverage:true})
 fur.onBeforeCompile=s=>{
  s.uniforms.breeze=wind;s.uniforms.gradeAdjust=hill
  s.vertexShader='attribute vec2 anchorRoot; uniform vec3 gradeAdjust; attribute vec4 atlasRect; attribute vec2 flex; uniform float breeze; varying vec2 canopy;\n'+s.vertexShader
   .replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=atlasRect.xy+atlasRect.zw*uv;')
   .replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float root=flex.y>0.?uv.x:uv.y;
     // Higher tips see the sky. Independent branch cards also pick up
     // the afternoon key on the valley side of the tree.
     float openSide=flex.y>0.?clamp(.52-.54*normalize(instanceMatrix[0].xyz).z,0.,1.):1.-uv.x;
     canopy=vec2(root,openSide);
     float phase=breeze+flex.x;
     float sway=(sin(phase)+.33*sin(phase*2.37+root*3.6))*root*root;
     if(flex.y>0.) transformed.y+=sway*.017;
     else transformed.x+=sway*.011;
   `).replace('#include <project_vertex>',`
     vec4 mvPosition = instanceMatrix * vec4(transformed,1.);
     vec2 offset = mvPosition.xy-anchorRoot;
     mvPosition.y=anchorRoot.y+(offset.y*gradeAdjust.z-gradeAdjust.x*offset.x)/gradeAdjust.y;
     mvPosition.x=anchorRoot.x+offset.x*gradeAdjust.z;
     mvPosition = modelViewMatrix * mvPosition;
     // Keep the reverse tracking shot clear of branches between lens and rider.
     // The original chase has a 1.0 relief value and keeps its exact view.
     gl_Position = projectionMatrix * mvPosition;
     if (gradeAdjust.x < -.012 && mvPosition.z > -2.28) {
       gl_Position.z = -gl_Position.w - (mvPosition.z+2.28);
     }
   `)
  s.fragmentShader='varying vec2 canopy;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float exposed=smoothstep(.19,.96,canopy.x);
    float tips=exposed*(.29+.71*canopy.y);
    // Light passes through thinner needles. Only vary the existing
    // colour above the alpha threshold, preserving the distant outline.
    float needles=smoothstep(.52,.89,1.-diffuseColor.a*.6);
    diffuseColor.rgb*=vec3(.91,.932,.95)+exposed*vec3(.19,.142,.083)+tips*vec3(.39,.178,.04);
    diffuseColor.rgb+=vec3(.048,.019,.004)*tips*needles;
  `)
 }
 // Project a softened version of the very same branches onto the ground.
 // Wrapped texture and course frequencies close over the 168 metre join.
 function shade(shader){
  shader.uniforms.needles={value:map}
  shader.fragmentShader='uniform sampler2D needles;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 leafUV=vec2(pathHere.x/7.+.054*pathHere.y, pathHere.y*.146+.021*sin(.523598776*pathHere.x));
   vec2 c=fract(leafUV);
   vec2 row=vec2(.638,.673)+vec2(.339,.308)*c;
   float needleA=textureLod(needles,row,3.05).a;
   float needleB=textureLod(needles,row,4.61).a;
   float boundary=smoothstep(.0,.057,min(min(c.x,1.-c.x),min(c.y,1.-c.y)));
   float branchShadow=(.63*needleA+.37*needleB)*boundary;
   float exposed=1.-smoothstep(.04,.27,1.-cos((pathHere.x-106.)*.03739991));
   exposed=max(exposed,1.-smoothstep(.03,.24,1.-cos(pathHere.x*.03739991)));
   exposed=max(exposed,1.-smoothstep(3.,10.,abs(pathHere.x-51.)));
   outgoingLight*=1.-branchShadow*(1.-.9*exposed)*vec3(.439,.397,.327);
   #include <opaque_fragment>
  `)
 }
 return {fur,wind,hill,shade}
}
