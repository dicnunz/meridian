import {writeFileSync} from 'node:fs'
import {relax} from './silk.js'
import {skid,rotor,packCase} from '../../src/works/dispatch.js'
const box=(x,y,z,w,h,d,form='box')=>({x,y,z,half:[w/2,h/2,d/2],form})
const {w,d,h}=packCase
const ground=box(0,-.2,0,10,.4,10)
const sets={
 cover:{
   nx:74,ny:49,w:2.911,h:1.977,yaw:.109,centre:[.088,1.46,-.218],
   turn:.016,grain:.023,nudge:.021,shrink:.95,flex:.109,pad:.014,passes:15,steps:246,
   objects:[box(0,skid.h*.5,0,skid.w,skid.h,skid.d),
      box(0,rotor.y,rotor.z,2*rotor.r,2*rotor.r,rotor.d,'barrel'),
      box(0,rotor.y,-.607,.723,.723,.139,'barrel'),
      box(0,rotor.y,-.683,.342,.342,.079,'barrel'),
      box(0,rotor.y,0,.19,.19,2.037,'barrel'),box(0,.256,0,.951,.194,1.307),
      box(0,.413,-.319,1.059,.326,.144),box(0,.413,.445,1.059,.326,.144),ground]
 },
 towel:{
   nx:36,ny:19,w:.626,h:.361,yaw:.14,centre:[.021,.074,.0],
   turn:.021,grain:.006,nudge:.003,shrink:.962,flex:.141,pad:.0087,passes:15,steps:138,
   objects:[box(.5525,-.038,0,1.108,.076,1.1),box(.116,-.162,0,.101,.161,1.1)],
   pins:[[.94,.68,[.273,.004,.066]],[.77,.11,[.165,.005,-.152]]]
 },
 blanket:{
   nx:41,ny:53,w:.873,h:1.131,centre:[-.241,0,0],yaw:.041,turn:.048,
   grain:.006,nudge:.009,shrink:.948,flex:.114,pad:.0082,passes:17,steps:244,
   initial(x,y,z,u,v){
     const r=.057
     const b=z-.124
     const d=Math.min(Math.abs(b),r*Math.PI*.5)
     const slant=.247
     const a=d/r*Math.sign(b)
     const hang=Math.abs(b)-d
     const q=b>0?.408:-.365
     return [x,.955+r*Math.cos(a)+y-.917*hang,
       .269+r*Math.sin(a)+hang*(q-slant)+.013*Math.sin(27*u+8*v)]
   },
   objects:[Object.assign(box(0,.707,.241,2.685,.476,.046),{pitch:.147}),
      box(0,.431,0,2.678,.044,.546),box(0,.64,.684,4,1.21,.476),ground]
 },
 sheet:{
   nx:63,ny:56,w:1.957,h:1.681,yaw:-.381,centre:[.381,h+.142,-.142],
   turn:.051,grain:.016,nudge:.011,shrink:.924,flex:.133,pad:.014,passes:16,steps:221,
   objects:[box(0,h*.5,0,w+.005,h+.003,d+.016),ground]
 }
}
const src=[]
for(let [key,pattern] of Object.entries(sets)){
 const {F,nx,ny,mean,peak}=relax(pattern)
 const bounds=[0,1,2].map(k=>{
   const a=F.filter((x,i)=>i%3===k)
   return [Math.min(...a),Math.max(...a)].map(x=>+x.toFixed(3))
 })
 const packed=Buffer.alloc(F.length*2)
 F.forEach((x,i)=>packed.writeInt16LE(Math.round(x*16000),i*2))
 console.log(key,nx*ny*2,'triangles',bounds,'strain',mean.toFixed(5),peak.toFixed(4))
 src.push('export const '+key+'=['+nx+','+ny+",'"+packed.toString('base64')+"']")
}
writeFileSync('src/works/folds.js','// Derived from the flat cut patterns with tools/works/drape.js\n'+src.join('\n')+'\n')
