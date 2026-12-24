import {launch} from '../../tools/valley/browser.js'
import {createInterface} from 'node:readline'
import {mkdirSync,appendFileSync} from 'node:fs'
const stream=createInterface({input:process.stdin,terminal:false})[Symbol.asyncIterator]()
const clock=()=>new Date().toISOString().slice(11,19)
const app=await launch({width:960,height:540,query:('still&look='+(process.env.SHOT_START||"intake")+"&prime"),instrument:true})
console.log('Capturing',clock(),app.hash)
let i=0
try{
 app.page.setDefaultTimeout(550000)
 const loaded=await app.ready()
 console.log('Online',clock(),loaded)
 for await(const input of stream){
   if(!input.trim())continue
   if(input==='exit')break
   const begin=Date.now()
   try{
    const {shoot}=await import('./shootViews.mjs?v='+ (++i))
    await shoot(app,input.trim())
    console.log('Finished',clock(),input,Math.round((Date.now()-begin)/1000)+'s')
   }catch(err){ console.log('PROBLEM',clock(),err.stack?.slice(0,1200)) }
 }
}finally{console.log(app.warnings.slice(-2)); await app.finish();process.stdin.unref()}
