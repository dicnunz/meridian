import {launch} from './browser.js'
import {meet} from './productionStep.js'
import {createInterface} from 'node:readline'
const input=createInterface({input:process.stdin,terminal:false})
const lines=input[Symbol.asyncIterator]()
const app=await launch({root:'qa/works/tmp/practice',query:'still&look=intake&practice',width:832,height:468})
try{
 await app.ready()
 console.log('Practice ready')
 for await(const line of lines){
   if(!line.trim())continue
   if(line==='quit')break
   const opts=line.includes('{')?JSON.parse(line):{}
   try{await meet(app.page,opts)}catch(e){console.error(String(e),e.stack?.slice(0,590))}
 }
}finally{
 input.close()
 await app.finish()
}
