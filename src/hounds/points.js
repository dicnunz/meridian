// A medium working dog in the chart's metre units. The front points
// are shoulder, elbow, carpus and paw. The rear limb folds the other way.
export const limbs=Array.from({length:4},(_,k)=>{
    const s=k%2?1:-1
    return k<2?[
      [s*.071,.444,.242],[s*.069,.284,.17],
      [s*.067,.123,.201],[s*.066,.045,.218]
    ]:[
      [s*.073,.458,-.247],[s*.078,.283,-.166],
      [s*.077,.159,-.321],[s*.074,.043,-.294]
    ]
})
export const breast=[0,.418,.19]
export const pelvis=[0,.449,-.141]
export const scruff=[0,.48,.218]
export const skull=[0,.672,.36]
export const mandible=[0,.625,.429]
export const tongue=[0,.604,.506]
export const throat=[0,.534,.397]
export const ears=[[-.056,.736,.39],[.056,.736,.39]]
export const muzzle=[0,.67,.594]
export const brush=[
 [0,.498,-.321],[0,.457,-.396],[0,.394,-.468],[0,.354,-.557],[0,.352,-.651],[0,.379,-.731],
]
export const bones=30
export const legs=14
