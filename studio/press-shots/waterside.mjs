import {fleetNear} from '../../src/valley/keel/traffic.js'
import {pierFlight} from '../../src/flock.js'
import {aerodrome} from '../../src/winch.js'
import {readFileSync,writeFileSync} from 'node:fs'
const {abs,round,sin,cos,atan2,min,max,hypot}=Math
function project(eye,mm,yaw,pitch){
 const s=sin(yaw),c=cos(yaw),u=sin(pitch),v=cos(pitch),d=mm/36
 return (a,b,k)=>{
  let x=a-eye[0],y=b-eye[1],z=k-eye[2],front=(x*s-z*c),dep=front*v+y*u
  return [.5+d*(x*c+z*s)/dep,.5-16/9*d*(y*v-front*u)/dep,dep]
 }
}
const left=[57,2.38,-25806],right=[21,2.38,-25856],roof=[39,22.39,-25856],hot=[aerodrome.x,59,aerodrome.z]
const e=(delta,scale)=>(delta/scale)**2
function rate(eye,yaw,pitch,mm,s,g){
 const proj=project(eye,mm,yaw,pitch)
 const [a,b]=proj(...left),[c,d]=proj(...right),[h,j]=proj(...hot)
 const [topX,topY]=proj(...roof),[bow,u,r]=proj(s.x,.11,s.z),[tip,i]=proj(s.x,14.48,s.z)
 const [x,y,w]=proj(...g)
 const sx=mm/36*3.3/r
 const gapRoof=x<topX-.25?.3:topY
 if(w<5||r<27)return 1e5
 let score=e(a-.075,.041)+e(c-.539,.062)+e(i-.124,.056)+e(u-.693,.051)+e(h-.846,.042)
  +e(bow-.694,.031)+e(j-.432,.13)+e(topY-.344,.085)
  +e(x-.354,.086)+e(y-.19,.071)+e(w-13,4.43)+e((bow-c)-.16,.056)
  +e(min(0,h-bow-sx-.071),.014)+e(min(0,bow-c-sx-.046),.012)
  +e(min(0,gapRoof-y-.094),.022)
 return score
}
function select(t0,t1,alt,unit=1){
 let all=[]
 for(let t=t0;t<t1;t+=.071){
   let boat;fleetNear(40,-26000,t,865,s=>{if(s.id===0)boat={...s}})
   const g=pierFlight(0,1,t)
   let best={score:1e4}
   for(let x=g[0]+4;x<=g[0]+29;x+=1.21)for(let z=g[2]-25;z<g[2]-3;z+=1.442)for(let d of alt){
    let eye=[x,d,z]
    const l=atan2(left[0]-x,z-left[2]),r=atan2(hot[0]-x,z-hot[2])
    let mm=36/(Math.tan((r-l)*.5))*0.383
    let yaw=l+(r-l)*.551
    const dist=hypot(boat.x-x,boat.z-z)
    const pitch=Math.atan2(4.8-d,dist)
    let score=rate(eye,yaw,pitch,mm,boat,g)
    if(score<best.score) best={score,t,x,z,d,yaw,pitch,mm,boat,g}
   }
   if(best.score<1e4){for(let k of [1,.5,.25,.125,.0625])for(let r=0;r<4;r++)for(let [key,scale] of [['x',1],['z',1],['d',.29],['mm',1.2],['yaw',.018],['pitch',.018]])for(let a of [1,-1]){
    const v={...best,[key]:best[key]+k*scale*a}
    if(v.d<min(...alt)-.353||v.d>max(...alt)+.353)continue
    const score=rate([v.x,v.d,v.z],v.yaw,v.pitch,v.mm,boat,g)
    if(score<best.score)best={...v,score}
   }
   all.push(best)}
 }
 all.sort((a,b)=>a.score-b.score)
 const out=[]
 for(let a of all){if(out.length>=5)break;if(out.some(q=>Math.abs(q.t-a.t)<.338))continue;out.push(a)}
 return out
}
const items=[]
function make(list,prefix,profiles){
 let i=0
 for(let v of list){
  const {x,z,d,yaw,pitch,mm,t,score}=v
  const [hour,profile,ev,wb]=profiles[i%profiles.length]
  const n=prefix+(++i)
  items.push({id:n,at:[x,z,.25],y:d,yaw,pitch,mm,hour,profile,ev,wb,time:t,f:5.6,focus:54})
  console.log(n,score.toFixed(2),...[t,x,z,d,yaw,pitch,mm].map(n=>n.toFixed(3)))
 }
}
const prof=[[16.71,4,.17,5460],[15.971,0,.098,5620],[17.52,4,.146,5450],[12.638,0,.06,5480],[9.18,4,.22,5180]]
make(select(39.64,45.12,[.73,1.31,1.94]),'lining',prof)
make(select(39.64,45.12,[2.659,3.56,4.3]),'circle',prof)
for(let [t,hr,w,p,e] of [
 [37.078,15.863,5590,0,.136],[37.233,16.061,5310,4,.211],[37.372,16.587,5330,4,.16],[37.452,15.95,5460,0,.142],[37.521,16.81,5640,4,.12],[37.662,16.491,5370,0,.13],[37.778,16.68,5520,4,.173],[37.109,16.547,5590,0,.12],[37.947,17.163,5420,4,.152],[37.49,8.77,5950,4,.25]
]){
 let k=items.length-10
 items.push({id:'watch'+k,use:'J/petrel',time:t,hour:hr,wb:w,profile:p,ev:e,mm:30.723,tilt:.002,focus:7.432,f:4.76,shift:[k>5?-.186:0,k>5?-.097:.034,k>5?-.117:-.06]})
}
writeFileSync('studio/press-shots/plan/V.json',JSON.stringify({run:'film',batch:'V',width:1040,passes:1,items},null,1))
