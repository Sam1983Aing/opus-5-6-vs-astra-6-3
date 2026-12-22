import * as T from 'three'

// One continuous 168 m strip of soil, folded into four 42 m rows.
// Duplicate contacts across a 64 texel gutter on each end of a row.
// Small stones are too numerous for separate shadow meshes. Keeping
// their shade on the soil also prevents floating dark patches on ledges.
export function stoneBed(){
 const W=2048,H=256,fx=1920/42,fy=H/6
 const data=new Uint8Array(W*H*4)
 const map=new T.DataTexture(data,W,H*4,T.RedFormat)
 map.generateMipmaps=true
 map.minFilter=T.LinearMipMapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 function mark(x,d,rx,rz,strength){
  const page=Math.floor(x/42)
  const local=x-page*42
  const s=d*fy+H*.5
  const wide=rx*fx,deep=rz*fy
  const minY=Math.max(0,Math.floor(s-deep)),maxY=Math.min(H,Math.ceil(s+deep))
  const start=local<64/fx+rx?-1:0,stop=local>42-64/fx-rx?1:0
  for(let n=start;n<=stop;n++){
   const u=(local-42*n)*fx+64,offset=((page+n+4)%4)*H*W
   const minX=Math.max(0,Math.floor(u-wide)),maxX=Math.min(W,Math.ceil(u+wide))
   for(let j=minY;j<maxY;j++){
    const z=(j+.5-s)/deep
    for(let i=minX;i<maxX;i++){
     const a=(i+.5-u)/wide,w=1-a*a-z*z
     if(w<=0)continue
     const k=offset+j*W+i
     data[k]=Math.max(data[k],Math.round(strength*w*w))
    }
   }
  }
 }
 function stone(x,d,r){
  if(r<.016||r>.15)return
  const f=Math.min(1,r*25)
  mark(x,d+r*.16,.017+r*1.91,.018+r*1.72,139*f)
  mark(x-r*.07,d+r*.77,.011+r*1.42,.014+r*1.81,111*f)
 }
 function shade(shader){
  shader.uniforms.bedContact={value:map}
  shader.fragmentShader='uniform sampler2D bedContact;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 baseUv=pathHere*vec2(1920./(2048.*42.),1./24.);
   float page=floor(pathHere.x/42.);
   vec2 at=baseUv+vec2((64.-1920.*page)/2048.,.25*page+.125);
   // Use the unfolded gradients even where neighbouring pixels land on
   // different rows. The two sides then select the same texture mip.
   float shade=textureGrad(bedContact,at,dFdx(baseUv),dFdy(baseUv)).r;
   shade*=1.-smoothstep(2.39,2.84,abs(pathHere.y));
   outgoingLight*=1.-shade*vec3(1.,.94,.87);
   #include <opaque_fragment>
  `)
 }
 return {stone,shade,map}
}
