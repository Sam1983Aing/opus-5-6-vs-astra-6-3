// Cloth data stays on the original cutting pattern. The jet-black liner
// is an opaque mesh. The unused alpha channel of its colour map stores
// absorption, which survives the same filtering as the stitches.
export const dampness={value:0}
const {sin,cos,pow}=Math
export function dampPanel(ctx,kind,side=1){
 let seed=(kind==='back'?1902:kind==='leg'?3219:8907)+side*97
 const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const jersey=kind==='back',leg=kind==='leg',w=jersey?1536:512
 const intensity=jersey?.64:leg?1:.71
 ctx.save()
 ctx.resetTransform()
 if(!jersey){ctx.translate(0,1024);ctx.scale(1,-1)}
 const lane=leg?(side>0?128:384):jersey?768:(side>0?66:446)
 const D=Math.PI*2
 const dash=(x,y,a,b,t)=>{
  ctx.beginPath();ctx.ellipse(x,y,a,b,t,0,D);ctx.fill()
 }
 // Warm heavy particles break into a handful of smaller satellites.
 // Fine mist reaches the shoulders. Larger clods stop below the knee.
 for(let group=0;group<(jersey?129:leg?118:67);group++){
  const x=r()<.37?r()*w:lane+(r()+r()-1)*w*(jersey?.24:.57)
  const y=1024-(jersey?824:leg?903:934)*pow(r(),jersey?1.87:1.38)
  const m=(.93+pow(r(),3.41)*(leg?8.9:jersey?5.1:4.67))*(.69+.38*y/1024)
  const count=3+14*r(),angle=(r()-.57)*1.05-.19*side
  const shade=r()
  for(let j=0;j<count;j++){
   const drift=j?(r()-.61)*125:0,dy=drift*cos(angle),dx=-drift*sin(angle)+(r()-.5)*14
   const R=j?m*(.12+.47*r()):m,px=x+dx,py=y+dy
   const h=R*(1+.99*r())
   ctx.globalAlpha=intensity*(.32+.52*r())
   ctx.fillStyle=shade<.46?'#362217':shade<.81?'#684431':'#93633e'
   dash(px,py,R,h,angle)
   if(m>2.5&&j<2){
    ctx.globalAlpha*=.81
    dash(px+R*.67,py+h*(r()-.5)*1.6,R*.57,h*.72,angle+.31)
    ctx.fillStyle='#140f0a'
    dash(px+R*.2,py+h*.33,R*.72,h*.57,angle+.37)
   }
  }
 }
 ctx.globalCompositeOperation='destination-out'
 // Each mark below reduces alpha but retains the dry fabric colour.
 for(let i=0;i<29;i++){
  const x=(i%3===0?lane:w*r())+w*.18*(r()-.5),y=1034-1016*pow(r(),1.82)
  const size=(18+pow(r(),1.9)*125)*(jersey?1.49:.85)
  const stain=ctx.createRadialGradient(x,y,1,x,y,size)
  stain.addColorStop(0,'#0009');stain.addColorStop(.68,'#0003');stain.addColorStop(1,'#0000')
  ctx.fillStyle=stain;ctx.globalAlpha=.21+.4*r()
  ctx.fillRect(x-size,y-size,2*size,2*size)
 }
 ctx.fillStyle='#000'
 for(let i=0;i<(jersey?706:353);i++){
  const x=r()*w,y=1024-1024*pow(r(),leg?1.7:1.18),radius=(jersey?1.42:1.2)*(.7+2.61*r()**4)
  ctx.globalAlpha=.22+.34*r()
  dash(x,y,radius,radius*(.87+.47*r()),r())
 }
 ctx.restore()
}
export function absorb(material){
 material.onBeforeCompile=s=>{
  s.uniforms.saturationLevel=dampness
  s.fragmentShader='uniform float saturationLevel;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    float damp=(1.-diffuseColor.a)*(.77+.56*saturationLevel);
    diffuseColor.rgb*=vec3(1.)-damp*vec3(.65,.623,.56);
    diffuseColor.a=1.;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor-.095-.74*damp-.032*saturationLevel,.244,.964);`)
 }
 material.customProgramCacheKey=()=> 'cloudbreak-knit-wet'
}

