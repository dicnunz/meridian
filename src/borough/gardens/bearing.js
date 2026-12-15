// Common spindle phase for the sails, pit wheel and grinding stones.
// Matching angular speeds on meshing wheels keep their teeth together.
export const windDrive = `
   mat2 spindle=mat2(1.);
   if(stretch.w==-11.||stretch.w==-12.){
     float phase=detail.w+(clock+sin(clock*.246)*1.06)*detail.z;
     spindle=mat2(cos(phase),-sin(phase),sin(phase),cos(phase));
     if(stretch.w==-11.)at.xy=spindle*at.xy;
     else at.xz=spindle*at.xz;
   }
`
export const axles = `
   if(stretch.w==-11.)castNormal.xy=spindle*castNormal.xy;
   if(stretch.w==-12.)castNormal.xz=spindle*castNormal.xz;
`
export function spin(s, name, x, y, z, rate, phase = 0, wind = false, angle = 0) {
  return s.place(name, x, y, z, angle, wind ? -11 : -12, 0.652, 0.43, rate, phase)
}
