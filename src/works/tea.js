// Positions in shop metres. The spout is the centre of the rolled
// rim of the scanned kettle, on the side opposite its power inlet.
export const pot=Object.freeze([-16.816,.882,19.32,122])
export const spout=Object.freeze([-16.729,1.075,19.465])
export const enamelCup=Object.freeze([-14.545,.857,24.075])
// A thermostat cycles at the base. Dissolved gas begins coming out of
// the water before a cohesive plume forms over the spout.
export const regulator=Object.freeze([.0863,-.47])
export function simmer(time){
 const q=Math.min(1,Math.max(0,(Math.cos(time*regulator[0]+regulator[1])-.27)*1.596))
 return .046+.954*q*q*(3-2*q)
}
