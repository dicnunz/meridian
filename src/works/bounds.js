// Origin and levels in the survey frame. The original harbour pier lies
// 61 m to the east. The village road approaches on the western shore.
export const shoreline = Object.freeze({ x:39, y:2.96, z:-25831 })
export const bayLength=7.2, bayCount=7
export const width=10.8, length=25.2
export const loft=4.26
export const bearings=[-14.4,-4.8,4.8,14.4]
export const threshold=3.8
export const worksLocal=(x,z)=>[x-shoreline.x,z-shoreline.z]
export const worksPoint=(x,y,z)=>[x+shoreline.x,y+shoreline.y,z+shoreline.z]
export function closeWorks(x,z,pad=0){
 return Math.abs(z-shoreline.z)<37+pad&&x>shoreline.x-28-pad&&x<shoreline.x+19+pad
}
export const tail = { left:.648,right:2.736,level:-.624,ports:[-21.6,-9.6,0,9.6,21.6] }
export const apron={west:-20.4,east:15.61,top:-31.85,bottom:40.37}
