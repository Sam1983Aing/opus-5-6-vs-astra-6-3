// The mountainside. height(x,d) is the single source of truth: the mesh, every
// rock, fern, tree, water drop and the camera's floor all sample it.
import * as T from 'three'
import {L,k,grade,line,track,gap,wood,smooth,mod,clamp,toLip,AIR,poolAt,bowl} from '../path.js'
const {floor,abs,min,max,exp,sin,cos}=Math
export function random(seed){let z=seed|0;return()=>{z=Math.imul(z,1664525)+1013904223|0;let t=Math.imul(z^z>>>15,1|z);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
// Value noise that repeats every lap in x
function hash(i,j,s){let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
export function noise(x,z,cells,s=0){
 const f=cells/L,u=x*f,v=z*f,i=floor(u),j=floor(v);let a=u-i,b=v-j
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 const i0=mod(i,cells),i1=(i0+1)%cells
 const p=hash(i0,j,s),q=hash(i1,j,s),r=hash(i0,j+1,s),t=hash(i1,j+1,s)
 return p+(q-p)*a+(r-p)*b+(p-q-r+t)*a*b-.5
}
const turn=x=>(line(x+.74)-line(x+.26)-line(x-.26)+line(x-.74))/.48
export function row(x){
 const a=x*k
 return {x,z:line(x),wheel:track(x),gap:gap(x),mean:-grade*x+.52*sin(3*a+.6)+.2*cos(8*a+2.2),bank:-.98*turn(x)*(1-.8*bowl(x)),bowl:bowl(x),wood:wood(x),u:toLip(x),pool:poolAt(x)}
}
// Water stands level, so inside a pool the surface is the water and not the rock under it.
// A low bank of rock on both sides holds it in, and falls away again past the end.
const water=(R,d)=>R.pool&&d>R.pool.left&&d<R.pool.right&&R.pool.u>R.pool.from&&R.pool.u<R.pool.to?R.pool.level:-1e9
const banked=(R,d)=>{
 let y=rock(R,d);const p=R.pool;if(!p)return y
 // Measured as if every pool were 1.3 m to each side
 // The shoreline wanders in and out, and a thin lip of silt closes the two ends where the trail comes up through the water.
 const a=(d<0?abs(d)+1.3+p.left:d+1.3-p.right)+(p.big?.22:.40)*(noise(R.x,R.z+d,130,11)+.5)+.10*noise(R.x,R.z+d,420,12)
 const out=max(p.u-p.to,p.from-p.u)
 if(a<1.5&&out>-.9&&out<.6)y=max(y,p.level+.012+.075*noise(R.x,R.z+d,210,13)-.55*max(0,out)-.11*max(0,-out)-.10*(1-smooth(.10,.42,abs(d)))*(1-smooth(0,.1,out))-4*max(0,a-1.12))
 // A small puddle is round, not a slot across the trail: silt fills the corners
 if(!p.big&&out<.12&&a<1.25){const m=(p.from+p.to)/2,k=((p.u-m)/(p.to-m))**2*.85+(d/1.12)**2*.9+.55*noise(R.x,R.z+d,170,17)+.12*noise(R.x,R.z+d,520,19);y=max(y,p.level+.030-.075*(1-smooth(.62,1.12,k))-.12*(1-smooth(.08,.30,abs(d)))-3*max(0,a-1.05))}
 if(a<.85)return y
 const past=max(0,p.u-p.to)+max(0,p.from-p.u),edge=p.level+.05-.32*max(0,a-1.25)**2-.5*past*past-.45*(1-smooth(.85,1.16,a))+.04*noise(R.x,R.z+d,420,6)
 return max(y,edge)}
export const surface=(R,d)=>max(banked(R,d),water(R,d))
export const flooded=(x,d)=>{const R=row(x);return water(R,d)>banked(R,d)-.004}
// Where nothing may grow: in the big pool and on its shore
export const drowned=(x,d)=>{const p=poolAt(x);return !!p?.big&&p.u>p.from-.35&&p.u<p.to+.35&&d>p.left-.25&&d<p.right+.10}
export function rock(R,d){
 const {x,z,wood:w}=R,u=abs(d),Z=z+d
 // Ledges and rollers belong to the trail. The hill beside it is calmer.
 const cut=R.gap*(1-smooth(2.2,5.5,u))
 let y=R.wheel-cut
 y+=(R.mean-R.wheel)*smooth(1.6,8.5,u)
 if(d>0){const r=max(0,d-1.25),s=.13+.33*w;y+=s*28*(1-exp(-r/28))+.12*w*max(0,r-14)}
 else{const l=max(0,-d-1.45),s=.66-.3*w;y-=s*l*smooth(-2,5,l)+.006*(1-w)*l*l}
 y+=d*R.bank*min(1,2/max(u,.1))
 const dish=smooth(.28,.95,u)
 y+=.075*dish-.03
 // The gully holds a wide level floor, and the outside of the turn is built up into a berm
 if(R.bowl>0){const hold=R.bowl*(1-smooth(d<0?1.5:2.1,d<0?2.2:3.2,u));y+=(R.wheel-.03+.05*smooth(.3,1.4,u)-y)*hold;y+=.34*R.bowl*smooth(2.3,3.1,d)*(1-smooth(4.2,7,d))}
 const far=smooth(.5,3.4,u)
 y+=far*(.62*noise(x,Z,34,1)+.3*noise(x,Z,81,2))+smooth(3,14,u)*(3.1*noise(x,Z,12,3)+1.2*noise(x,Z,21,8))
 y+=(.018+.10*dish)*noise(x,Z,280,4)+(.006+.045*dish)*noise(x,Z,640,5)
 return y
}
export const height=(x,d)=>surface(row(x),d)

const block=12,rows=150
export const BLOCK=block,BLOCKS=L/block
const side=[0,.055,.11,.17,.23,.29,.35,.42,.49,.56,.64,.72,.8,.89,.98,1.08,1.19,1.31,1.44,1.58,1.74,1.92,2.12,2.35,2.62,2.94,3.3,3.72,4.2,4.8,5.5,6.3,7.3,8.5,10,11.8,14,16.5,19.5,23,27,32,38,45,54,66,82]
export const offsets=side.slice(1).reverse().map(x=>-x).concat(side)
export function groundBlock(i){
 const n=offsets.length,X0=i*block,H=[]
 const at=[];for(let r=-1;r<=rows+1;r++)at.push(row(X0+block*r/rows))
 for(const R of at)H.push(offsets.map(d=>surface(R,d)))
 const pos=new Float32Array((rows+1)*n*3),nor=new Float32Array(pos.length),path=new Float32Array((rows+1)*n*4)
 const v=new T.Vector3(),dx=block/rows
 for(let r=0;r<=rows;r++){
  const R=at[r+1],zx=(at[r+2].z-at[r].z)/(2*dx)
  for(let j=0;j<n;j++){
   const q=r*n+j,d=offsets[j],y=H[r+1][j]
   const a=max(0,j-1),b=min(n-1,j+1)
   const gz=(H[r+1][b]-H[r+1][a])/(offsets[b]-offsets[a])
   const gx=(H[r+2][j]-H[r][j])/(2*dx)-zx*gz
   v.set(-gx,1,-gz).normalize()
   pos.set([R.x,y,R.z+d],q*3);nor.set([v.x,v.y,v.z],q*3)
   // Water collects on the shelf before the drop and in the pocket after the landing.
   const over=R.pool?banked(R,d)-(R.pool.u>R.pool.from-.25&&R.pool.u<R.pool.to+.25?R.pool.level:-1e9):9,wet=water(R,d)>-1e8&&over<=0?2+R.pool.big:R.pool?max(0,.95*(1-over/(R.pool.big?.075:.034)))*(1-smooth(0,.22,max(R.pool.u-R.pool.to,R.pool.from-R.pool.u)+.10*noise(R.x,R.z+d,330,23))):0
   path.set([d,R.wood,wet,smooth(.15,.45,R.u)*(1-smooth(AIR-1,AIR,R.u))],q*4)
  }
 }
 const near=[],far=[]
 for(let r=0;r<rows;r++)for(let j=0;j<n-1;j++){const q=r*n+j;near.push(q,q+1,q+n,q+n,q+1,q+n+1)}
 for(let r=0;r<rows;r+=5)for(let j=0;j<n-1;j+=2){const q=r*n+j,s=q+5*n
  // The two end rows keep every point, or sky shows through where a simple block meets a detailed one
  if(r===0)far.push(q,q+1,s,q+1,q+2,s+2,q+1,s+2,s);else if(r===rows-5)far.push(q,s+1,s,q,q+2,s+1,q+2,s+2,s+1);else far.push(q,q+2,s,s,q+2,s+2)}
 const make=index=>{const g=new T.BufferGeometry();g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('path',C);g.setIndex(index);g.computeBoundingSphere();return g}
 const P=new T.BufferAttribute(pos,3),N=new T.BufferAttribute(nor,3),C=new T.BufferAttribute(path,4)
 return [make(near),make(far)]
}
