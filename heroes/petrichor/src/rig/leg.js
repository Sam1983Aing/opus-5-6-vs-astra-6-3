// Trousers over a flexed leg. t runs down the garment. c is positive at
// the hamstring and out is positive on the outside of either leg. Use one
// material coordinate system for the sewn pad, the calf and the knee bend.
const {max,sin,cos,exp,tanh}=Math
const bell=(d,r)=>exp(-d*d/(r*r))
const fold=(d,r)=>bell(d,r)-.62*bell(d-1.36*r,.82*r)
export function legCut(t,c,out,side,phi){
 const front=max(0,-c),back=max(0,c),outer=max(0,out),inner=max(0,-out)
 const above=bell(t-.335,.135),joint=bell(t-.527,.071)
 // A continuous bow runs into the kneecap on the front. The two lower
 // lobes end at different heights, leaving room for the edge of the pad.
 const quad=.0056*front*above+.0051*bell(out-.64,.47)*front*bell(t-.345,.099)
   +.0074*bell(out+.6,.43)*front*bell(t-.419,.050)
 const ham=back*(.0061*bell(t-.31,.119)+.003*bell(t-.385,.073)*bell(out-.52,.42))
 const femur=.0026*outer*bell(t-.302,.123)+quad+ham
 const pad=front*(.0098*front+.0026)*joint+.002*outer*joint
 const ridge=.0028*front*bell(out-.14,.29)*bell(t-.689,.126)
 // The medial calf carries farther down the leg than the lateral calf.
 const twins=.0068*bell(t-.684+.021*out,.073)*bell(out+.51,.56)
  +.0056*bell(t-.653+.018*out,.061)*bell(out-.56,.42)
 const calf=back*(twins-.0021*bell(out,.18)*bell(t-.691,.083))+.003*inner*bell(t-.692,.062)
 const shape=femur+pad+calf+ridge
 // Cloth is held taut over the front. Short folds fan in from the
 // pocket and gather inside the bend. Avoid a full ring of wrinkles.
 const tension=fold(t-.274+.046*c-.018*out-.009*side,.024)*bell(out-.23,.72)
 const drag=fold(t-.332-.057*c+.019*out,.023)*bell(out-.6,.58)
 const breakLine=fold(t-.398-.039*out-.022*c,.014)*bell(out-.42,.73)
 const foldIn=fold(t-.466+.024*out+.008*side,.020)*back+fold(t-.558-.029*out,.015)*back
 const pleats=.004*fold(t-.327+.068*out-.027*c,.017)*bell(out-.32,.59)*front
   +.003*fold(t-.367-.032*c+.023*out,.014)*bell(out-.79,.47)
   +.0026*fold(t-.286+.052*c-.04*out,.016)*outer
 const cover=.0035*fold(t-.395-.011*c-.032*out,.019)*outer+.0027*fold(t-.438-.018*c+.021*out,.018)*inner
 const short=.0046*tension+.0059*drag+.0039*breakLine+cover+pleats
   +.0031*fold(t-.283-.049*c+.022*out,.022)*(.7+.3*front)
   +.0032*fold(t-.357+.046*c,.021)*(.41+.59*inner)
 const pleat=.0043*foldIn+.0028*fold(t-.457-.04*c+.017*out+side*.009,.016)*outer
  +.0026*fold(t-.614-.034*out-.018*c,.019)*bell(out-.53,.56)
 const seam=.0027*fold(t-.586+.009*c+.016*out,.014)*(.47+.53*front)
 const ankle=.0032*fold(t-.702-.036*c-.02*out,.021)*(.7+.3*outer)
  +.0035*fold(t-.783+.029*out+.021*c,.019)*(.47+.53*outer)
  +.0048*fold(t-.836-.036*out+.021*cos(2*phi),.019)
  +.0038*fold(t-.875+.017*out+.004*side,.014)*(.63+.37*inner)
 const grain=.0013*(sin(8*phi+t*16)+.44*cos(13*phi-t*8))*(above+.61*bell(t-.834,.096))
 // Turn the hem back onto the lighter stretch fabric. The front
 // panel holds its shape, the softer material creases behind the pad.
 const hem=.0033*fold(t-.412-.069*back+.023*front,.013)
 const kneecap=front*bell(t-.503,.068)*(.0028*bell(out,.75)-.0018*bell(out-.88,.18))
 const hinge=back*(.0028*fold(t-.535+.017*out,.016)+.0035*fold(t-.588-.041*out,.013))
 const achilles=.0026*back*fold(t-.79-.029*out,.018)+.0021*fold(t-.707+.033*out,.018)*outer
 const ripple=.010*tanh((short+pleat+seam+ankle+grain+hem+hinge+achilles)/.010)+kneecap
 const shift=.002*bell(t-.26,.12)-.016*bell(t-.522,.073)+.012*bell(t-.688,.105)
 // Add small changes under load with their weights anchored to the panel.
 const brace=.0026*(drag-tension)+.0033*foldIn+.0018*front*above+.0011*back*bell(t-.675,.069)
 const flex=.0036*foldIn+.0023*front*joint+.0017*(.6+outer)*bell(t-.39,.077)+.0019*back*bell(t-.669,.071)
 return {ripple,shift,shape,brace,flex}
}
