import {eyewear} from './optic'
import {chin} from './chinguard'
import {grain} from './fibres'
import * as T from 'three'

// X follows the trail. All dimensions are in metres. Channels run along the
// moulded crown into a recessed dark liner, clear of the separate goggle band.
export function fitHelmet({p,plate,shell,dark,rubber,patch,mat,mesh,bake,round}){
 const graphite=mat(0x383e43,.33,.32),rim=mat(0x12161a,.38,.14)
 const bolt=mat(0xa9acaf,.25,1),safety=mat(0xf55618,.39,.08)
 const v=(...args)=>new T.Vector3(...args),mix=T.MathUtils.lerp
 // Parametric loft with welded interior normals, separate manufactured edges.
 function skin(m,n,k,at){
  const P=[],I=[],U=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   P.push(...at(i/n,j/k));U.push(i/n,j/k)
   if(i&&j){const a=j*(n+1)+i; I.push(a-1,a,a-n-2,a,a-n-1,a-n-2)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2))
  g.setIndex(I);g.computeVertexNormals();mesh(p,g,m)
 }
 // Fair the sections through each control station.
 function curve(rows,t){
  const x=Math.max(0,Math.min(.999999,t))*(rows.length-1),i=Math.floor(x),a=x-i
  return rows[i].map((b,j)=>{
   const A=rows[Math.max(i-1,0)][j],C=rows[i+1][j],D=rows[Math.min(i+2,rows.length-1)][j]
   return b+.5*a*(C-A+a*(2*A-5*b+4*C-D+a*(3*b-A-3*C+D)))
  })
 }
 function profile(points,d,z,m,r=.0012){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  const g=new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:r>0,bevelSegments:3,bevelSize:r,bevelThickness:r,steps:1})
  mesh(p,g,m,0,0,z-d/2)
 }
 const rows=[[-.178,.022,.014,.036],[-.17,.065,.006,.072],[-.139,.111,-.002,.111],[-.083,.141,-.002,.134],[-.028,.151,.001,.142],[.041,.14,.009,.137],[.096,.115,.021,.116],[.136,.076,.036,.082],[.151,.05,.04,.024]]
 function cap(t,u,s,layer=0){
  const [x,h,y,w]=curve(rows,t),a=1.54*u
  return [x,(h-y+layer)*Math.cos(a)**.82+y,s*(w+layer)*Math.sin(a)**.85]
 }
 // Curved shell patches with a turned-under rim and a narrow bevel highlight.
 function panel(m,s,left,right,low,high,relief=.006){
  const point=(t,u,H)=>cap(mix(left(u),right(u),t),mix(low(t),high(t),u),s,H)
  const N=36,K=11
  skin(m,N,K,(t,u)=>point(t,u,relief))
  for(let side of [0,1]){
   skin(m,N,3,(t,u)=>point(t,side+(side?-1:1)*u*u*.018,relief*u))
   skin(m,3,K,(t,u)=>point(side+(side?-1:1)*t*t*.006,u,relief*t))
  }
 }
 round(p,dark,-.007,-.039,0,.127,.117,.11)
 for(const s of [-1,1]){
  skin(rim,36,16,(t,u)=>cap(t,u,s,-.001))
  panel(shell,s,u=>.01+.06*u,u=>.99-.08*u,t=>0,t=>.19+.039*Math.cos(7*t))
  panel(shell,s,u=>.074-.043*u,u=>.923-.018*u,t=>.20+.039*Math.cos(7*t)+.077*Math.sin(Math.PI*t),t=>.468+.052*Math.sin(t*5.6),.004)
  panel(shell,s,u=>.018+.036*u,u=>.93-.12*u,t=>.479+.052*Math.sin(t*5.6)+.127*Math.sin(Math.PI*t)**2,t=>.81-.082*Math.cos(t*6.2),.004)
  panel(graphite,s,u=>.046+.054*u,u=>.81+.08*u,t=>.812-.078*Math.cos(6.2*t),t=>1,.004)
  panel(safety,s,u=>.07,u=>.36-u*.06,t=>.637+.03*t,t=>.68+.022*t,.006)
 }
 // Bridge the brow under the peak. A recessed gasket wraps the
 // full crown so the mountain plate cannot leak through from behind.
 skin(rim,56,9,(t,u)=>{
  const a=2.06*(t-.5),x=Math.cos(a)
  return [.018+(.155-.041*u*u)*x,.007+.069*u-.014*a*a,.143*Math.sin(a)*(1-.097*u)]
 })
 skin(graphite,52,4,(t,u)=>{
  const a=(t-.5)*2.01,q=Math.cos(a)
  return [.02+(.152+.002*u)*q,.018+.009*u-.007*a*a,.143*Math.sin(a)]
 })
 chin({shell,graphite,rim,dark,rubber,safety,skin,curve})
 eyewear({shell,graphite,rim,dark,rubber,safety,skin,mesh,p,bolt,plate})
 // Genuine curved band. Lettering follows the circumference of the helmet.
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#16191b';ctx.fillRect(0,0,1024,96)
 ctx.textAlign='center';ctx.font='900 56px Archivo, sans-serif';ctx.fillStyle='#f8efe1'
 ctx.fillText('CLOUDBREAK',512,68)
 for(const x of [86,865])for(let j=0;j<3;j++){
  ctx.save();ctx.translate(x+j*23,19);ctx.transform(1,0,-.34,1,0,0);ctx.fillStyle=j===2?'#f56020':'#f1e6d3';ctx.fillRect(0,0,13,58);ctx.restore()
 }
 for(let i=0;i<1024;i+=4){ctx.fillStyle='#ede5ce20';ctx.fillRect(i,0,1,96)}
 for(let i=0;i<1024;i+=8){ctx.fillStyle='#cac1b373';ctx.fillRect(i,6,5,1.5);ctx.fillRect(i,89,5,1.5)}
 grain(ctx,1024,96,840,.71)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const band=mat(0xffffff,.86);band.map=map
 skin(band,72,3,(t,u)=>{
  const a=(t-.5)*3.93
  return [-.013-.167*Math.cos(a),-.043+u*.041+.016*Math.cos(a),.154*Math.sin(a)]
 })
 for(let s of [-1,1]){
  // Moulded visor bridge and a countersunk pivot.
  profile([[-.019,.048],[.066,.071],[.144,.068],[.095,.031],[.011,.02]],.009,s*.132,rim,.0022)
  profile([[-.014,.045],[.059,.063],[.148,.069],[.126,.057],[.01,.026]],.006,s*.139,shell)
  for(const [R,Z,M] of [[.016,.143,graphite],[.012,.145,bolt],[.006,.147,rim]])mesh(p,new T.CylinderGeometry(R,R,.003,18).rotateX(Math.PI/2),M,.015,.042,Z*s)
  // Swept peak with a crisp underside, a cut tip and narrow slots.
  for(let j=0;j<2;j++){
   const visor=(t,u,delta)=>{
    const a=j?.51+.49*u:.482*u
    return [.068+.177*t-.033*t*a*a,.067+.045*t-.023*t*t-.022*a*a+delta,s*a*(.142-.01*t-.029*t**5)]
   }
   skin(rim,15,5,(t,u)=>visor(t,u,-.011))
   skin(shell,15,5,(t,u)=>visor(t,u,0))
   for(let side of [0,1])skin(graphite,15,2,(t,u)=>visor(t,side,-.011*u))
   skin(shell,2,5,(t,u)=>visor(1,u,-.011*t))
  }
 }
 bake(p)
}
