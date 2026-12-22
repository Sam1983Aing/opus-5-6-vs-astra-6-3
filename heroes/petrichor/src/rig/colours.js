// One immutable backing canvas for each kit. The five physical garment
// surfaces each keep a single GPU texture. Swap its image at a model change.
export const colours=['#79915b','#f0c80a','#d5cebb']
export function swatches(map,w,h,draw){
 const bank=new Map()
 for(const dye of colours){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  const ctx=cv.getContext('2d',{willReadFrequently:true})
  draw(ctx,dye)
  bank.set(dye,cv)
 }
 return dye=>{
  const image=bank.get(dye)
  if(map.image===image)return
  map.image=image;map.needsUpdate=true
 }
}
