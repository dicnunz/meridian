// Windrows deposited through the open doors and under the window
// gardens. All coordinates are measured in metres on the hall floor.
// The worker and simulation agree about the unobstructed floor space.
import {pseudo,TAU} from './casting.js'
import {shoreline as O,tail,width,length} from './bounds.js'
import {tubEdge} from './beds.js'
import {buildingBlocks} from './yardstick.js'

export function obstructed(x,z,r){
 if(x<tail.right+.283+r||x>width-.009-r||Math.abs(z)>length-r)return true
 return buildingBlocks(x+O.x,O.y+.127,z+O.z,r)
}

// Tightly wound ram's horns are much smaller than the five lobed
// russet leaves. Their profiles and spare lengths share one atlas.
const auburn=[32,33,34,35],yellow=[23,24],green=[21,22,25,26,27]
const straw=[10,11,12,13,14,15,16],ivy=[28,29,30,31],reed=[4,5,6,7,8,9]
const clumps=[
 // x,z,radii,rotation,population,prevalent species
 [9.365,18.137,.446,1.729,-.023,73,auburn],
 [9.458,19.183,.348,.426,.298,36,yellow],
 [9.175,-8.106,.787,1.464,.591,69,auburn],
 [9.36,-2.718,.341,1.391,-.112,64,straw],
 [9.054,4.096,.913,2.322,.318,66,ivy],
 [9.332,3.884,.339,.691,.013,31,straw],
 [9.767,12.837,.319,1.831,.271,53,straw],
 [9.162,-15.576,.661,1.97,.153,42,reed],
 [9.38,-18.142,.751,.979,.119,50,ivy],
 [9.266,-22.718,.616,2.128,-.138,37,straw],
 [8.929,-23.743,.861,.593,.17,37,auburn],
 [7.429,23.854,.458,1.838,.434,49,auburn],
 [3.45,24.412,.384,1.439,.43,47,straw],
 [3.306,23.253,.252,1.853,.068,39,yellow],
 [4.632,18.703,1.874,4.297,.063,31,auburn],
 [4.909,18.474,.616,1.021,.348,16,yellow],
 [3.374,19.52,.303,2.112,.037,51,auburn],
 [3.167,14.224,.191,2.711,-.032,45,straw],
 [3.231,6.597,.207,2.371,-.041,28,green],
 [3.205,-5.475,.223,2.41,.02,39,auburn],
 [3.344,-13.328,.366,2.934,-.084,49,straw],
 [3.223,-19.501,.328,3.541,.028,33,straw],
 [5.178,-24.481,1.811,1.104,.151,84,auburn],
 [4.398,-23.06,.803,2.21,-.312,31,yellow],
 [3.612,-8.301,.586,2.613,-.134,35,yellow],
 [5.951,-6.299,1.977,.913,.342,34,straw],
 [7.334,-7.236,2.837,.696,.036,58,auburn],
 [8.434,-6.822,1.541,.521,.289,33,reed],
 [7.336,3.586,1.981,.532,-.243,21,straw],
 [6.395,12.423,2.838,.781,-.911,22,green],
 [3.716,-.942,.706,3.326,.124,31,straw]
]
export function windrows(){
 const rng=pseudo(392327)
 const pick=list=>list[Math.floor(rng()*list.length)]
 const {sin,cos}=Math
 const data=[],sites=new Map()
 // A sparse grid keeps the raised tips and overlapping silhouettes.
 // Stems that would emerge from an upright are rejected altogether.
 const cell=(u,v)=>u+4096*v
 function space(x,z,r){
   const u=Math.floor(x*6),v=Math.floor(z*6)
   for(let a=u-1;a<=u+1;a++)for(let b=v-1;b<=v+1;b++){
     const nearby=sites.get(cell(a,b))
     if(nearby?.some(([sx,sz,d])=>(sx-x)**2+(sz-z)**2<(r+d)**2))return false
   }
   const i=cell(u,v)
   if(!sites.has(i))sites.set(i,[])
   sites.get(i).push([x,z,r])
   return true
 }
 for(const [mx,mz,w,d,turn,n,pref] of clumps){
   const sx=cos(turn),sz=sin(turn)
   const tangent=TAU*rng()
   let have=0
   for(let attempt=0;attempt<n*4&&have<n;attempt++){
     const a=rng()*TAU,r=rng()**.888
     const u=w*r*sin(a),v=d*r*cos(a)
     const x=mx+u*sx-v*sz,z=mz+u*sz+v*sx
     const list=rng()<.568?pref:pick([auburn,auburn,straw,yellow,ivy,straw,green])
     const id=pick(list)
     const scale=(.042+.069*rng()+.044*rng()**3)*(list===reed?1.671:list===green||list===yellow?.789:list===auburn||list===ivy?1.171:1.037)
     const angle=rng()<.333?tangent+1.612*(rng()-.5):TAU*rng()
     if(obstructed(x,z,scale*.689)||!space(x,z,scale*(id>=28?.359:.229)))continue
     const c=cos(angle),s=sin(angle)
     const wide=.701+.406*rng()
     const age=.06+.926*rng()
     const phase=.067+.862*rng()
     const sun=.681+.493*rng()
     const tint=list===auburn?[1.216+.71*rng(),1.048+.362*rng(),.984+.356*rng()]:
        list===straw?[1.057,.745+.262*rng(),.604+.217*rng()]:
        list===ivy?[1.062+.981*rng(),.834+.46*rng(),.714]:
        list===yellow?[1.04,.779+.26*rng(),.636]:[1.167,.939,.741]
     have++
     // Screen the mobile pots after choosing the windrow. Moving a
     // planter does not replace the remaining floor's leaf pattern.
     if(tubEdge(x,0,z,scale*.689))continue
     data.push(x-c*scale*.52,.00074,z-s*scale*.52,scale,
       -s,0,c,wide,c,0,s,age,...tint.map(v=>v*sun),-(16+id+phase))
   }
 }
 return new Float32Array(data)
}
