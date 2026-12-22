import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {abs,sin,cos,pow,max,min}=Math

// Narrow, broken strata. Include enough curvature at the edge for the
// reflected light to turn, while retaining angular fractures in the faces.
export function shale(large=false){
 const g=large?new T.DodecahedronGeometry(1,2):new T.IcosahedronGeometry(1,0)
 const p=g.attributes.position,cols=[]
 const ridge=(x,k)=>Math.sign(x)*pow(abs(x),k)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const vein=sin(x*4.7+z*3.8-y*2.4)+.52*cos(14*z+x*7+y*3)
  const a=(large?.91:.97)+(large?.058:.139)*vein
  const X=.94*ridge(x,.89)*a+.164*y+.082*z
  const Y=.95*ridge(y,large?.68:.91)*a+.091*x-.123*z
  const Z=ridge(z,.89)*a+.076*y
  p.setXYZ(i,X,Y,Z)
  const occlusion=min(1.04,max(.16,.67+.45*y))*(.985+.112*vein)
  const tint=large?1:1.21
  cols.push(occlusion*tint,occlusion*tint,occlusion*tint)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 // Average coincident vertices even across the UV seam.
 g.computeVertexNormals()
 const data=new T.BufferGeometry().setAttribute('position',p)
 const welded=mergeVertices(data,1e-4)
 welded.computeVertexNormals()
 const common=welded.attributes.normal,normal=g.attributes.normal
 const f=new T.Vector3(),v=new T.Vector3()
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(common,welded.index.getX(i))
  f.fromBufferAttribute(normal,i).lerp(v,large?.913:.734).normalize()
  normal.setXYZ(i,f.x,f.y,f.z)
 }
 welded.dispose();data.dispose()
 return g
}

export function stoneSurface(map,soil){
 const material=new T.MeshStandardMaterial({map,bumpMap:soil.map,bumpScale:.015,vertexColors:true,roughness:.593,color:0x91a29e})
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 faceCoord; varying float ledge;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 localStone=(instanceMatrix*vec4(position,1.)).xyz;
   float scale=length(instanceMatrix[0].xyz);
   faceCoord=localStone;
   ledge=smoothstep(.135,.41,scale)*smoothstep(.05,.67,normal.y);
  `)
  s.fragmentShader='varying vec3 faceCoord; varying float ledge;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   // A second projection masks the seams of the coarse stone UVs.
   vec2 st=faceCoord.xz+faceCoord.y*vec2(.77,-.62);
   vec3 aggregate=texture2D(map,st*1.57).rgb;
   float grain=texture2D(map,vMapUv*1.3).g;
   float marble=faceCoord.y*14.2+(faceCoord.x*.51+faceCoord.z*.22)*13.+.28*aggregate.g;
   float band=1.-smoothstep(.016,.094+.6*fwidth(marble),abs(fract(marble)-.51));
   float mineral=smoothstep(.26,.65,grain)*band;
   float stain=ledge*smoothstep(.4,.79,grain+.38*aggregate.g);
   vec3 stone=mix(aggregate,vec3(grain),.49);
   stone=stone*(.82+.44*aggregate.g)+vec3(.08,.075,.07)*mineral;
   diffuseColor.rgb*=mix(stone,stone*vec3(.63,1.075,.45),stain*.84);
  `)
 }
 return material
}
