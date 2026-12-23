// Each rectangle has a sacrificial border before its first printed rule.
export const bedWidth=2240
export const bedHeight=4096
export const folio={
   loom:[0,3264,1120,832],
   moon:[1120,3264,464,656],rotary:[1584,3264,464,656],
   permit:[1120,3920,320,176],picture:[1440,3920,304,176],notes:[1744,3920,304,176],
   lifesaving:[0,2816,2048,448],
   tide:[0,0,2048,1152],
   pool:[0,1152,640,896],
   paper:[640,1152,640,896],
   trees:[1280,1152,640,896],
   filing:[1920,1152,128,896],
   shore:[0,2048,768,768],intake:[768,2048,864,240],lane:[768,2288,864,192],
   speed:[1632,2048,416,432],caution:[768,2480,432,336],van:[1200,2480,432,336],current:[1632,2480,416,336]
}
// Thin outer column for the stores, indexed by the same bay and
// drawer IDs as the geometry. Missing trays and lockers leave no slot.
let roller=0
const roll=(name,height)=>{
   folio[name]=[2048,roller,bedWidth-2048,height]
   roller+=height
}
for(let i=0;i<38;i++)if(i!==7&&i!==28)roll('tray'+i,80)
for(let i=0;i<8;i++)if(i!==5)roll('worker'+i,72)
for(let i=0;i<3;i++)roll('delivery'+i,144)
roll('serviceCard',140)
roll('qualityCard',140)
export function labelUV(key,pad=3){
 const [x,y,w,h]=folio[key]
 const type=(a,b)=>[(x+a)/bedWidth,1-(y+b)/bedHeight]
 return [type(pad,h-pad),type(w-pad,h-pad),type(w-pad,pad),type(pad,pad)]
}
