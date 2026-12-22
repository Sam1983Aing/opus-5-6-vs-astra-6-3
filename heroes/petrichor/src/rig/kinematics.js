// The main pivot shares the chainring centre. The freewheel, cage,
// chainring and links can therefore move together during compression.
export const P=[-.192,.347],A=[-.63,.358],O=[-.244,.531],D=[-.315,.580],E=[-.193,.612],B=[.063,.686]
const {atan2,hypot,cos,sin,acos,asin,PI}=Math
const distance=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])
const heading=(p,q)=>atan2(q[1]-p[1],q[0]-p[0])
const radius=distance(P,A),stay=distance(A,D),lever=distance(O,D),zero=heading(P,A)
const angle0=heading(O,D),angle1=heading(A,D)
export const shockLength=distance(E,B),tilt=heading(E,B)
export function solve(travel,out={}){
 const angle=PI-asin((travel+A[1]-P[1])/radius)
 out.swing=angle-zero
 out.ax=P[0]+radius*cos(angle);out.ay=A[1]+travel
 const dx=out.ax-O[0],dy=out.ay-O[1],h=hypot(dx,dy)
 const theta=atan2(dy,dx)-acos(Math.min(1,Math.max(-1,(h*h+lever*lever-stay*stay)/(2*h*lever))))+2*PI
 out.rocker=theta-angle0
 out.dx=O[0]+lever*cos(theta);out.dy=O[1]+lever*sin(theta)
 out.stay=atan2(out.dy-out.ay,out.dx-out.ax)-angle1
 const c=cos(out.rocker),s=sin(out.rocker)
 out.ex=O[0]+c*(E[0]-O[0])-s*(E[1]-O[1])
 out.ey=O[1]+s*(E[0]-O[0])+c*(E[1]-O[1])
 out.shock=atan2(B[1]-out.ey,B[0]-out.ex)-tilt
 out.stroke=shockLength-hypot(B[0]-out.ex,B[1]-out.ey)
 return out
}
