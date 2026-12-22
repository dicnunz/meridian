// The replacement motor arrived unbolted on a wooden skid. The canvas
// solver and the collision hull reference these same survey drawings.
export const skid={x:8.198,z:-14.088,yaw:-.167,w:1.373,d:2.248,h:.169}
export const rotor={x:0,y:.787,z:.063,r:.488,d:1.312}
export const packCase={x:8.274,z:15.473,yaw:.093,w:1.654,d:1.105,h:.937}
export const benchEdge={x:8.04,y:.916,z:10.973}

export function freightHull(x,y,z,r){
 if(x<6.514-r||x>9.84+r||y>3.556)return false
 const test=(a,w,d,bias=0)=>{
   const u=x-a.x,v=z-a.z,c=Math.cos(a.yaw),s=Math.sin(a.yaw)
   const e=Math.max(0,Math.abs(c*u-s*v-bias)-w)
   const f=Math.max(0,Math.abs(s*u+c*v)-d)
   return e*e+f*f<r*r||(!e&&!f)
 }
 // The edge of the cover projects beyond the staves on the window
 // side. Include the low folds without blocking the through aisle.
 return test(skid,.798,1.152,.018)||test(packCase,.968,.743,.108)
}
