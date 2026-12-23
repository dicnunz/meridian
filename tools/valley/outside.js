import {airValues,outsideEar,surroundings,turbulence} from '../../src/valley/audio/air.js'
import {C,setHeightMap,rng,wrap,raw} from '../../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const seed=rng(137991)
const ear={},p={}
setHeightMap(fs.readFileSync(process.argv[2]||'/tmp/heights'))
let land=0,wet=0,both=0,worst=0,low=0
const n=50000
const begin=performance.now()
for(let j=0;j<n;j++){
 ear.x=wrap(seed()*C)
 ear.z=seed()*99633-49816.5
 const surface=raw(ear.x,ear.z)
 ear.y=Math.max(1.69,surface+1.72)
 p.yaw=seed()*23.11
 p.v=seed()*42
 p.storm=seed()
 p.sheltered=seed()>.857
 const t=(j%5667)/17
 const a=surroundings(ear)
 const s=airValues(p,ear,a,t)
 const b=turbulence(ear.x+C,ear.z,t)
 worst=Math.max(worst,Math.abs(s.eddy-b.eddy),Math.abs(s.slow-b.slow))
 low=Math.max(low,s.low)
 assert([...Object.values(a),...Object.values(s)].every(Number.isFinite))
 assert(a.water>=-1e-7&&a.water<=1.00001&&a.grass>=0&&a.grass<=1.00001)
 assert(s.low>0&&s.rustle>=0&&s.surf>=0&&s.open>0)
 if(surface>35){assert.equal(a.water,0);land++}
 if(surface< -38){assert(a.water>.38);wet++}
 if(a.bank>.21)both++
}
const elapsed=performance.now()-begin
assert(worst<1e-9&&wet>8000&&land>8000)
let series=[]
for(let i=0;i<=300;i++){
 ear.x=39-14.426
 ear.z=-25831-13-.05*i
 ear.y=4.68
 p.sheltered=i<=238
 series.push(outsideEar(p,ear))
}
const step=series.slice(1).map((v,i)=>v-series[i])
assert(Math.max(...step)<.016&&Math.min(...step)>=0)
assert(series[0]<.12&&series.at(-1)===1)
console.log({n,land,wet,both,worst,low,elapsed,opening:Math.max(...step)})
