// Each kit has one canvas per panel. Generate only the selected dye.
// The page shows one rider, so no alternate kit needs memory at startup.
export const colours=['#79915b','#cbf12a','#d5cebb']
export function swatches(map,w,h,draw){
 const bank=new Map()
 return dye=>{
  let image=bank.get(dye)
  if(!image){
   image=document.createElement('canvas')
   image.width=w;image.height=h
   draw(image.getContext('2d',{willReadFrequently:true}),dye)
   bank.set(dye,image)
  }
  if(map.image===image)return
  map.image=image;map.needsUpdate=true
 }
}

