// Data source: Poly Haven, CC0. The selected source maps are used to
// bake GPU texture arrays, never requested by the player at runtime.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
const run = promisify(execFile)
const root='qa/works/maps/'
mkdirSync(root,{recursive:true})
const jobs=process.argv.slice(2)
const maps=(jobs[0]?.startsWith('+')?jobs.shift().slice(1):'Diffuse').split(',')
const id=/^[A-Za-z0-9_]+$/
async function get(path,url,verify) {
 if(existsSync(path)&&(!verify||verify(readFileSync(path))))return
 if(!url.startsWith('https://dl.polyhaven.org/file/ph-assets/Textures/')&&!url.startsWith('https://api.polyhaven.com/'))throw Error('unrecognised URL')
 const {stdout}=await run('curl',['-fsSL','--max-time','30','--retry','1','-A','MeridianSurfaceTool/1.0',url],{encoding:'buffer',maxBuffer:32*1024*1024})
 if(verify&&!verify(stdout))throw Error('Source validation failed for '+path)
 writeFileSync(path,stdout)
}
async function one(){
 while(jobs.length){
   const job=jobs.shift()
   const [name,res='1k']=job.split(':')
   if(!id.test(name)||!id.test(res))throw Error('invalid source id')
   const file=root+name+'.json'
   try{
    await get(file,'https://api.polyhaven.com/files/'+name)
    const list=JSON.parse(readFileSync(file))
    for(const m of maps){
      const map=list[m]?.[res]?.jpg
      if(!map){console.log('Missing',name,m);continue}
      await get(root+name+'_'+res+'_'+m+'.jpg',map.url,b=>b.length===map.size&&createHash('md5').update(b).digest('hex')===map.md5)
    }
    console.log('verified',job,maps.length)
   }catch(e){console.log('fetch failed',name,e.message.slice(-108));process.exitCode=1}
 }
}
await Promise.all(Array.from({length:3},one))
