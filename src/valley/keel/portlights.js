// Follow both the longitudinal curve and the flare above the waterline.
// A plane tangent only at the middle would leave the rim out in the air.
import {rail,chrome,brass,black} from '../../cays/shipwright.js'
import {models} from '../../cays/moorings.js'
const model=models[2]
export function lights(f,s,pattern){
  const n=f.near?26:f.detail?12:7
  const frame=pattern%2?chrome:0xca9d64
  const row=pattern===2?[-3.474,-1.493,-.081,1.765]:[-3.112,-1.219,.239,1.573,2.908]
  for(let [i,z] of row.entries()){
    const width=(i===0?.179:.237)*(pattern===1?.79:1)
    const height=i===0?.076:.083
    function point(angle,scale,lift){
      const a=Math.cos(angle),b=Math.sin(angle)
      const t=(z+scale*width*a)/(.995*model.l)
      const [x,r]=rail(model,s,t,1)
      const h=.654+scale*height*b/r
      const beam=.958+.04*(h-.428)/.353
      return [x*beam+s*(lift+.006),r*h,t*model.l*(.993+.004*(h-.428)/.353)]
    }
    const ridges=f.detail?
      [[1.147,-.013],[1.135,.012,black,7],[1.036,.015,frame,1],[.946,.031,frame,1],
        [.804,.032,chrome,1],[.773,.014,black,7],[0,.019,black,55]]:
      [[1.111,.002],[.773,.03,frame,1],[0,.025,black,55]]
    for(let j=1;j<ridges.length;j++){
      const [a,u]=ridges[j-1],[b,v,c,m]=ridges[j]
      for(let k=0;k<n;k++){
         const t=k*Math.PI*2/n,h=(k+1)*Math.PI*2/n
         f.quad(point(t,a,u),point(h,a,u),point(h,b,v),point(t,b,v),c,m)
      }
    }
    if(f.near)for(let k=0;k<6;k++){
       const [x,y,z]=point((k+.5)*Math.PI/3,.998,.028)
       f.box(x,y,z,.009,.009,.009,k%2?brass:chrome,1)
    }
  }
}
