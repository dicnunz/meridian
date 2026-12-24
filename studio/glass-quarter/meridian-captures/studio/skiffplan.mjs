import {trace,arrive} from './canals.mjs'
const {sin,cos,min,max,abs,PI,round}=Math
const home=arrive()
const a=home.heading
const props=[0,1,2,3]
function run(p,show=false){
  let [enter,release,bend,clear,slow=1600,gas=1610]=p
  const q=trace((i)=>[1, (i>=enter&&i<release||i>=bend&&i<clear)?1:0,i<slow||i>=gas,0],27,show)
  const loc=i=>q.route.slice((i)*4,i*4+4).map((k,j)=>j===0?k+20056:j===1?k-28922:k)
  const where=loc(q.steps-1)
  return {p,steps:q.steps,gates:q.crossings,where,loc}
}
for(const v of [[160,306,612,842],[135,275,597,827],[160,301,605,835],[148,292,614,844,509,800]]){
 const x=run(v,true);console.log(x.p,x.steps,x.gates,x.where)
}
const good=[]
for (let i=179;i<=228;i+=4) {
 let dir=a
 for(let k=i;k<i+197;k++){
  const v=24.7*(1-Math.exp(-.44*(k+1)/60))
  dir+=(.88-.47*min(1,v/24))/60
  if(dir<1.523||dir>1.584)continue
  const m=round((PI-dir)*60/.41)
  for(let b=615;b<=735;b+=3){
    const x=run([i,k+1,b,b+m])
    if(x.steps!==1620||x.gates.length<2) continue
    const mz=x.loc(500)[1]
    const score=abs(x.gates[0][1]-119)+abs(x.gates[1][1]-119)+.079*abs(mz+123)
    good.push([score,x.p,x.gates,mz,x.loc(1619)[0],dir])
  }
  if(good.length>130)break
 }
}
good.sort((a,b)=>a[0]-b[0])
console.log('solutions',JSON.stringify(good.slice(0,5)))
