// Interrupt a jump against the paddock fence during ascent, coast,
// descent and after first contact. Return by either side, without help.
import assert from 'node:assert/strict'
export async function audit(page,opts){
 const result=await page.evaluate(({rates})=>{
   const {p,keys,move,landAt,blocked}=check
   const a=[]
   for(const hz of rates)for(let index=0;index<=32;index++){
     const released=index/32
     let opposite=index%2===1
     landAt(6.1,-25180,-.12,.115)
     Object.assign(p,{now:0,roadWater:0,snow:false})
     keys.clear()
     keys.add('KeyD')
     for(let t=0;t<hz*2;t++)move(1/hz)
     const x=p.x
     let trapped=0,minX=1e5,maxX=-1e5,support=0,peak=0,rest
     const initial=p.y
     keys.add('Space')
     for(let t=0;t<hz*4;t++){
       if(t<hz*2&&t/hz>=released)keys.delete('KeyD')
       if(t===1)keys.delete('Space')
       if(t===hz*2){
         rest=p.x
         if(!p.hiker.perched)opposite=p.x<9.52
         keys.add(opposite?'KeyA':'KeyD')
       }
       move(1/hz)
       if(blocked(p.x,p.y,p.z,.28))trapped++
       minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x)
       peak=Math.max(p.y-initial,peak)
       if(p.hiker.perched)support++
     }
     const exit=Math.abs(p.x-rest)
     a.push({hz,x,released,opposite,rest,exit,peak,minX,maxX,support,trapped})
     keys.clear()
   }
   return a
 },{rates:opts.rates||[20,24,30,45,60,90,144]})
 const bad=result.filter(q=>q.trapped||q.x>9.64||q.x<8||q.peak<.91)
 const stuck=result.filter(q=>q.exit<1)
 const support=result.filter(q=>q.support>0)
 if(opts.verify){assert.equal(bad.length,0);assert(stuck.length<1)}
 return {result,bad,stuck,summary:{count:result.length,bad:bad.length,stuck:stuck.length,perches:support.length}}
}
