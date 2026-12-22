import * as T from 'three'
import {solve} from './kinematics.js'
import {loop,line,track,height,air} from './trail'
const {PI,sin,cos,atan,atan2,max,min,abs}=Math
const tau=PI*2,mix=T.MathUtils.lerp,clamp=T.MathUtils.clamp
import {inspection} from './inspection.js'
export {stops} from './inspection.js'
// Station, bearing from the back wheel, elevation, span at target, target height, roll.
const shots=[
 [0,1.07,.19,2.50,.79,.047],[7.5,1.24,.18,2.61,.80,.038],
 [16,.62,.436,2.77,.835,-.012],[22,.15,.566,2.79,.84,-.038],
 [27,.375,.518,2.76,.82,-.061],[34,1.32,.347,2.77,.787,.013],
 [40,2.15,.175,2.83,.78,.051],[45.4,3.106,.052,2.965,.75,.024],
 [48.7,3.683,.092,2.74,.74,.038],[51.8,4.035,.147,2.6,.754,.054],
 [54,4.171,.186,2.56,.72,.077],[59,4.32,.227,2.75,.774,.023],
 [65,4.183,.161,2.61,.787,-.06],[74,3.207,.071,2.856,.765,-.092],
 [80,3.16,.03,2.77,.725,-.037],[86,3.575,.094,2.75,.735,.013],
 [93,4.066,.16,2.83,.77,.028],[100,4.319,.17,2.92,.82,-.038],
 [106,4.83,.155,3.32,.83,-.033],[114,5.217,.137,2.86,.804,-.018],
 [129,5.84,.47,2.71,.82,.012],[139,6.25,.62,2.74,.85,.029],
 [153,6.83,.26,2.44,.74,.071],[161,7.15,.18,2.35,.75,.065]
]
export function shot(x){
 const u=loop(x),l=shots.length
 let j=0;while(j+1<l&&shots[j+1][0]<=u)j++
 const get=i=>{const c=Math.floor(i/l),s=shots[i-c*l];return [s[0]+c*168,s[1]+c*tau,...s.slice(2)]}
 const a=get(j-1),b=get(j),c=get(j+1),d=get(j+2)
 const span=c[0]-b[0],q=(u-b[0])/span
 const pose=b.map((B,i)=>mix(B,c[i],q*q*(3-2*q))+q*(1-q)*span*((1-q)*(c[i]-a[i])/(c[0]-a[0])-q*(d[i]-B)/(d[0]-b[0])))
 pose[1]+=Math.floor(x/168)*tau
 return pose
}
export function director(cam,bike,human){
 const focus=new T.Vector3(),goal=focus.clone(),view=inspection()
 let still=0,az=0,el=0,rad=1,azGoal=0,elGoal=0
 let held=false,release=1,delay=1,fromAz=0,fromEl=0,fromRad=1,fromStill=0
 // Position the frozen subject from its projection. A lens looking back
 // up the slope otherwise cuts through the closer tire in a front view.
 const mark=new T.Vector3(),inverse=new T.Quaternion(),rear={}
 function bounds(m,fov,a){
  const k=.5/Math.tan(fov*PI/360)
  inverse.copy(cam.quaternion).invert()
  let left=10,right=-10,top=10,bottom=-10
  function include(x,y,z,r){
   mark.set(x,y,z).applyQuaternion(bike.quaternion).add(bike.position).sub(cam.position).applyQuaternion(inverse)
   const s=k/max(.15,-mark.z)
   left=min(left,(mark.x-r)*s/a);right=max(right,(mark.x+r)*s/a)
   top=min(top,(-mark.y-r)*s);bottom=max(bottom,(-mark.y+r)*s)
  }
  solve(m.compression,rear)
  for(let j=0;j<20;j++){
   const u=PI*j*.1
   include(rear.ax+.345*sin(u),rear.ay+.345*cos(u),0,.022)
   include(.63-.491*m.travel+.36*sin(u),.377+.871*m.travel+.36*cos(u),0,.025)
  }
  const head=human.head.position,hip=human.hips
  include(head.x+.03,head.y+.014,head.z,.184)
  include(hip.x-.024,hip.y+.014,hip.z,.168)
  include(.383,1.01,.433,.106);include(.383,1.01,-.433,.106)
  return {x:(left+right)*.5,y:(top+bottom)*.5}
 }
 // A free orbit around an off-centre part can land inside the far
 // wheel. Put the eye beyond the farthest support plane of the whole
 // bike in the direction of view. Keep the normal horizontal when
 // looking up so an extra lift over the ground is always safe.
 function clearance(pivot,angle,pitch,distance){
  const up=max(0,pitch),horizontal=cos(up)
  mark.set(-cos(angle)*horizontal,sin(up),sin(angle)*horizontal)
  mark.applyQuaternion(inverse.copy(bike.quaternion).invert())
  const nx=mark.x,ny=mark.y,nz=mark.z
  const axial=abs(nz),radial=Math.hypot(nx,ny)
  let far=distance
  const cosine=pitch<0?cos(pitch):1
  const test=(x,y,r,w)=>{
   const projection=(x-pivot.x)*nx+(y-pivot.y)*ny-pivot.z*nz
   const delta=(projection+radial*r+axial*w+.109)/cosine-far
   far+=.5*(delta+Math.sqrt(delta*delta+.0016))
  }
  test(.611,.413,.429,.072);test(-.624,.381,.397,.072)
  test(.364,1.015,.128,.432);test(-.34,.89,.19,.085)
  test(-.19,.354,.227,.204);test(.039,.639,.302,.101)
  return far
 }
 const wrap=a=>atan2(sin(a),cos(a))
 return {
  drag(dx,dy){azGoal+=dx;elGoal=clamp(elGoal+dy,-.42,.88)},
  zoom(scale){rad=clamp(rad*scale,.8,1.53)},
  update(x,w,h,state,dt,m){
   const {hold,part,reduce,paused}=state
   const [_,theta,elev,size,aim,roll]=shot(x)
   const damp=reduce?1:1-Math.exp(-13.6*dt)
   const a=w/h,phone=a<=.97
   const inspect=part>=0
   const slew=reduce?1:1-Math.exp(-5.3*dt)
   if(hold){
    if(!held){azGoal+=az;elGoal+=el}
    az=mix(az,azGoal,damp);el=mix(el,elGoal,damp)
    still=mix(still,1,slew)
   }else{
    // Preserve the angle on release. The camera eases in and out of
    // its return arc even if the viewer has turned through many laps.
    if(held){
     fromAz=wrap(az);fromEl=el;fromRad=rad;fromStill=still
     azGoal=elGoal=0
     delay=.49+.27*abs(fromAz)+.09*abs(fromEl)
     release=0
    }
    release=reduce?1:min(1,release+dt/delay)
    const amount=1-release*release*(3-2*release)
    az=fromAz*amount;el=fromEl*amount
    rad=1+(fromRad-1)*amount;still=fromStill*amount
   }
   held=hold
   if(abs(still-(+hold))<.001)still=+hold
   const lean=atan((line(x+1.67)-line(x-1.67))/3.34)
   const follow=-.55*lean*(.36+.64*cos(theta)**2)
   // On a narrow screen the fixed bow was buried under the headline.
   // Approach the overlook broadside and let the bend carry it away.
   const passGap=1-Math.cos(x*PI/84)
   const intro=T.MathUtils.smoothstep(state.approach??1,0,1)
   const guide=theta+follow+(phone?.282*intro*Math.exp(-passGap*14.5):0)
   const product=view(part,dt,paused,hold,reduce,guide,bike,m)
   const {zoom,span,pivot}=product
   const angle=guide+zoom*product.arc+az
   const pitch=clamp(mix(elev,product.el,zoom)+el,-.32,1.1)
   const ease=T.MathUtils.smoothstep, u0=loop(x)
   const bump=(m,k)=>Math.exp(-(((u0-m)/k)**2))
   const jump=ease(u0,96,101)*(1-ease(u0,111,116))
   const front=bump(77,10)
   const curve=bump(51.7,4.4)
   const crest=bump(45.53,2.37),pivoting=bump(40.6,3.88),chute=bump(65.5,4.47)
   let size0=phone?max(4.04+.32*crest+.19*pivoting+.14*chute, (2.64-.41*cos(angle)**2+.34*jump+.23*front+.23*bump(88,6)+.106*bump(50,8)+.041*bump(60,6)+.212*crest+.088*pivoting+.09*chute)/a):max(size+.27*front+.13*bump(59,4)+.24*crest+.105*pivoting+.143*chute-.09*curve,4.12/a)
   size0=mix(size0,phone?max(4.28,2.82/a):max(2.95,3.42/a),still)
   const detailSpan=span*(phone?max(1.35,1.16/a):max(1,1.42/a))
   // A constant fractional push keeps the last few centimetres of
   // the close-up from feeling faster than the rest of the move.
   let frame=zoom===0?size0*rad:(zoom===1?detailSpan:Math.exp(mix(Math.log(size0),Math.log(detailSpan),zoom)))*rad
   const low=bump(87.7,5.8)*(1-zoom)*(1-still)
   const fov=mix((phone?61:46)+low*(phone?7:11),phone?44:25,zoom)
   const scale=2*Math.tan(fov*PI/360)
   let d=frame/scale
   if(still>0&&zoom>.24){
    d=mix(d,clearance(pivot,angle,pitch,d),ease(zoom,.24,.94)*ease(still,0,.59))
    frame=d*scale
   }
   const r=d*cos(pitch)
   const c=loop(x)
   let rise=.26*(track(x-.97)+track(x+.97)-2*track(x))
   if(c>100&&c<112)rise=rise*(1-air(x))
   focus.set(0,aim+rise*.29+bike.position.y*(.32+.68*jump)-jump*.13,0)
   goal.copy(pivot).applyQuaternion(bike.quaternion).add(bike.position)
   focus.lerp(goal,zoom)
   const X=focus.x-r*cos(angle),Z=focus.z+r*sin(angle)
   const u=loop(x+X),side=Z+line(x)-line(x+X)
   const floor=height(u,side)-track(u)+track(x+X)-track(x)
   // A broad clearance above the bank keeps pebbles out of the camera path.
   const heightMean=(s)=>(track(s-1.2)+2*track(s-.6)+2*track(s)+2*track(s+.6)+track(s+1.2))*.125
   const right=ease(u,76,94)*(1-ease(u,123,143))
   const bank=max(0.,side)*(1-right)+max(0.,-side)*right
   const lift=.25*bump(32.5,4.2)+.094*bump(49,3)+.22*bump(60,6)
   let floorY=mix(heightMean(x+X)-track(x)+.58+.14*bank+lift,max(floor+.41-.183*zoom,track(x+X)-track(x)+.55-.245*zoom),max(zoom,still))
   // At the landing, looking uphill can put a ridge between the
   // camera and the stationary bike. Lift just enough to see over it.
   if(still>0&&zoom<1){
    let horizon=floorY
    for(let j=4;j<=11;j++){
     const f=j/12,u=x+X*f
     const soil=height(u,Z*f+line(x)-line(u))-track(x)
     const bound=(soil+.29+.11*f-(1-f)*(.34+bike.position.y))/f
     const q=bound-horizon
     horizon+=.5*(q+Math.sqrt(q*q+.004))
    }
    floorY=mix(floorY,horizon,still*(1-zoom))
   }
   const eyeY=mix(focus.y+d*sin(pitch),.08,low)
   const delta=eyeY-floorY
   cam.position.set(X,floorY+.5*(delta+Math.sqrt(delta*delta+.047)),Z)
   cam.userData.focusDistance=cam.position.distanceTo(focus)
   cam.lookAt(focus)
   cam.rotateZ(roll*(1-zoom)*(1-still))
   cam.near=.055;cam.far=138;cam.fov=fov
   const dx=phone?-.046*pivoting+.14*crest+.038*bump(48.5,2.52)+.088*bump(56.5,3.48)+.045*bump(64,5)+.052*bump(109,4)+.061*bump(88,5):+.006*curve+.023*crest+.025*bump(109,4)+.018*bump(88,5)
   let cx=mix(mix((phone?.505:.675)+dx,phone?.505:.665,zoom),.5,still)
   const correction=phone?.029*pivoting+.059*crest+.018*bump(56,2.8)+.025*chute:.067*pivoting+.097*crest+.035*bump(56.2,2.35)+.044*chute
   let cy=mix(mix((phone?.566:.50)-correction-front*(phone?.026:.075)-.015*bump(58,5)-.018*bump(91,5),phone?.555:.5,zoom),.51,still)
   if(still>0&&zoom<1&&m&&human){
    const shift=bounds(m,fov,a)
    cx-=shift.x*still*(1-zoom)
    cy-=(shift.y+.012)*still*(1-zoom)
   }
   cam.setViewOffset(w,h,(.5-cx)*w,(.5-cy)*h,w,h)
   return {still,zoom,angle,frame,active:product.active||abs(az-azGoal)+abs(el-elGoal)+abs(still-(+hold))+(hold?0:abs(rad-1))>.0004}
  }
 }

}
