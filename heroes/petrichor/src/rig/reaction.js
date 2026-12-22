import {velocity} from './pace'
import {bankAt as steer,track} from './trail'
// Secondary movement follows the actual height field. A warm lap puts every
// damper at its periodic solution before sampling. Seeking and pausing are
// identical to playing a lap at low or high display refresh rates.
const n=168*24,step=168/n,nc=22
const table=new Float32Array(n*nc)
const {sin,cos,atan,PI,min,max}=Math
const clamp=(x,a,b)=>min(b,max(x,a))
const k=2*PI/168
function spring(hz,damping){
 let value=0,v=0
 const omega=2*PI*hz,K=omega*omega,D=2*damping*omega
 return (input,dt)=>{
  v=(v+dt*K*(input-value))/(1+dt*D+dt*dt*K)
  return value+=dt*v
 }
}
const pelvis=spring(2.15,.77),chest=spring(1.65,.86),pack=spring(4.05,.54)
const low=spring(3.55,.56),high=spring(2.5,.56),anticipate=spring(1.85,.78)
const hinge=spring(2.81,.71),bend=spring(1.47,.88),look=spring(1.72,.81)
const tug=spring(4.6,.56),returning=spring(3.86,.61),buckle=spring(3.65,.66)
const bank=spring(2.18,.84),rise=spring(1.16,.72),flap=spring(2.79,.61)
// Compare a wheelbase of ground with the shape across a body length.
// Rise into a ledge, fold over its crown and let the legs follow the dip.
// The outer leg loads through the turn and the heel settles a beat later.
const contour=spring(2.28,.78),pelvicLag=spring(1.61,.76)
const stepDown=spring(1.28,.84),heel=spring(2.64,.82)
// The back tyre reaches the same ledge later. Let the loaded hip
// absorb it, the foot settle, then the pelvis extend on the exit.
const trailing=spring(2.36,.79),recover=spring(1.39,.87),inside=spring(1.55,.85)
const force=x=>clamp(3.4*(track(x+.68)+track(x-.68)-2*track(x))+.11*sin(67*k*x),-.28,.72)
const pitch=(x,w=.605)=>atan((track(x+w)-track(x-w))/(2*w))
for(let j=-n;j<n;j++){
 const d=(j+n)%n*step,speed=velocity(d),dt=step/speed
 const front=force(d),rear=force(d-1.15)
 const p=.45*front+.55*rear
 const f=pelvis(p,dt),b=chest(.76*front+.24*rear,dt)
 const hip=pack(f+.09*rear,dt),curve=anticipate(steer(d+1.74),dt)
 const a=low(p-f+.055*sin(59*k*d),dt),c=high(a,dt)
 // Hands and elbows encounter the drop first. The eyes have already
 // acquired the exit. Keep a separate slower anticipation for the pelvis.
 const elbow=hinge(front+.15*force(d+.38),dt)
 const drop=bend(max(-.27,-pitch(d+2,1.18)-.315)+.12*force(d+1.27),dt)
 const sight=look(steer(d+2.65),dt)
 const load=bank(steer(d+.69),dt)
 const ground=pitch(d+.78,1.05)
 const longer=rise(ground,dt)
 const lift=tug(front-elbow+.025*sin(100*k*d),dt)
 const fall=returning(lift+.26*(rear-f),dt)
 const sway=buckle(load-curve+.23*(hip-f),dt)
 const air=flap(.054*sin(40*k*d+.53*sin(7*k*d))+.024*cos(66*k*d)+.17*(front-p),dt)
 const top=d+.54
 const crown=track(top)-.5*(track(top-1.42)+track(top+1.42))
 const brace=contour(Math.tanh(11.3*crown+1.4*rear+.83*front),dt)
 const soften=pelvicLag(brace,dt)
 const pressure=stepDown(Math.tanh(4.45*steer(d+1.47)+.75*brace+1.9*(ground+.33)),dt)
 const ankle=heel(.58*brace+.42*pressure,dt)
 const strike=trailing(Math.tanh(2.12*rear-.79*front+.55*brace),dt)
 const release=recover(strike,dt)
 const open=inside(Math.tanh(4.7*steer(d+1.035)+.38*(strike-release)),dt)
 if(j>=0){
  const alt=(track(d-1.09)+track(d+1.09))*.5-track(d)
  table.set([f,b,hip-f,curve,a,c,elbow,drop,sight,load,longer,lift,fall,sway,air+clamp(alt,-.08,.08)*.24,brace,soften,pressure,ankle,strike,release,open],j*nc)
 }
}
export function response(d,state){
 const t=(d/step%n+n)%n,i=Math.floor(t),a=nc*i,b=(a+nc)%table.length
 // Interpolate between physical time samples without velocity steps.
 const a0=(a+table.length-nc)%table.length,b1=(b+nc)%table.length,u=t-i
 for(let k=0;k<nc;k++){
  const v=table[a+k],w=table[b+k],m=.5*(w-table[a0+k]),l=.5*(table[b1+k]-v)
  state[k]=v+(w-v)*u*u*(3-2*u)+u*(1-u)*((1-u)*m-u*l)
 }
}
