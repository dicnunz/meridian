// Apply held controls using the production integration path. Only the
// initial pose changes. Compare identical journeys at five input rates.
import assert from 'node:assert/strict'
import { shoreline as S } from '../../src/works/bounds.js'
export async function audit(page, opts={}) {
 const data=await page.evaluate(({S})=>{
   const {p,keys,move,landAt}=check
   const round=v=>+v.toFixed(6)
   const rows=[]
   const taps={code:'KeyC',key:'c',cancelable:true,bubbles:true}
   const bend=()=>{
     window.dispatchEvent(new KeyboardEvent('keydown',taps))
     window.dispatchEvent(new KeyboardEvent('keyup',taps))
   }
   const rates=[24,30,60,90,144]
   for(const hz of rates){
     for(const action of ['walk','run','stop','reverse','jump','spring','fold','gate','back','sprint','slow']){
       const gate=action==='gate'
       const x=gate?4.731:4.653,z=gate?21.68:13.11
       keys.clear()
       landAt(S.x+x,S.z+z,gate?Math.PI:0,0)
       p.now=54
       Object.assign(p,{sheltered:true,roadWater:0,snow:false,rainLevel:0})
       let vertical=0,bob=0,peak=0,previous=0,a=0,brake=0,lastSpeed=0
       let range=0,spring=0,pre=0,held=0,fold=0,low=0,contacts=[],flights=[],stop=0
       const n=hz*5,t0=performance.now()
       const started=p.impact||0
       const input=(k,v)=>v?keys.add(k):keys.delete(k)
       for(let j=0;j<n;j++){
          let t=j/hz
          if(action==='fold'&&(j===hz/2||j===hz*3))bend()
          const walk=action==='gate'||action==='sprint'||action==='walk'||action==='run'||action==='slow'
          input('KeyW',walk?t<3:action==='fold'?t>1&&t<2:action==='stop'||action==='reverse'?t<2:action==='spring'?t<1.5:false)
          input('KeyS',action==='reverse'?t>=2&&t<4:action==='back'?t<3:false)
          input('ShiftLeft',(action==='sprint'||action==='run'||action==='stop')&&t<2.5)
          input('ControlLeft',action==='slow')
          input('Space',action==='jump'?t>=.5&&t<4:action==='spring'?t>=1&&t<1.25:false)
          const was=p.vy
          const before=p.impact
          move(1/hz)
          if(was<=0&&p.vy>0)flights.push(round(t))
          if(was<0&&p.vy===0)spring=round(t)
          if(before!==p.impact&&p.contactStep?.serial===p.impact){
             const e=p.contactStep
             contacts.push([round(t),round(e.speed),e.side,e.groundType,!!e.landing])
          }
          const v=Math.hypot(p.vx,p.vz)
          const d=Math.hypot(p.z-S.z-z,p.x-S.x-x)
          if(j===2*hz-1)pre=d
          if(j===2*hz-1)held=round(p.v)
          const y=p.y-S.y-1.72
          if(t<1.5)low=Math.min(low,p.bob+y)
          if(t>=2&&v<.01&&stop===0)stop=t-2
          if(t>=2)brake=Math.max(brake,(lastSpeed-v)*hz)
          a=Math.max(a,(v-lastSpeed)*hz)
          lastSpeed=v
          vertical=Math.max(y,vertical)
          fold=Math.max(fold,p.hiker?.fold||0)
          bob=Math.max(bob,Math.abs(p.bob))
          peak=Math.max(peak,v)
          previous=Math.max(previous,d)
          range=Math.abs(d-pre)
       }
       const s=p.hiker
       rows.push({hz,action,range:round(range),x:round(p.x-S.x),z:round(p.z-S.z),
         d:round(previous),vertical:round(vertical),bob:round(bob),low:round(low),fold:round(fold),c:round(s?.fold||0),
         steps:(p.impact||0)-started,contacts,flights,spring,peak:round(peak),held,
         a:round(a),brake:round(brake),stop:round(stop),ms:round(performance.now()-t0)})
     }
   }
   keys.clear()
   return rows
 },{S})
 const rows=k=>data.filter(o=>o.action===k)
 const span=(name,key)=>{const v=rows(name).map(o=>o[key]);return [Math.min(...v),Math.max(...v)]}
 const summary={count:data.length,walk:span('walk','d'),run:span('run','d'),back:span('back','d'),
   stop:span('stop','range'),jump:span('jump','vertical'),fold:span('fold','fold'),landings:rows('jump').map(q=>q.contacts.length)}
 if(opts.verify){
    for(let k of ['walk','run','back','stop','slow']){
      const [a,b]=span(k,'d');assert(b-a<.051,k+' '+a+' '+b)
    }
    for(let o of rows('jump')){
      assert(o.flights.length===1)
      assert.equal(o.contacts.length,1)
      assert(o.contacts[0][4])
      assert(o.bob>.046)
    }
    assert(rows('fold').every(o=>o.fold>.999&&o.c<.001&&o.low<-.48))
    assert(rows('stop').every(o=>o.range<1.42&&o.range>1.03))
 }
 return {summary,data}
}
