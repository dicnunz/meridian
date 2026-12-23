import {factoryWay,sidingLift} from '../../src/works/approach.js'
import {shoreline,loft} from '../../src/works/bounds.js'
import {annex} from '../../src/works/walkways.js'
// Issue actual forward/backward and run controls to the game. Only the
// starting point and desired aim are set. The runtime must advance every
// position and elevation, colliding with the whole habitat as usual.
const lap=[[4.62,19.886],[4.592,0],[-15.719,0],[-15.721,9.1,loft/2],
 [-15.719,14.412,loft],[-9.102,14.406,loft],[-9.124,-14.41,loft],
 [annex.north,-14.41,loft],[annex.north,-8.946,loft/2],[annex.north,0],
 [4.487,.006],[4.619,19.886]]
const desk=[[4.161,21.66],[-12.943,21.637],[annex.office,16.924],
 [-13.362,14.667],[-13.366,-19.816],[-14.437,-21.65],[-14.411,-27.27],
 [4.762,-27.9],[4.73,-21.61],[4.691,21.66]]
const terrace=[[-15.721,1.14],[-15.719,14.413,loft],[-13.328,14.48,loft],
 [-13.411,3.82,loft],[-15.71,3.862,loft],[-15.71,-14.451,loft],[annex.north,-14.425,loft],[annex.north,-1.447]]
const receiving=[[4.629,25.097],[3.922,29.739],[-1.168,33.64],[-12.28,33.569],[-13.448,28.421],
 [-15.699,28.479],[-15.712,32.663],[-13.578,32.735],[-13.573,38.018],[-13.58,40.213]]
const apron=[[-19.552,25.87],[-19.569,36.978],[-17.682,37.538],[-6.016,37.589],
 [-1.246,32.676],[1.639,32.699],[2.602,38.791],[7.352,38.572],[7.398,31.041],
 [12.498,31.384],[12.372,24.503],[12.621,19.484]]
const approach=[]
for(let j=4;j<=88;j+=4){
 const a=factoryWay[j],x=a.x-.665*a.v,z=a.z+.665*a.u
 approach.push([x-shoreline.x,z-shoreline.z,{lift:sidingLift(x,z)}])
}
approach.push([4.77,39.719],[4.779,32.947],[4.74,25.085],[4.679,19.246])
export const marches={lap,desk,terrace,receiving,apron,approach}
export async function walkTest(page,fast=false,profiles=null,walks=marches){
 const data=await page.evaluate(({shoreline:S,walks,fast,profiles})=>{
   const {p,keys,landAt,move,blocked}=check
   const results=[]
   const pt=()=>[p.x-S.x,p.z-S.z,p.y-S.y-1.72]
   const round=v=>v.map(a=>+a.toFixed(4))
   const travel=(id,route,dt,boost,back)=>{
     const [x,z]=route[0]
     keys.clear()
     landAt(x+S.x,z+S.z,0,0)
     let frames=0,path=0,grounded=0,highest=0,change=0,delta=0,log=[],ok=true
     const t0=performance.now()
     for(let j=1;j<route.length&&ok;j++){
       const [x,z,level=0]=route[j]
       const y=typeof level==='object'?check.ground(x+S.x,z+S.z)+level.lift-S.y:level
       const start=pt()
       const distance=()=>Math.hypot(p.x-x-S.x,p.z-z-S.z)
       const limit=distance()/1.21+3
       let oldD=distance(),idle=0
       const k=back?'KeyS':'KeyW'
       keys.add(k)
       if(boost)keys.add('ShiftLeft')
       for(let i=0;i<limit/dt;i++){
          const a=pt()
          const d=distance()
          if(d<.155)break
          if(d<1.125)keys.delete('ShiftLeft')
          p.yaw=Math.atan2(x-a[0],a[1]-z)+(back?Math.PI:0)
          move(dt);frames++
          const b=pt()
          const dist=distance()
          idle=dist>=oldD-.00001?idle+dt:0
          path+=Math.hypot(b[0]-a[0],b[1]-a[1])
          highest=Math.max(highest,b[2])
          change=Math.max(change,Math.abs(b[2]-a[2]))
          delta=Math.max(delta,Math.abs(b[2]+p.bob-(a[2]+(p.lastBobQA||0))))
          p.lastBobQA=p.bob
          if(p.vy===0)grounded++
          oldD=dist
          if(idle>.472||p.wet||!b.every(Number.isFinite))break
       }
       ok=distance()<.175&&Math.abs(pt()[2]-y)<.101
       if(!ok){
         const a=pt()
         const dx=x-a[0],dz=z-a[1],d=Math.hypot(dx,dz)
         log.push({goal:[x,z,y],at:round(a),from:round(start),wet:p.wet,mode:p.mode,
           blocked:blocked(p.x+.05*dx/d,p.y,p.z+.05*dz/d)})
       }
     }
     delete p.lastBobQA
     keys.clear()
     const elapsed=performance.now()-t0
     return {id,ok,frames,path:+path.toFixed(3),highest:+highest.toFixed(4),change:+change.toFixed(4),
       delta:+delta.toFixed(4),grounded,ms:+elapsed.toFixed(2),log}
   }
   for(const [name,route] of Object.entries(walks)){
     for(const [dt,boost,back,order] of (profiles|| (fast?[[1/60,0,0,0]]:[
       [1/60,0,0,0],[1/60,0,1,1],[1/35,1,0,1],[1/90,1,0,0],[1/24,0,0,0],[1/144,0,0,1]]))){
       results.push(travel(name+'-'+Math.round(1/dt)+(boost?'-run':'')+(back?'-back':'')+(order?'-return':''),
         order?[...route].reverse():route,dt,boost,back))
     }
   }
   return results
 },{shoreline,walks,fast,profiles})
 const failures=data.filter(x=>!x.ok)
 console.log('walk',data.length-failures.length,'of',data.length,'frames',data.reduce((v,c)=>v+c.frames,0))
 if(failures.length)console.log(JSON.stringify(failures.slice(0,4)))
 return data
}
