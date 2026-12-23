// Nonblocking fences on groups of like draws in a packed studio.
// Measures GPU queue drainage, not a prediction of frame rate.
import {views} from './angles.js'
import {matchingView} from '../../lookouts/locations.js'
import {expose} from './frame.js'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'

export async function audit(page,o){
 const v=o.view||views.find(a=>a.slug===o.name)||matchingView(new URLSearchParams({look:o.name||'intake'}))
 assert(v)
 const scale=o.scale||1
 const {timings}=await expose(page,v,scale,o.passes||1)
 const log=await page.evaluate(async({v,scale})=>{
   const {renderer:r,scene,U,frame}=check
   const gl=r.getContext(),before=r.render,draw=r.renderBufferDirect
   const entries=[]
   const start=performance.now()
   let current=null
   const elapsed=()=>Math.round((performance.now()-start)*10)*.1
   let fences=[],item=null
   const close=()=>{
    if(!item)return
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(fence)fences.push([fence,item])
    item=null
   }
   r.render=function(s,c){
    close()
    const prev=current
    const t=this.getRenderTarget()
    const view=s===scene?U.mirroring.value?'lake':U.casting.value?'shade':'world':
     s.children.length>4?c.isOrthographicCamera?'plant-sun':'plant-water':'layer'
    current={view,target:t?[t.width,t.height]:['screen']}
    try{return before.call(this,s,c)}finally{close();current=prev}
   }
   r.renderBufferDirect=function(c,s,g,m,obj,group){
     const name=obj.name||obj.userData?.kind||g.name||'mat-'+m.id
     if(!item||item.mat!==m.id){
       close()
       item={...current,mat:m.id,f:m.fragmentShader?.length||0,name,calls:0,tri:0,begin:elapsed()}
       entries.push(item)
     }
     const n=this.info.render.triangles
     const res=draw.call(this,c,s,g,m,obj,group)
     item.calls++;item.tri+=this.info.render.triangles-n
     item.end=elapsed()
     return res
   }
   try{frame(performance.now(),undefined,v.time||3.731);close();gl.flush()}
   finally{r.render=before;r.renderBufferDirect=draw}
   const submitted=elapsed()
   let prev=0
   try{
    while(fences.length){
     const [ticket,q]=fences[0]
     if(gl.isContextLost()||elapsed()>160000)throw Error('GPU timeout')
     const state=gl.clientWaitSync(ticket,0,0)
     if(state===gl.WAIT_FAILED)throw Error('GPU sync failed')
     if(state===gl.TIMEOUT_EXPIRED){
       await new Promise(f=>setTimeout(f,3))
       continue
     }
     q.ready=elapsed()
     q.dt=Math.round((q.ready-prev)*10)*.1
     prev=q.ready
     gl.deleteSync(ticket)
     fences.shift()
    }
   }finally{for(let [ticket] of fences)gl.deleteSync(ticket)}
   return {ms:elapsed(),submitted,err:gl.getError(),entries}
 },{v,scale})
 assert.equal(log.err,0)
 const report={view:v.slug,scale,timings,...log,summary:[v.slug,scale,Math.round(log.submitted),Math.round(log.ms),log.entries.length]}
 if(o.out){
   assert(/^[\w-]+$/.test(o.out))
   const dir='qa/works/tmp/'+o.out
   mkdirSync(dir,{recursive:true})
   writeFileSync(dir+'/pipe-'+v.slug+'-'+scale+'.json',JSON.stringify(report,null,1))
 }
 return report
}
