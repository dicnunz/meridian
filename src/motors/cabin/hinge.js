// Keep the fitted door, its quarter glass and the live reflection on
// the pin of the matching exterior pressing until the latch catches.
// Tag faces in the existing material byte before packing for the GPU.
export function hinged(panel, build) {
  const start = panel.tints.length
  build()
  for (let i = start + 3; i < panel.tints.length; i += 4) panel.tints[i] += 64
}
export const swingIn = `
uniform vec4 pilotDoor;
uniform vec3 pilotEye;
void leaf(inout vec3 p, inout vec3 n){
 if(pilotDoor.x*(pilotEye.x-p.x)<=0.)return;
 mat2 r=mat2(pilotDoor.zw,-pilotDoor.w,pilotDoor.z);
 vec2 pin=pilotEye.xz-pilotDoor.xy;
 p.xz=pin+r*(p.xz-pin);
 n.xz=r*n.xz;
}`
