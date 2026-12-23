// A work coat, folded over the curved back of the clerk's chair.
// The small inset in the sleeve seam pulls the shoulder in at the crown,
// and the two front panels come to rest against the slatted seat.
import {writeFileSync} from 'node:fs'
import {relax} from './silk.js'
const {sin,cos,min,max,exp,abs,PI}=Math
const box=(x,y,z,w,h,d,pitch=0)=>({x,y,z,half:[w*.5,h*.5,d*.5],pitch})
const w=.538,h=1.322
const shoulders=[
   // Pins are on the inside of the coat at the top of the chair, high
   // enough for the twill to round the edge rather than pass through.
   ...[51,51,51,52,52,52,53].map((j,i)=>[(7+4*i)/38,j/92,[.05488*(i-3),.971,-.268]])
]
const options={
 nx:38,ny:92,w,h,centre:[-.008,0,0],
 turn:-.016,grain:.007,nudge:.015,shrink:.972,flex:.344,pad:.0115,
 passes:185,steps:202,pins:shoulders,
 initial(x,y,z,u,v){
   const r=.0589,b=z-.07-.092*u,d=min(abs(b),r*PI*.5),t=d/r*Math.sign(b)
   const down=max(0,abs(b)-d),floor=b>0?max(0,down-.436):0
   const slant=b>0?.221:.057
   const z0=-.251+r*sin(t)+down*slant+.814*floor
   const y0=.971+r*cos(t)-.962*down+.81*floor
   const bend=.0163*cos(48*u+2*v)+.0094*sin(97*u-v*7.7)
   return [x,y+y0,z0+bend*min(1,down*6.9)]
 },
 objects:[{...box(.003,.701,-.223,.364,.516,.059,-.149),round:.026},box(0,.422,.035,.434,.061,.469),
   box(.005,.292,-.164,.416,.246,.083,-.073)]
}
const settings=JSON.parse(process.env.FITTING||'{}')
Object.assign(options,settings)
const base=relax(options)
if(process.env.CUT)console.log('Peak',JSON.stringify(base.largest))
function compress({F,nx,ny,mean,peak},name){
 const span=[0,1,2].map(d=>{
   const a=F.filter((_,i)=>i%3===d)
   return [Math.min(...a),Math.max(...a)].map(x=>+x.toFixed(4))
 })
 const packed=Buffer.alloc(F.length*2)
 F.forEach((x,i)=>packed.writeInt16LE(Math.round(x*16000),i*2))
 console.log(name,nx*ny*2,'triangles',span,'strain',mean.toFixed(6),peak.toFixed(4))
 return 'export const '+name+'=['+nx+','+ny+",'"+packed.toString('base64')+"']"
}
const fields=[compress(base,'jacket')]
const {nx,ny,F}=base
if(process.env.CUT)for(let j=0;j<=ny;j+=2){
 let s=[]
 for(let i of [0,6,19,30,38]){
   const idx=3*(j*(nx+1)+i)
   s.push(Array.from(F.slice(idx,idx+3),x=>Math.round(1000*x)).join('/'))
 }
 console.log(j,s.join('    '))
}
writeFileSync(process.argv[2]||'src/works/pattern.js','// Compressed output from tools/works/tailor.js\n'+fields.join('\n')+'\n')
