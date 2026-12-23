// Origin and levels in the survey frame. The original harbour pier lies
// 61 m to the east. The village road approaches on the western shore.
export const shoreline = Object.freeze({ x:39, y:2.96, z:-25831 })
export const bayLength=7.2, bayCount=7
export const width=10.8, length=25.2
export const loft=4.26
// Hung wired glass at the road entrance. The last 14 cm of the run
// follow the rain channel just beyond the lower end of the panes.
export const porte=Object.freeze({x:4.73,width:7.697,back:.336,front:3.274,top:5.112,low:4.94,gutter:.142})
export const gantryPosition=Object.freeze({x:7.146,z:5.582,h:3.627,span:9.284})
// Root coordinates and trunk length for the planted lee of the quay.
// Keep a continuous 2.43 m service lane between the hose brackets and
// the trees. The planters move with the widened quay and its handrail.
export const quayExtension=1.71
export const orchard=[
 [14.352,-20.093,7.14],[14.551,-10.34,5.87],[14.502,-1.282,8.362],
 [14.49,2.087,6.902],[14.332,10.988,8.505],[14.554,19.676,7.916],
 [14.482,24.781,5.623]
].map(([x,z,h])=>[x+quayExtension,z,h]).concat([
 // A staggered windbreak on the open lake frontage. Leave the end
 // windows and the diagonal loading route clear of the moving crown.
 [-2.196,-30.393,6.537],[-12.856,-30.218,6.001],[12.774,-30.889,7.481]
])
export const bearings=[-14.4,-4.8,4.8,14.4]
export const threshold=3.8
export const worksLocal=(x,z)=>[x-shoreline.x,z-shoreline.z]
export const worksPoint=(x,y,z)=>[x+shoreline.x,y+shoreline.y,z+shoreline.z]
export function closeWorks(x,z,pad=0){
 return Math.abs(z-shoreline.z)<37+pad&&x>shoreline.x-28-pad&&x<shoreline.x+19+pad
}
export const tail = { left:.648,right:2.736,level:-.624,ports:[-21.6,-9.6,0,9.6,21.6] }
export const apron={west:-20.4,east:15.61+quayExtension,top:-31.85,bottom:40.37}
