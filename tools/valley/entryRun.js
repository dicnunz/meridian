// Run against the ordinary entrance with no world test interface.
// Observe submitted camera positions to measure real keyboard travel.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export function recordCamera(){
  const proto=WebGL2RenderingContext.prototype
  const location=proto.getUniformLocation,v3=proto.uniform3f
  const positions=window.__submittedCamera=[]
  const labels=new WeakSet()
  proto.getUniformLocation=function(p,name){
    const value=location.call(this,p,name)
    if(value&&name==='eye')labels.add(value)
    return value
  }
  proto.uniform3f=function(loc,x,y,z){
    const last=positions.at(-1)
    if(labels.has(loc)&&y>3&&Math.abs(x-39)<60&&Math.abs(z+25831)<62&&
      (!last||Math.hypot(x-last[1],y-last[2],z-last[3])>.001)){
      positions.push([Math.round(performance.now()),x,y,z,this.drawingBufferWidth,this.drawingBufferHeight])
    }
    return v3.call(this,loc,x,y,z)
  }
}

export async function entryRun(page,dir){
 const screenshot=async name=>page.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94,timeout:90000})
 const positions=()=>page.evaluate(()=>window.__submittedCamera)
 const before=await positions()
 assert(before.length)
 const first=before.at(-1)
 const start=performance.now()
 const stamp=()=>Math.round(performance.now()-start)
 assert.equal(await page.evaluate(()=>typeof window.check),'undefined')
 assert(await page.locator('#enter').isVisible())
 await screenshot('opening')
 await page.locator('#enter').click()
 await page.locator('#loading').waitFor({state:'hidden'})
 const enter=stamp()
 await screenshot('first')
 const go=stamp()
 try{
   await page.keyboard.down('w')
   await page.waitForFunction(z=>window.__submittedCamera.some(q=>q[3]<z-2.3),first[3],{timeout:170000})
 }finally{await page.keyboard.up('w')}
 const moved=stamp()
 await page.keyboard.press('f')
 await page.keyboard.down('d')
 try{
   await page.waitForFunction(x=>window.__submittedCamera.some(q=>q[1]>x+.73),first[1],{timeout:170000})
 }finally{await page.keyboard.up('d')}
 const hand=stamp()
 await screenshot('lamp')
 await page.keyboard.press('Escape')
 await page.locator('#pause').waitFor({state:'visible',timeout:60000})
 const pause=stamp()
 await screenshot('pause')
 const sound=page.locator('#sound')
 if(await sound.isVisible()){
   const value=await sound.getAttribute('aria-pressed')
   await sound.click()
   assert.notEqual(value,await sound.getAttribute('aria-pressed'))
   await sound.click()
   assert.equal(value,await sound.getAttribute('aria-pressed'))
 }
 await page.locator('#resume').click()
 await page.locator('#pause').waitFor({state:'hidden'})
 const resume=stamp()
 const log=await positions()
 const out={enter,go,moved,hand,pause,resume,first,last:log.at(-1),log}
 writeFileSync(dir+'/walk.json',JSON.stringify(out,null,1))
 console.log('entry',enter,moved-go,hand-moved,pause,resume,first,log.at(-1))
}
