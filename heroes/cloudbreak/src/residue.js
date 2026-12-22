// Seed a repeating three-dimensional spray field once. Red is the
// original surface grain, green is soil, blue water and alpha is the
// mineral tint. The batch positions stay fixed as the hubs rotate.
export function weatherVolume(n,noise){
 if(n!==64)throw Error('The periodic spray field expects a 64 sample edge')
 const map=new Uint8Array(n**3*4)
 for(let i=0;i<noise.length;i++)map[i*4]=noise[i]
 const {ceil,floor,max,sqrt}=Math
 let seed=904871
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 function drop(x,y,z,radius,k,dy,tint){
  const m=ceil(radius*max(1,dy))
  for(let j=floor(y)-m;j<=floor(y)+m;j++){
   for(let i=floor(x)-m;i<=floor(x)+m;i++){
    for(let l=floor(z)-m;l<=floor(z)+m;l++){
     const q=((x-i)**2+((y-j)/dy)**2+(z-l)**2)/(radius*radius)
     if(q>=1)continue
     const offset=4*((i&63)+n*((j&63)+n*(l&63)))
     const e=(1-q)*(.78+.22*(1-q))
     const v=255*(k===2?sqrt(e):e)
     if(map[offset+k]<v){
      map[offset+k]=v
      if(k===1)map[offset+3]=tint*255
     }
    }
   }
  }
 }
 for(let i=0;i<119;i++){
  const x=r()*n,y=r()*n,z=r()*n,hue=.32+.65*r()
  const radius=1.5+2.57*r()**3
  drop(x,y,z,radius,1,.79+.54*r(),hue)
  const length=6+13*r(),drift=2*r()-1,slope=r()
  for(let j=0;j<8;j++){
   const a=length*(r()-.52)
   drop(x+.67*drift*a+3*r()-1.5,y+a,z+.61*a*slope+2*r()-1,radius*(.28+.43*r()),1,.77+.44*r(),hue)
  }
 }
 for(let i=0;i<1984;i++)drop(r()*n,r()*n,r()*n,.79+1.4*r()**2,2,1+.72*r(),0)
 return map
}

// Wet flecks on the frame collect along the bottom of the battery
// and behind the front tire. Road grit on the lugs remains attached
// to the tire. Keep the swept part of the brake disc clear.
export function residue(kind){
 const weight={
  enamel:'(.18+.8*(1.-smoothstep(.36,.78,P.y))+.21*smoothstep(.3,.59,P.x))',
  sidewall:'(.61*(1.-smoothstep(.035,.081,depth))*(1.-.81*ink))',
  lug:'(.86-.21*crown)',
  casing:'(.68-.48*smoothstep(.39,.72,P.y))',
  stanchion:'.12',
  alloy:'(.42-.28*smoothstep(.38,.61,P.y))',
  cover:'.18',
  grip:'.15'
 }[kind]
 if(!weight)return ''
 return `
  vec3 coat=texture(surfaceGrain,P*3.69+vec3(.1,.37,.64)).gba;
  vec3 fine=texture(surfaceGrain,P.zxy*9.71+vec3(.37,.152,.8)).gba;
  float exposure=${weight};
  float film=clamp(.21+.65*saturationLevel+.16*clouds,0.,1.);
  float beading=smoothstep(.12,.74,fine.y)*(.56+.44*soft);
  float splash=smoothstep(.13,.54,coat.x*(.81+.26*blemish));
  float speck=smoothstep(.13,.58,fine.x);
  float dirt=clamp((splash*1.23+speck*.88)*exposure*(.6+.4*soft),0.,1.);
  vec3 mud=mix(vec3(.116,.062,.026),vec3(.034,.017,.008),film);
  mud*=.63+.36*blemish+.51*max(coat.z,fine.z);
  diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.021*film),mud,dirt);
  roughOffset+=dirt*(.36-.29*film)-film*(.064+.14*beading);
  heightM+=soft*(.00079*dirt+.00036*film*beading);
 `
}

