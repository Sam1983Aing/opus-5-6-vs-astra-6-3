// One lap is 168 m along X. Y is height, Z is sideways. The bike stays near the
// origin and everything below is sampled at the bike's "station" along the lap.
// The wheels follow track(). The ground is track() minus gap(), so on the drop
// the rock falls away under the tyres while the bike flies a ballistic arc.
const {sin,cos,PI,atan,atan2,asin,floor,sqrt,max,min,abs}=Math
export const L=168,grade=.335,k=2*PI/L
export const mod=(x,n)=>((x%n)+n)%n
export const smooth=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
export const clamp=(x,a,b)=>min(b,max(a,x))

// The gully: one tight turn around a hollow in the hill, with a big pool standing in it.
// The trail swings uphill, the valley side is the inside of the turn.
export const BEND=39
export const toBend=x=>mod(x-BEND+L/2,L)-L/2
export const line=x=>2.05*sin(3*k*x+.35)+.66*sin(7*k*x-1.05)+.115*sin(13*k*x+2.1)+2.9*Math.exp(-((toBend(x)/5)**2))
// 1 in the bowl of the pool, 0 outside it
export const bowl=x=>{const u=toBend(x);return smooth(-5.3,-3.8,u)*(1-smooth(3.8,5.3,u))}
// How hard the turn is ridden, for the lean, the speed and the camera
export const carve=x=>Math.exp(-((toBend(x)/4.2)**2))
const yaw=x=>(line(x+.24)-line(x-.24))/.48
const turn=x=>yaw(x+.5)-yaw(x-.5)

// The jump. u is metres from the lip. The bike leaves a 21 degree kicker, flies a
// real parabola at 9 m/s and meets the landing where the two slopes agree.
export const LIP=75
const v0=9,g=9.81
const lip=.38,land=-.62,fall=g/(v0*v0)
export const AIR=(lip-land)/fall
export const toLip=x=>{const u=mod(x-LIP+L/2,L)-L/2;return u}
// Slope of the wheel path relative to the mean grade.
function rel(u){
 if(u<-22||u>34)return 0
 const top=lip+grade
 // Drop into a hollow first, then up the kicker. The last metre is straight.
 if(u<0)return -DIP*smooth(-22,-16,u)*(1-smooth(-11,-7,u))+top*smooth(-9.6,-1.1,u)
 if(u<AIR)return top-fall*u
 // Land on a ramp slightly shallower than the arc, so the suspension has work to do.
 const ramp=land+.05+grade
 return ramp*(1-smooth(HOLD,HOLD+6,u))
}
let HOLD=9
const DIP=.25
// Two short benches in the forest where water can stand. Each one gives back the height it takes.
const bell=u=>abs(u)<1?(1+cos(PI*u))/2:0
export const BENCHES=[139,14,102]
const bench=x=>{let s=0;for(const b of BENCHES){const u=mod(x-b+L/2,L)-L/2;s+=.44*(bell(u/3)-.5*bell((u-5)/3)-.5*bell((u+5)/3))}return s}
// Rough ground: rollers, sharp ledges and small chatter. It fades out around the drop.
const step=(a,r)=>atan2(r*sin(a),1-r*cos(a))
function rough(x){
 const a=x*k,u=toLip(x)
 const w=(1-smooth(-13,-8,u)*(1-smooth(AIR+5,AIR+11,u)))*(1-smooth(-7,-5.2,toBend(x))*(1-smooth(5,6.6,toBend(x))))
 const slow=.52*sin(3*a+.6)+.2*cos(8*a+2.2)
 const fine=.062*sin(23*a-.9)-.165*step(9*a+1.3,.8)-.07*step(21*a+.7,.75)+.014*sin(71*a+.5)*cos(27*a)+.004*sin(153*a)
 return slow+fine*w
}
// The floor of the bowl is level and dished, whatever the hill does around it. The height
// it takes is paid back by a steeper run in and a steeper run out.
const slowSlope=x=>{const a=x*k;return .52*3*k*cos(3*a+.6)-.2*8*k*sin(8*a+2.2)}
const dished=u=>-.19*smooth(-3.7,-2.3,u)*(1-smooth(2.3,3.7,u))
const flat=x=>(grade-slowSlope(x))*bowl(x)+(dished(toBend(x)+.02)-dished(toBend(x)-.02))/.04
let owed=0;for(let u=-7;u<7;u+=.01)owed+=flat(BEND+u)*.01
const basin=x=>{const u=toBend(x);return abs(u)>18?0:flat(x)-owed*(.62*bell((u+11)/6)/6+.38*bell((u-9.2)/4.2)/4.2)}
const rate=48,N=L*rate,table=new Float64Array(N+1)
{
 // Close the loop: choose how long the landing ramp runs so the lap comes back level.
 const area=()=>{let s=0;for(let i=-22*rate;i<34*rate;i++)s+=rel((i+.5)/rate)/rate;return s}
 let lo=AIR,hi=27
 for(let i=0;i<40;i++){HOLD=(lo+hi)/2;if(area()>0)lo=HOLD;else hi=HOLD}
 const rest=area()
 let s=0
 const first=(LIP-L/2)
 for(let i=0;i<=N;i++){
  table[i]=s-rest*i/N
  const x=first+(i+.5)/rate
  s+=(rel(x-LIP)+bench(x)+basin(x))/rate
 }
}
function jump(x){
 const t=mod(x-(LIP-L/2),L)*rate,i=min(N-1,floor(t)),f=t-i
 return table[i]+(table[i+1]-table[i])*f
}
export const track=x=>-grade*x+rough(x)+jump(x)
// Standing water. Each pool fills a real hollow of the trail to a level surface.
export const POOLS=[69.3,...BENCHES].map(b=>{
 let x=b,low=1e9,rim=-1e9;for(let u=-3.5;u<=3.5;u+=.02)if(track(b+u)<low&&track(b+u-.3)>track(b+u)&&track(b+u+.3)>track(b+u)){low=track(b+u);x=b+u}
 for(let u=0;u<=3;u+=.02)rim=max(rim,track(x+u))
 // The surface ends where the trail climbs back through it, uphill (from) and downhill (to).
 const level=min(low+.085,low+(rim-low)*.8);let from=0,to=0
 while(from>-3&&track(x+from)<level)from-=.02
 while(to<3&&track(x+to)<level)to+=.02
 return {x,depth:level-low,level:level-low,from,to,left:-1.3,right:1.3,big:0}})
{
 const low=track(BEND),level=.155;let from=0,to=0
 while(from>-5&&track(BEND+from)<low+level)from-=.02
 while(to<5&&track(BEND+to)<low+level)to+=.02
 POOLS.push({x:BEND,depth:level,level,from,to,left:-1.75,right:2.5,big:1})
}
export function poolAt(x){for(const p of POOLS){const u=mod(x-p.x+L/2,L)-L/2;if(abs(u)<(p.big?7:4))return {level:track(x-u)+p.level,u,from:p.from,to:p.to,left:p.left,right:p.right,big:p.big}}return null}
export const puddle=x=>{let s=0;for(const p of POOLS){const u=mod(x-p.x+L/2,L)-L/2;s=max(s,p.big?smooth(p.from-.6,p.from+.2,u)*(1-smooth(p.to-.2,p.to+.6,u)):1-smooth(.7,1.7,abs(u)))}return s}
// How far the rock sits below the tyres.
export function gap(x){
 const u=toLip(x)
 if(u<=.12||u>=AIR+.1)return 0
 return 2.5*(.5*smooth(.12,.5,u)+.5*smooth(.3,3.4,u))*(1-smooth(3.6,AIR+.1,u))
}
// The camera rides a calmer line than the wheels. This is how far that line sits
// above the bike, so a jump lifts the rider in the frame instead of lifting the frame.
const calm=new Float64Array(L*8+1)
for(let i=0;i<=L*8;i++){let s=0,n=0;for(let j=-26;j<=26;j++){const o=j*.3,w=1+cos(j*PI/27);s+=w*(track(i/8+o)+grade*o);n+=w}calm[i]=s/n-track(i/8)}
export const lift=x=>{const u=mod(x,L)*8,i=min(L*8-1,floor(u));return calm[i]+(calm[i+1]-calm[i])*(u-i)}
export const airborne=x=>{const u=toLip(x);return smooth(.2,.6,u)*(1-smooth(AIR-.35,AIR,u))}

// Where the forest closes in (1) and where the ridge opens up (0).
export function wood(x){
 const u=mod(x,L)
 return 1-smooth(20,42,u)*(1-smooth(112,134,u))
}

export function bankAt(x){
 // The big turn is ridden much deeper than the others
 const v=turn(x)*4.45,q=abs(v),knee=.228,cap=.315+.33*carve(x),end=2*cap-knee
 if(q<=knee)return v
 if(q>=end)return Math.sign(v)*cap
 return Math.sign(v)*(cap-(end-q)**2/(2*(end-knee)))
}
export function trailPressure(x){
 const u=.28+3.4*(track(x+.68)+track(x-.68)-2*track(x))+.12*sin(2.5*x)*(1-airborne(x))-.3*airborne(x)
 const h=.058
 if(u<h)return u<=-h?0:(u+h)**2/(4*h)
 return u>1-h?u>=1+h?1:1-(1+h-u)**2/(4*h):u
}
// Chassis pose from two filtered wheel heights. Same solution as Afterlift's trail.js.
export function chassis(x,model,out,y=track(x)){
 const slope=(track(x+.6)-track(x-.6))/1.2,angle=atan(slope),tangent=yaw(x)
 const hit=trailPressure(x),rearHit=trailPressure(x-1.15)
 const compression=(.013+.033*rearHit)*[.9,1,1.065][model]
 const travel=(.019+.067*hit)*[.9,1,1][model],lean=bankAt(x)
 const a=.63*cos(angle)/sqrt(1+tangent*tangent)
 const s=u=>.5*track(u)+.25*(track(u-.14)+track(u+.14))
 const rY=s(x-a),fY=s(x+a),pitch=asin(clamp((fY-rY-.871*travel+compression)/1.26,-.72,.46))
 const h=(rY+fY)*.5-y-.43*travel-.5*compression+.34*(1-cos(lean))-.007
 out.grade=pitch;out.lean=lean;out.hit=hit;out.travel=travel;out.compression=compression
 out.tilt=angle;out.depth=y;out.bank=tangent;out.a=a;out.h=h
 return out
}
export {yaw}
