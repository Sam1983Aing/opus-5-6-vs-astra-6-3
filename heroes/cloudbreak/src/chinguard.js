import * as T from 'three'
const {cos,sin,PI,exp,abs}=Math
const {lerp,smoothstep}=T.MathUtils
// Single shaped lower shell around the cheeks. Y sections are tangential
// at the rear and at the chin. Leave room for the inset lower goggle lip.
export function chin({skin,shell,graphite,rim,dark,rubber,safety,curve}){
 const rows=[
 [-.16,0,-.066,.018],
 [-.153,.058,-.071,.015],
 [-.124,.103,-.086,.011],
 [-.084,.133,-.104,.007],
 [-.03,.142,-.121,.004],
 [.014,.143,-.132,-.004],
 [.056,.132,-.144,-.024],
 [.084,.123,-.149,-.056],
 [.125,.108,-.152,-.065],
 [.162,.088,-.153,-.066],
 [.187,.062,-.156,-.074],
 [.198,.034,-.157,-.071],
 [.201,0,-.157,-.068]]
 function surface(t,u,o,sign){
  const [x,w,low,high]=curve(rows,t)
  const tilt=smoothstep(t,.59,.81),flare=sin(PI*u)
  const dx=cos(t*PI),dz=sin(t*PI)
  const lift=o+.004*flare-.006*(1-u)**3+.002*exp(-((u-.28)**2)/.007)
  return [x-dx*lift-tilt*(.014*(1-u)**2+.008*u**5),lerp(low,high,u),sign*(w+dz*lift)]
 }
 for(const sign of [-1,1]){
  const patch=(m,n,k,left,right,low,high,depth,inset=null)=>{
   const on=(t,u,d)=>surface(lerp(left(u),right(u),t),lerp(low(t),high(t),u),d,sign)
   skin(m,n,k,(t,u)=>on(t,u,depth))
   if(inset!==null)for(let s of [0,1]){
    skin(m,n,2,(t,u)=>on(t,s,lerp(depth,inset,u)))
    skin(m,2,k,(t,u)=>on(s,u,lerp(depth,inset,t)))
   }
  }
  const f=q=>()=>q
  patch(graphite,68,16,f(0),f(1),f(0),f(1),-.002)
  patch(rim,64,5,f(0),f(1),f(-.022),t=>.12+.068*sin(7*t)**2,.0002,-.003)
  patch(rubber,56,6,f(0),f(1),f(-.013),f(.23),-.019,-.022)
  // Liner and turned perimeter. The soft liner joins the face opening.
  skin(rubber,58,6,(t,u)=>surface(t,0,-.002-.018*u,sign))
  skin(rim,58,4,(t,u)=>surface(t,1,-.002-.022*u,sign))
  // Soft cheek pad rolled under the composite shell. Keep the foam
  // anchored inside the lip. A narrow welt catches grazing light.
  const pad=(t,u,lift=0)=>{
   const f=.17+.466*t
   const [x,y,z]=surface(f,0,-.017-.031*u,sign)
   const edge=sin(PI*t)**.72
   return [x+.005*u,y+.006-.017*edge*(.68*sin(PI*u)+.36*u)-lift,z-sign*.016*u]
  }
  skin(rubber,32,8,pad)
  skin(dark,32,2,(t,u)=>pad(t,.39+.094*u,.0012))
  patch(shell,58,8,f(0),u=>.805+.094*(1-u),t=>.222+.033*sin(t*PI*3),t=>.765-.43*exp(-(((t-.66)/.202)**2))+.085*t,.0024,-.002)
  patch(dark,38,7,f(0),u=>.658-.15*u,t=>.085+.025*sin(t*6),t=>.264+.084*sin(t*PI),.004,.001)
  for(let i=0;i<3;i++){
   const a=.039+.082*i
   patch(rim,8,3,u=>a+.01*u,u=>a+.061+.01*u,t=>.368+.021*t,t=>.48+.034*t,.004,.002)
  }
  patch(rim,32,5,u=>.252+.032*u,u=>.674-.174*u,t=>.38+.02*cos(PI*t),t=>.594+.133*sin(PI*t),.0045,.002)
  for(let i=0;i<4;i++){
   const a=.277+.056*i
   patch(graphite,3,6,u=>a+.024*u,u=>a+.036+.024*u,f(.42),f(.664),.0056,.004)
  }
  // Downward-facing intake with individual aluminium baffles.
  patch(rim,26,6,u=>.818-.096*u,f(1),t=>.28+.035*t,t=>.716+.112*t,.005,-.002)
  for(let j=0;j<5;j++){
   const a=.833+.034*j
   const v=.054-.012*j
   patch(graphite,6,6,u=>a-u*v,u=>a+.013-u*v,f(.331),t=>.748+.011*j,.008,.004)
  }
  patch(graphite,28,3,u=>.733+.013*u,f(1),f(.794),f(.946),.003,-.003)
  patch(safety,15,2,u=>.892+.005*u,f(1),f(.184),f(.213),.003,-.002)
 }
}
