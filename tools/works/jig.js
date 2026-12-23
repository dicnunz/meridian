import {crankAt,shaftHeight,throwRadius,rodLength,rates,offset} from '../../src/works/crank.js'
export function frames(n,steps){
   const group=[]
   for(let j=0;j<steps;j++){
      const t=rates[n]?(j*2*Math.PI/steps-offset[n])/rates[n]:0
      group.push(1,0,0,0)
      for(let k=1;k<7;k++){
        const q=crankAt(n,t,(k+1)%2)
        const h=shaftHeight
        if(k<=2){
          const c=Math.cos(q.theta),s=Math.sin(q.theta)
          group.push(c,s,h*(1-c),-h*s)
        }else if(k<=4)group.push(q.cos,q.sin,q.y-q.cos*(h+throwRadius),q.z-q.sin*(h+throwRadius))
        else group.push(1,0,q.block-(h+throwRadius+rodLength),0)
      }
   }
   return new Float32Array(group)
}
