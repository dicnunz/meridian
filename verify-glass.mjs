// Test the same transfer scripts served by the site, independently of rendering.
// A command line argument adds a byte comparison with the signed offline release.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {Script} from 'node:vm'
import {createHash,webcrypto as crypto} from 'node:crypto'
const official='0de1a6b94d409240104cbf824698af464cec9f6788a28647496da0325dec8990'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const source=read('dist/index.html','utf8'),archive=read('dist/download/index.html','utf8')
const load=html=>html.split('<script>').at(-1).split('</script>')[0]
assert.equal(load(source),load(archive))
const script=new Script(load(source),{filename:'web-pack.js'})
const manifest=JSON.parse(load(source).split('const release = ')[1].split('\n')[0])
const assets=[manifest.code,manifest.head,...manifest.images,...manifest.parts]
for (const p of assets) {
  const buffer=read('dist'+p.path)
  assert.equal(buffer.byteLength,p.length)
  assert.equal(hash(buffer),p.sha)
}
const old=read('dist/first/index.html','utf8')
assert(old.includes('<base href="/">'))
assert.equal(hash(old.replace('<base href="/">','')),'ba0439be3687cbffb117c14d94b2de6fd6fa4ce10b9d8b6bbfc446b5e9cc79db')
for(const p of old.matchAll(/(?:asset-|habitat-)[a-f0-9]{20}\.(?:bin|js)/g)){
  const file=p[0]
  assert(file.includes(hash(read('dist/'+file)).slice(0,20)))
}
class FileReader{
 readAsDataURL(blob){blob.arrayBuffer().then(b=>{this.result='data:application/octet-stream;base64,'+Buffer.from(b).toString('base64');this.onload()})}
}
async function test(download,webgl=true){
 let ready,halt,received,launched=0,fail=!download,webglError=false,focused=false,refetched=false
 const complete=new Promise((resolve,reject)=>{ready=resolve;halt=reject})
 const calls=new Map(),bad=manifest.parts[5].path
 const fetch=async url=>{
  let n=(calls.get(url)||0)+1;calls.set(url,n)
  if(url===bad && fail) return new Response('temporary',{status:503})
  const data=read('dist'+url)
  if(url===bad && n===(download?1:4))data[63]^=255
  if(url===manifest.code.path&&download&&n===1)return new Response(data.subarray(0,2048))
  if(url===manifest.code.path&&n>1)refetched=true
  return new Response(data)
 }
 const file={focus(){focused=true}},retry={},status={},bar={style:{}}
 const els={'loadmsg':status,'network-line':bar,'download-again':retry}
 if(download)els['offline-file']=file
 const window={crypto,meridianArrival:{error(message){webglError=message;ready()}}}
 const scriptHost={getElementById:key=>els[key]||null,createElement:tag=>({tag}),body:{appendChild(s){
  try{
   assert.equal(s.tag,'script')
   const bytes=read('dist'+s.src)
   assert.equal('sha256-'+createHash('sha256').update(bytes).digest('base64'),s.integrity)
   const js=bytes.toString('utf8')
   new Script(js).runInNewContext({window})
   assert.equal(typeof window.startMeridian,'function')
   window.startMeridian=values=>{
    try{
     assert.equal(launched++,0)
     const sum=createHash('sha256')
     for(const [k,v] of Object.entries(values))sum.update('const '+k+'='+JSON.stringify(v)+';')
     ready(sum.digest('hex'))
    }catch(e){halt(e)}
   }
   s.onload()
  }catch(e){halt(e);s.onerror()}
 }}}
 const URL={createObjectURL(blob){received=blob;return 'blob:self'}}
 if(download)els['offline-tip']={}
 const messages=[]
 script.runInNewContext({AbortController,crypto,window,document:scriptHost,fetch,console:{warn:(...v)=>messages.push(v)},
  Blob,FileReader,TextDecoder,URL,setTimeout:(f,delay)=>setTimeout(f,delay<5000?20:delay),clearTimeout,...(webgl?{WebGL2RenderingContext:class{}}:{})})
 if(!webgl){await complete;assert.match(webglError,/WebGL/);assert.equal(calls.size,0);return}
 if(!download) {
   while(retry.hidden)await new Promise(r=>setTimeout(r,40))
   assert.match(status.textContent,/paused/)
   assert.equal(calls.get(bad),3);assert.equal(launched,0)
   fail=false
 }
 await retry.onclick()
 assert(retry.hidden,'Unexpected fallback '+status.textContent+JSON.stringify(messages))
 assert.equal(calls.get(bad),download?2:5)
 for(const {path} of manifest.parts)if(path!==bad)assert.equal(calls.get(path),1)
 assert.equal(bar.style.width,'100%')
 if(!download){
   const actual=await complete
   assert.equal(launched,1)
   assert.equal(window.startMeridian,undefined)
   console.log('Resumed HTTP 503, rejected damaged part, verified code SRI, initialized one instance with all assets.')
   return actual
 }
 assert(refetched)
 assert(focused)
 assert.equal(file.href,'blob:self')
 assert.equal(file.download,'Meridian.html')
 const bytes=Buffer.from(await received.arrayBuffer())
 assert.equal(hash(bytes),official)
 assert.equal(bytes.length,124650679)
 if(process.argv[2])assert(bytes.equals(read(process.argv[2])))
 const program=read('dist'+manifest.code.path).subarray(manifest.jsAt,manifest.jsAt+manifest.jsLength)
 assert(bytes.includes(program))
 const start=bytes.indexOf('const files='),end=bytes.indexOf('const WORKSHOP_SOURCE=')
 assert(start>0&&end>start)
 console.log('Recovered a truncated engine, checked offline file size, contents and SHA-256.',hash(bytes))
 return hash(bytes.subarray(start,end))
}
const timeout=setTimeout(()=>{console.log('Timed out');process.exit(1)},130000)
const final=await test(true)
await test(false,false)
assert.equal(await test(false),final)
clearTimeout(timeout)
console.log('Program, assets, offline file and WebGL fallback verified.')
