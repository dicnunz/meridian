// Read Poly Haven CC0 model material banks with the supplied file checks.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const dir=process.env.NURSERY||'qa/works/tmp/flora'
fs.mkdirSync(dir,{recursive:true})
const get=(name,url,entry)=>{
 if(!url.startsWith('https://dl.polyhaven.org/file/ph-assets/')&&!url.startsWith('https://api.polyhaven.com/files/'))throw Error('Unexpected source')
 const file=dir+'/'+name
 const valid=a=>!entry||a.length===entry.size&&createHash('md5').update(a).digest('hex')===entry.md5
 if(fs.existsSync(file)&&valid(fs.readFileSync(file)))return file
 const bytes=execFileSync('curl',['-fsSL','--max-time','38','--retry','2','-A','MeridianSurfaceTool/1.0',url],{maxBuffer:48<<20})
 if(!valid(bytes))throw Error('Source changed '+url)
 fs.writeFileSync(file,bytes)
 return file
}
for(let key of process.argv.slice(2)){
 const [item,maps='Diffuse',size='2k']=key.split(':')
 if(!/^[A-Za-z0-9_]+$/.test(item))throw Error('Expected a model or texture')
 const sheet=JSON.parse(fs.readFileSync(get(item+'.json','https://api.polyhaven.com/files/'+item)))
 for(let map of maps.split(',')){
    const e=sheet[map]?.[size]?.jpg
    if(!e)throw Error('Missing '+map+' in '+item)
    const file=get(item+'-'+map+'-'+size+'.jpg',e.url,e)
    console.log(file,e.size)
 }
}
