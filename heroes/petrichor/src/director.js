// One take, two laps, no cuts. Every camera value is a smooth function of the
// station, so the move is the same on any frame rate and the forest can be
// planted around it. az 0 is straight behind the bike, -90 is the uphill side
// looking out over the valley, 180 is in front looking back.
import {L,line,mod,smooth,toBend} from './path.js'
import {height} from './world/ground.js'
const {sin,cos,atan,PI,floor,max}=Math,D=PI/180
export const SPAN=2*L
//      u   az   el   dist fov  aim
const keys=[
 [  0, -20,  12, 3.7,  50, .92],
 [ 18, -30,   7, 3.3,  52, .90],
 [ 34, -40,   7, 3.3,  53, .90],
 [ 41, -50,   5, 3.3,  52, .88],
 [ 56, -74,  10, 4.0,  46, .95],
 [ 68, -94,   4, 4.9,  45,1.00],
 [ 80,-101,  -3, 5.7,  45,1.02],
 [ 92, -86,   8, 4.3,  46, .95],
 [106, -46,  20, 4.6,  48, .90],
 [126, -12,  15, 3.7,  52, .92],
 [148,  22,   7, 3.2,  54, .90],
 [168,  48,   7, 3.4,  50, .92],
 [188,  92,   8, 4.2,  46, .94],
 [208, 137,   4, 4.3,  46, .96],
 [222, 161,  -2, 4.5,  46, .98],
 [235, 164,  -7, 5.0,  46,1.00],
 [247, 167, -20, 5.7,  47,1.02],
 [256, 171,  -7, 5.4,  46,1.02],
 [265, 200,   0, 4.5,  46, .96],
 [282, 252,  10, 4.0,  46, .94],
 [302, 296,  15, 4.0,  48, .92],
 [320, 326,  10, 3.6,  52, .92]]
const n=keys.length
function key(i){const q=floor(i/n),k=keys[mod(i,n)];return [k[0]+q*SPAN,k[1]+q*360,k[2],k[3],k[4],k[5]]}
export function shot(s){
 const u=mod(s,SPAN);let i=0
 while(i<n-1&&keys[i+1][0]<=u)i++
 const a=key(i-1),b=key(i),c=key(i+1),d=key(i+2),h=c[0]-b[0],t=(u-b[0])/h,out=[]
 for(let j=1;j<6;j++){
  const m0=(c[j]-a[j])/(c[0]-a[0])*h,m1=(d[j]-b[j])/(d[0]-b[0])*h
  out.push((2*t*t*t-3*t*t+1)*b[j]+(t*t*t-2*t*t+t)*m0+(3*t*t-2*t*t*t)*c[j]+(t*t*t-t*t)*m1)
 }
 // A hand-held breath, held while the rainbow is up
 const w=(sin(u*2*PI/SPAN*31)*.6+sin(u*2*PI/SPAN*47+1)*.4)*(1-.92*lock(s))
 return {az:(out[0]+w*.7)*D,el:(out[1]+w*.35)*D,dist:out[2],fov:out[3],aim:out[4]}
}
// While the rainbow is in view the camera keeps its compass direction and stops
// following the bends. Anything in the sky then stays where it is behind the rider.
export const lock=s=>{const u=mod(s,SPAN);return smooth(206,221,u)*(1-smooth(252,267,u))}
// In the big turn the camera stands its ground and lets the rider swing past it.
export const steady=s=>{const u=toBend(s);return .62*smooth(-9,-3,u)*(1-smooth(4,12,u))}
export const heading=s=>atan((line(s+2.2)-line(s-2.2))/4.4)
// Camera position in trail space: x ahead of the bike, z sideways, y above the wheel line.
export function eye(s,c,out={}){
 const a=heading(s)*.8*(1-lock(s))*(1-steady(s))+c.az
 out.x=-cos(a)*cos(c.el)*c.dist
 out.z=-sin(a)*cos(c.el)*c.dist
 out.y=c.aim+sin(c.el)*c.dist
 return out
}
export function floorAt(s,x,z,trackY){return height(s+x,line(s)+z-line(s+x))-trackY}
