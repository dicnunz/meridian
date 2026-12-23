// Real WebGL walk-through from the service aisle plus inspection
// distances from 0.55 to 3.8 m. Repeatable for each light condition.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {shoreline} from '../../src/works/bounds.js'
import {expose} from './frame.js'

const poses={
 boots:[-13.55,1.574,-.005,-1.57,-.073],vice:[-13.484,1.735,-6.378,-.926,-.097],
 cage:[-14.38,1.68,-10.92,-.944,.086],bench:[-14.13,1.729,-8.343,-1.714,-.106],
 spider:[-15.71,1.47,-4.929,-1.78,.013],board:[-15.447,1.67,-12.783,-1.706,.16],
 reverse:[-14.227,1.685,-14.455,-1.92,.272],supply:[-16.242,1.49,-1.575,-1.785,-.061],
 notes:[-16.771,1.53,-11.952,-1.502,.018],glass:[-16.304,1.456,-5.514,-1.99,.168],
 overhead:[-15.132,1.78,-10.214,-.52,.612],return:[-14.535,1.687,-18.207,-2.725,-.099],
}
export async function audit(page,o){
 const dir='qa/works/tmp/'+(o.out||'bench')
 mkdirSync(dir,{recursive:true})
 const results=[]
 for(const k of (o.views||['vice','board','boots','cage','bench','spider','reverse','supply','notes','glass','overhead','return'])){
   const [x,y,z,yaw,pitch]=poses[k]
   for(const phase of (o.light||['day','beam','night'])){
     const v={slug:k+'-'+phase,at:[shoreline.x+x,shoreline.z+z],y:shoreline.y+y,yaw,pitch,
       weather:0,hour:phase==='night'?22.852:16.11,fov:63,time:132.3,settings:{lamp:phase==='beam'}}
     const {image,...res}=await expose(page,v,1,o.n||1)
     assert(!res.errorsInShader&&!res.error&&!res.lost)
     writeFileSync(dir+'/'+v.slug+'.jpg',Buffer.from(image,'base64'))
     results.push(res)
     writeFileSync(dir+'/proof.json',JSON.stringify(results))
     console.log(v.slug,res.percentile[2],res.percentile[3],res.triangles)
   }
 }
 return {summary:{count:results.length,median:results.map(r=>r.percentile[2])},results}
}
