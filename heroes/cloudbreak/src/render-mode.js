import * as T from 'three'
// Some WebGL 2 devices can sample half-float textures, yet do not expose
// half-float colour attachments. The standard 8-bit framebuffer is still
// available for the lens, water and live image on those devices.
export function renderMode(gpu){
 const gl=gpu.getContext()
 const hdr=gpu.extensions.has('EXT_color_buffer_float')||gpu.extensions.has('EXT_color_buffer_half_float')
 const available=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
 return {hdr,type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:available?.some(n=>n>=2)?2:0}
}

// Fallback only. Approximate the same rectangles reflected in metal.
// Pack their softened images into the Three.js CubeUV roughness levels.
// Its six directions share the two rows of each level and a texel border.
export function smallStudio(env){
 const size=64,w=336,h=size*4,pixels=new Uint16Array(w*h*4)
 const panels=env.children.map(o=>{
  o.updateMatrix()
  const e=o.matrix.elements,p=o.geometry.parameters,r=o.position.length()
  return {normal:o.position.clone().normalize(),across:new T.Vector3().fromArray(e),up:new T.Vector3().fromArray(e,4),
   width:p.width/(2*r),height:p.height/(2*r),color:o.material.color}
 })
 const dir=new T.Vector3(),rgb=new T.Color(),smooth=T.MathUtils.smoothstep,half=T.DataUtils.toHalfFloat
 for(let mip=6;mip>=-2;mip--){
  const n=2**Math.max(4,mip),spread=[1.5,.91,.56,.36,.218,.119,.063,.039,.024][mip+2]
  for(let face=0;face<6;face++){
   const ox=(face%3)*n+Math.max(0,4-mip)*48,oy=4*(size-n)+(face>2?n:0)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=2*(i-.5)/(n-2)-1,v=2*(j-.5)/(n-2)-1
    switch(face){
     case 0:dir.set(1,v,u);break
     case 1:dir.set(-u,1,-v);break
     case 2:dir.set(-u,v,1);break
     case 3:dir.set(-1,v,-u);break
     case 4:dir.set(-u,-1,v);break
     case 5:dir.set(u,v,-1)
    }
    dir.normalize()
    rgb.copy(env.background)
    for(const panel of panels){
     const d=dir.dot(panel.normal)
     if(d<=0)continue
     const x=Math.abs(dir.dot(panel.across))/d,y=Math.abs(dir.dot(panel.up))/d
     const a=1-smooth(x,panel.width-spread,panel.width+spread)
     const b=1-smooth(y,panel.height-spread,panel.height+spread)
     const bleed=1/(1+spread*spread/(panel.width*panel.height))
     rgb.lerp(panel.color,a*b*bleed)
    }
    const k=4*(ox+i+w*(oy+j))
    pixels[k]=half(rgb.r);pixels[k+1]=half(rgb.g);pixels[k+2]=half(rgb.b);pixels[k+3]=0x3c00
   }
  }
 }
 const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.CubeUVReflectionMapping
 map.colorSpace=T.LinearSRGBColorSpace
 map.minFilter=map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}
