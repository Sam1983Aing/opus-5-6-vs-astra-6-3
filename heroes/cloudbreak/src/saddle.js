import {drop,forward} from './seatpost'
import * as T from 'three'
import {sin,cos,v,mat,rubber,gun,black,dark,alloy,add,pipe,axle,box,cable,surface,markSlider,sliderRanges} from './parts'
import {finish} from './finishes'

const cover=surface(0x262526,0,.624)
finish(cover,'cover')
// A longitudinal spline carries the widths and the crown of the foam.
// Separate the hard pan, the seam and the microperforated cover.
function shell(){
 const line=new T.CatmullRomCurve3([
  [-.487,.997,.0001],[-.484,.995,.036],[-.471,.993,.065],[-.454,.99,.074],
  [-.43,.986,.076],[-.407,.983,.07],[-.38,.981,.055],[-.349,.980,.039],
  [-.317,.981,.030],[-.284,.982,.025],[-.244,.982,.0235],[-.23,.981,.021],
  [-.221,.981,.014],[-.216,.981,.0001]
 ].map(p=>v(...p)))
 const profile=i=>line.getPoint(i)
 const sq=x=>Math.sign(x)*Math.pow(Math.abs(x),.779)
 function point(p,t,pan=false){
  const width=Math.max(0,p.z)
  const z=width*sq(sin(t)),u=Math.min(1,width/.024),curve=cos(t)
  const cushion=.0095+.006*width/.076
  const channel=.0078*Math.exp(-(z*z)/.00032)*T.MathUtils.smoothstep(width,.016,.054)
  const y=pan?-.0052-.012*sq(curve):-.0052+cushion*1.36*sq(curve)-channel*curve*curve
  return v(p.x,p.y+u*y,z*(pan?.994:1))
 }
 function sweep(pan,material){
  const a=[],uv=[],tri=[],n=pan?18:36,steps=66
  for(let j=0;j<=steps;j++){
   const p=profile(j/steps)
   for(let i=0;i<=n;i++){
    const f=(i/n-.5)*Math.PI,q=point(p,f,pan)
    a.push(...q.toArray());uv.push(q.x+.487,i/n)
    if(!i||!j)continue
    const k=j*(n+1)+i,b=k-n-1
    if(pan)tri.push(b-1,k-1,b,k-1,k,b)
    else tri.push(b-1,b,k-1,k-1,b,k)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri);g.computeVertexNormals();add(g,material)
 }
 sweep(false,cover);sweep(true,mat)
 for(const s of [-1,1]){
  const edge=t=>point(profile(t),s*Math.PI/2)
  cable(Array.from({length:65},(_,i)=>edge(i/64).toArray()),.0012,black,88,8)
  // Supple edge binding above the structural pan.
  const binding=t=>point(profile(t),s*1.24).add(v(0,.0001,.0002*s))
  cable(Array.from({length:43},(_,i)=>binding(.055+i*.0209).toArray()),.00048,rubber,64,6)
 }
}
export function saddle(){
 // Rigid sleeve, sliding post, dust lip and a two-piece saddle clamp.
 const q=t=>[-.313-.042*t,.778+.155*t,0]
 const post=(a,b,r,m,R=r)=>pipe(q(a),q(b),r,m,R,32)
 post(-.07,.17,.0195,gun)
 post(-.027,.075,.0275,black,.0265)
 post(.075,.088,.0265,gun,.0238)
 post(.088,.29,.0215,mat)
 post(.28,.31,.022,gun)
 post(.31,.329,.021,rubber,.0187)
 markSlider(true)
 post(.319,.99,.0154,black)
 post(.966,1,.0158,gun,.021)
 box(-.349,.934,0,.053,.019,.053,mat,.006,.055)
 box(-.35,.947,0,.045,.009,.052,black,.003,.025)
 markSlider(false)
 box(-.29,.789,0,.016,.014,.034,black,.003,.27)
 axle(-.289,.79,-.018,.018,.0049,alloy,12)
 for(const s of [-1,1]){
  markSlider(false)
  axle(-.289,.79,.018*s,.0186*s,.0031,dark,6)
  markSlider(true)
  const rail=[[-.462,.979,.042*s],[-.434,.961,.032*s],[-.397,.947,.023*s],[-.36,.944,.022*s],[-.315,.945,.022*s],[-.281,.953,.017*s],[-.249,.97,.009*s],[-.241,.976,.008*s]]
  cable(rail,.00365,gun,40,9)
  for(const [x,y,z] of [rail[0],rail[6]])box(x,y,z,.026,.015,.014,mat,.005,x<-.4?-.33:.27)
  for(const x of [-.368,-.335]){
   const z=.0205*s
   pipe([x,.929,z],[x,.953,z],.0035,gun,.0035,10)
   pipe([x,.951,z],[x,.9535,z],.0047,alloy,.0047,12)
   pipe([x,.9535,z],[x,.9538,z],.0026,dark,.0026,6)
  }
  box(-.35,.941,.0246*s,.044,.012,.008,gun,.002,.025)
 }
 shell()
 markSlider(false)
}

// Retract the existing sliding stage only while the rider is aboard.
// Both states are derived from the same rest vertices to avoid float drift.
export {drop} from './seatpost'
export function lowerPost(bike,onTrail){
 const down=onTrail?drop:0,shift=onTrail?forward:0
 for(const child of bike.children){
  if(!child.isMesh)continue
  const g=child.geometry,parts=sliderRanges(g)
  if(!parts)continue
  const pos=g.attributes.position
  for(const {start,rest}of parts){
   for(let j=0;j<rest.length;j+=3){
    pos.array[start+j]=rest[j]+shift
    pos.array[start+j+1]=rest[j+1]-down
   }
  }
  pos.needsUpdate=true
  g.boundingSphere=null
  g.boundingBox=null
 }
}
