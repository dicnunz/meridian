// A frozen small time step exposes single-pixel glints which don't
// survive motion. Compare the same strip of the lake across the run.
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {matchingView} from '../../lookouts/locations.js'
const position={at:[24.15104,-25861.86093],y:4.68,yaw:.57489,pitch:.28604,
    hour:16.11,time:33.681,weather:0,fov:63}
const poses={
 clear:{},flat:{pitch:-.159,yaw:.276},below:{pitch:-.563,yaw:-.117},
 path:{at:[24.207,-25860.905],pitch:.027,yaw:.315},
 gold:{hour:17.79,pitch:-.08},tide:{weather:2,pitch:-.181},
 rain:{weather:3,pitch:-.36},night:{hour:20.482,pitch:-.104},
 lake:{...matchingView(new URLSearchParams('look=buoy')),y:1.07,pitch:-.138},
 bridge:{yaw:-1.16,pitch:-.15},sun:{hour:15.34,pitch:.039,yaw:.712},
}
export async function audit(page,o){
 const folder=o.out||'tide'
 assert(/^[\w-]+$/.test(folder))
 const dir='qa/works/tmp/'+folder
 mkdirSync(dir,{recursive:true})
 const report=[]
 for(let key of o.poses||['clear','flat','below','gold','rain','lake']){
   assert(key in poses||key in (o.custom||{}))
   const set={...position,...poses[key],...o.custom?.[key]}
   const frames=(o.follow||['clear','flat','below']).includes(key)?o.frames||3:1
   const rows=await page.evaluate(({v,n,scale,cold})=>{
     const {stand,p,settings,renderer:r,frame,U}=check
     const cv=r.domElement,gl=r.getContext()
     const had=U.motionHistory.value
     if(cold)U.motionHistory.value=false
     stand(v)
     Object.assign(settings,{scale,cycle:0,fov:v.fov,lamp:false})
     let prev
     const result=[]
     try{
       for(let i=-1;i<n;i++){
          const t=v.time+i/30,at=performance.now()
          frame(at,undefined,t)
          const {width:w,height:h}=cv
          const buf=new Uint8Array(4*w*h)
          gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf)
          const ms=Math.round(performance.now()-at)
          if(gl.getError()||gl.isContextLost()||r.info.programs.some(p=>p.diagnostics&&!p.diagnostics.runnable))
             throw Error('WebGL failure '+i)
          if(i>=0){
             const hist=new Uint32Array(256),delta=new Uint32Array(256)
             let count=0,span=0,squares=0,outliers=0,peaks=0
             for(let y=Math.ceil(h*.026);y<h*.179;y++){
                for(let x=Math.floor(.203*w);x<.748*w;x++){
                   const k=4*(w*y+x)
                   const l=(buf[k]+2*buf[k+1]+buf[k+2]+2)>>2
                   const d=Math.abs(l-((prev[k]+2*prev[k+1]+prev[k+2]+2)>>2))
                   hist[l]++;delta[d]++;count++
                   span+=d;squares+=d*d
                   if(d>35)outliers++
                   if(l>=248)peaks++
                }
             }
             const pick=(table,f)=>{
               let mark=count*f
               for(let j=0;j<256;j++)if((mark-=table[j])<=0)return j
             }
             const band=[.025,.1,.5,.9,.975,.998].map(f=>pick(hist,f))
             result.push({i,time:t,ms,width:w,height:h,band,count,mode:p.mode,eye:U.eye.value.toArray(),
                real:U.reflectance.value,fast:U.fast.value,weather:settings.weather,
                diff:+(span/count).toFixed(2),rms:+Math.sqrt(squares/count).toFixed(2),
                p99:pick(delta,.99),outliers,peaks,
                image:cv.toDataURL('image/jpeg',.986).split(',')[1]})
          }
          prev=buf
       }
     }finally{U.motionHistory.value=had}
     return result
   },{v:set,n:frames,scale:o.scale||1,cold:o.cold!==false})
   for(const item of rows){
     writeFileSync(dir+'/'+key+item.i+'.jpg',Buffer.from(item.image,'base64'))
     delete item.image
     report.push({key,...item})
   }
   console.log(key,rows[0].band.join('/'),rows.map(v=>v.rms).join(' '),rows[0].ms)
   writeFileSync(dir+'/report.json',JSON.stringify(report,null,1))
 }
 return {report,summary:{folder,count:report.length}}
}
