// Deterministic wetting, dry-down, collision and address checks.
import {Runnels} from '../../src/valley/runnels.js'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const n=1024
const image=k=>new Uint8Array(k*k)
const sha=f=>createHash('sha256').update(f).digest('hex').slice(0,16)
function close(a,b,limit=1e-7){assert(Math.abs(a-b)<=limit,[a,b,limit].join())}
const line=new Runnels(3351)
for(let k=0;k<4;k++){
  line.reset(0,312409.215)
  const x=k<2?.52:1023.38,y=(k&1)?.61:1023.31,u=(x+1023)%1024,v=(y+1023)%1024
  line.add(x,y,1.835,0,0)
  line.add(u,v,1.897,0,0)
  const b=line.budget()
  line.step(0)
  assert(line.merges===1)
  close(line.budget().liquid+line.budget().drained,b.input)
  const map=line.paint(image(n))
  for(let i of [0,n-1,n*n-n,n*n-1])assert(map[i]>4)
}
line.reset(0,1.537)
line.add(777.2,447.7,2.3,3.4,78)
line.add(778.3,445.6,1.7,-12,135)
const share=(1.7**3)/(2.3**3+1.7**3)
line.merge(0,1)
close(line.x[0],777.2+1.1*share)
close(line.vy[0],78+57*share)
close(line.vx[0],3.4-15.4*share)
close(line.r[0]**3,2.3**3+1.7**3)
// The centre sweeps past a tiny bead between two tests, both of
// whose endpoints are too far for an end-only test.
line.reset(0,19431.1)
line.add(812.63,1.62,3.6,0,561)
line.add(812.75,1021.846,.635,0,0)
line.hold[0]=2.237
line.step(.0)
assert(line.merges===1)
line.reset(0)
const hi=image(1024),low=image(512)
const rows=[]
let moving=0,load=0,spill=0,threads=0,replay=0
const r=new Runnels()
const again=new Runnels()
r.reset(.76,36391.854);again.reset(.76,36391.854)
let total=0
for(let i=0;i<14100;i++){
   const wet=i<4200?1:i<6400?.64+.22*Math.cos(i*.013):i<9000?1:0
   r.step(wet);again.step(wet)
   const b=r.budget()
   total++
   assert(b.error<.000003)
   assert(!b.rejected)
   moving=Math.max(moving,b.moving);load=Math.max(load,b.count);spill=Math.max(spill,b.error);threads=Math.max(threads,b.track)
   if(i%300===0){
      for(let j=0;j<r.count;j++){
         assert(r.x[j]>=0&&r.x[j]<1024&&r.y[j]>=0&&r.y[j]<1024)
         if(r.mass[j])close(r.r[j]**3,r.mass[j],1e-7)
         assert(r.vy[j]<=561)
      }
   }
   if(i%4===0)r.paint(hi)
   if(i%19===0)again.paint(low)
   if(![0,41,169,724,1488,2811,4133,6021,8491,9722,12128,14099].includes(i))continue
   assert.deepEqual(b,again.budget())
   const m=r.paint(hi),h=sha(m)
   assert.equal(sha(r.paint(hi)),h)
   const l=again.paint(low)
   const n=sha(l)
   assert.equal(sha(again.paint(low)),n)
   const rep=again.paint(image(1024))
   for(let j=0;j<m.length;j++)if(m[j]!==rep[j])replay++
   const sample=f=>{
     let large=0,filled=0,total=0,max=0
     for(let x of f){
        if(x>4)filled++;if(x>70)large++;total+=x;max=Math.max(x,max)
     }
     return [+(filled/f.length).toFixed(4),+(large/f.length).toFixed(4),+(total/f.length).toFixed(5),max]
   }
   const [wetness,big,integral,peak]=sample(m)
   const [coarse,_,area]=sample(l)
   if(i<9200){
     assert(big>.0002&&big<.061)
     assert(wetness>.004&&wetness<.16)
     assert(coarse>.004&&coarse<.25)
     assert(area>integral*.85&&area<integral*2.14)
   }
   rows.push({i,count:b.count,active:b.moving,wetness,coarse,peak,integral,area,hash:h,small:n,replay})
}
console.table(rows)
console.log({total,moving,load,spill,threads,replay,final:r.budget()})
assert.equal(replay,0)
assert(!r.count&&!r.budget().track)
assert(!r.paint(hi).some(Boolean))
assert(moving>70&&load>5400&&threads<23500&&r.impacts>41200&&r.merges>13000)
