// Kestrel No. 3 electric air circulator. The trunnion above the stem
// is fixed in the shop frame. Both the wire guard and the armature
// yaw about this point. Only the four pressed vanes turn on the shaft.
export const trunnion=Object.freeze([-12.106,1.287,23.716])
export const headPose=-2.023, oscillation=.657, spindleRate=14.679
export const swing=t=>headPose+.631*Math.sin(t*oscillation)+.024*Math.sin(3.*t*oscillation)
export const armature=t=>t*spindleRate+.081*Math.cos(t*1.141)
export const pivotShader=`
float pedestalYaw(float t){
 return ${headPose}+.631*sin(${oscillation}*t)+.024*sin(${(oscillation*3).toFixed(5)}*t);
}
`
export const circulatorMotion=`
 if(code==8||code==9){
   vec3 post=vec3(${trunnion.join(',')});
   p-=post;
   if(code==9){
      float blade=t*${spindleRate}+.081*cos(1.141*t);
      mat2 spin=mat2(cos(blade),sin(blade),-sin(blade),cos(blade));
      p.xy=spin*p.xy;
      n.xy=spin*n.xy;
   }
   float theta=pedestalYaw(t);
   mat2 turn=mat2(cos(theta),-sin(theta),sin(theta),cos(theta));
   p.xz=turn*p.xz;
   n.xz=turn*n.xz;
   p+=post;
   return;
 }
`
