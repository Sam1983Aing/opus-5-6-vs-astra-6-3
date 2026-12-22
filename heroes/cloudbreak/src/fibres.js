// Dye variations and dried spray adhere to the same UVs as the panels.
// Low-pass through the existing map mip chain to keep fine marks stable.
function random(seed){
 return ()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
}
const {cos,sin,exp}=Math
export function grain(ctx,w,h,seed,strength){
 const t=ctx.getImageData(0,0,w,h),p=t.data
 if(!p.length)return
 const r=random(seed)
 const rib=new Float32Array(w),bias=new Float32Array(w)
 for(let i=0;i<w;i++){
  rib[i]=1.28*(r()-.5)+.6*sin(2*Math.PI*64*i/w)
  bias[i]=.5*cos(2*Math.PI*24*i/w)+.55*(r()-.5)
 }
 for(let j=0;j<h;j++){
  const weft=(r()-.5)*1.4
  for(let i=0;i<w;i++){
   const k=(i+j*w)*4
   const a=((r()+r()-1)*5.9+rib[i]+bias[(i+j*2)%w]+weft)*strength
   p[k]+=a;p[k+1]+=a*.93;p[k+2]+=a*.84
  }
 }
 ctx.putImageData(t,0,0)
}
export function spray(c,side,arm=false){
 const r=random((arm?608:304)+side)
 c.save();c.resetTransform();c.translate(0,1024);c.scale(1,-1)
 const wing=side>0?103:409
 // Fine contact dust accumulates at the leading shin and cuffs. Protect
 // the knee logo, separate dry mineral dust from darker embedded flecks.
 const roll=c.createLinearGradient(0,500,0,1019)
 roll.addColorStop(0,'#b9926800')
 roll.addColorStop(.54,arm?'#c39f7804':'#b992680a')
 roll.addColorStop(.84,arm?'#c39f7806':'#b9926814')
 roll.addColorStop(1,arm?'#c39f7806':'#b992680f')
 c.fillStyle=roll;c.fillRect(0,500,512,524)
 const clumps=arm?58:226
 for(let i=0;i<clumps;i++){
  const u=r(),rear=u>.65,spread=.24+r()*.91
  const x=rear?512*r():wing+(r()+r()-1)*122
  const y=979-527*r()**(arm?1.6:2.16)
  const size=(.42+2.1*r()**4)*(arm?.62:1)
  const light=r(),shade=light<.14?'#492e1e':light<.49?'#927153':light<.85?'#aa8764':'#d5aa7d'
  const count=2+12*r()**2
  for(let j=0;j<count;j++){
   const dy=j?(r()-.5)*76*spread:0
   const dx=j?(r()-.5)*19+dy*.4*side:0
   const m=size*(j?.18+.68*r():1)
   const a=.11+.42*r()
   c.globalAlpha=a
   c.fillStyle=shade;c.beginPath()
   c.ellipse(x+dx,y+dy,m,m*(1+.51*r()),-.35*side,0,Math.PI*2);c.fill()
  }
 }
 c.restore()
}
