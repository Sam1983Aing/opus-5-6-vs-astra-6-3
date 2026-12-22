const {floor,imul,max,min,abs}=Math
const smooth=x=>x*x*(3-2*x)
const key=(x,y)=>{
 let v=imul(x,786433)^imul(y,12457891)
 v=imul(v^v>>>16,0x45d9f3b);v=imul(v^v>>>16,0x45d9f3b)
 return ((v^v>>>16)>>>0)/4294967296-.5
}
// A periodic field sampled in metres. Recycle the trail without
// repeating a short noise tile at the edges of neighbouring blocks.
export function earth(x,z,f){
 x=x*f+5.1574;z=z*f-14.713
 let i=floor(x),j=floor(z)
 const u=smooth(x-i),v=smooth(z-j),n=f*168
 i=i-n*floor(i/n)
 const next=i+1===n?0:i+1
 return (key(i,j)*(1-u)+key(next,j)*u)*(1-v)+(key(i,j+1)*(1-u)+key(next,j+1)*u)*v
}
export function soilRelief(x,d,h,b,lip,bank,gravel){
 const u=abs(d)
 if(u<=.44)return d*b+min(u*u*2.6,1)*gravel
 const far=min(1,max(0,(u-1.12)/4.33)),edge=smooth(far)
 const bend=smooth(min(1,max(0,(u-.44)*1.16)))
 const raw=earth(x,d,1)+.56*earth(x,d,3)+.21*earth(x,d,8)
 const clods=.23*bend*raw
 const bulk=earth(x,d,.25)+.44*earth(x,d,.5)
 const detail=gravel*(1-.66*bend)*(1-edge)
 const verge=.052*min(1,lip*2.)+clods
 const limit=smooth(min(1,max(0,(u-4.7)/14.7)))
 const drop=max(0,lip-.52)*(bank+(-.667-bank)*limit)
 const subsoil=d*b*min(1,1.44/u)*(1-edge)
 // The distant flank should follow the long slope. It should not
 // inherit the lip of the takeoff or the edge of each braking bump.
 const flatten=(-.335*x-h)*edge
 const rolls=bulk*(min(2.3,lip*.34)+.14*bend)
 return subsoil+detail*min(u*u*2.6,1)+verge+drop+flatten+rolls
}
