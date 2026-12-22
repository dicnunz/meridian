// Survey points shared by the mason, lamplighter and collision solver.
// The small entrance is wide enough for a bicycle to be walked through.
export const gateZ=39.604
export const roadPiers=[-.46,9.918]
export const sidePiers=[-14.917,-12.434]
export const wallEnds=[-20.221,15.427]
export const lightPosts=roadPiers.map(x=>[x,3.144,gateZ])
export const openWings=roadPiers.map((x,k)=>{
 const side=k*2-1
 return {x:x-side*.641,z:gateZ-.541,span:4.515,angle:Math.PI*.5-side*.0187,side}
})
export function turnpike(x,y,z,r){
 if(z<34.319-r||z>40.211+r||y>4.681||y<-.432)return false
 const inside=(l,u)=>x>l-r&&x<u+r
 const dist=Math.abs(z-gateZ)
 if(dist<.241+r&&(
    inside(-20.473,sidePiers[0])||inside(sidePiers[1],roadPiers[0])||inside(roadPiers[1],15.632)))return true
 if(dist<.582+r&&roadPiers.some(v=>Math.abs(x-v)<.582+r))return true
 if(dist<.387+r&&sidePiers.some(v=>Math.abs(x-v)<.387+r))return true
 for(const {x:u,z:v,span,side} of openWings){
   if(z<v+.157+r&&z>v-span-.149-r&&Math.abs(x-u+.0187*side*(z-v))<.171+r)return true
 }
 return false
}
