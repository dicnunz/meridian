// Each rectangle has a sacrificial border before its first printed rule.
export const folio={
   tide:[0,0,2048,1152],
   pool:[0,1152,640,896],
   paper:[640,1152,640,896],
   trees:[1280,1152,640,896],
   filing:[1920,1152,128,896]
}
export function labelUV(key,pad=3){
 const [x,y,w,h]=folio[key]
 const type=(a,b)=>[(x+a)/2048,1-(y+b)/2048]
 return [type(pad,h-pad),type(w-pad,h-pad),type(w-pad,pad),type(pad,pad)]
}
