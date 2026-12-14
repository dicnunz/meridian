// Unit test the release loader, independent of the browser preview.
import vm from 'node:vm'
import fs from 'node:fs'
import {createHash,webcrypto} from 'node:crypto'
import assert from 'node:assert/strict'
const {readFileSync:read}=fs
const html=read('dist/index.html','utf8')
const script=html.split('<script>').at(-1).split('</script>')[0]
const original=read(process.argv[2],'utf8').split('<script>').at(-1)
const [content,game]=original.split('const files=')[1].split(';(()=>{')
const expected={}
for(const pair of ('files='+content).split(';const ')) {
  const i=pair.indexOf('=')
  expected[pair.slice(0,i)]=JSON.parse(pair.slice(i+1))
}
class FileReader{
  readAsDataURL(blob){
    blob.arrayBuffer().then(b=>{
      this.result='data:application/octet-stream;base64,'+Buffer.from(b).toString('base64')
      this.onload()
    })
  }
}
const nodes={'download-again':{hidden:true},'loadmsg':{},'arrival-line':{style:{}}}
const retry=nodes['download-again'], status=nodes.loadmsg
let fail=true, complete, launched=false
const counts={},window={}
const result=new Promise(resolve=>complete=resolve)
const document={
  getElementById:k=>nodes[k],
  createElement:name=>({name}),
  body:{
   appendChild(s){
    const code=read('dist/'+s.src,'utf8')
    assert.equal('sha256-'+createHash('sha256').update(code).digest('base64'),s.integrity)
    assert(code.includes('(()=>{'+game.split('</script>')[0]))
    new vm.Script(code).runInNewContext({window})
    assert.equal(typeof window.startMeridian,'function')
    window.startMeridian=data=>{
      assert(!launched)
      launched=true
      for(const [key,val] of Object.entries(expected)){
        if(JSON.stringify(data[key])!==JSON.stringify(val))throw Error('Asset differs: '+key)
      }
      complete()
    }
    s.onload()
   }
  }
}
window.crypto=webcrypto
let failAt=null
const fetch=async path=>{
 counts[path]=(counts[path]||0)+1
 if(!failAt && Object.keys(counts).length===10)failAt=path
 if(path===failAt&&fail)return new Response('Temporary outage',{status:503})
 const bytes=read('dist/'+path)
 if(path===failAt&&counts[path]===4)bytes[0]^=1
 return new Response(bytes)
}
const timer=setTimeout(()=>{console.log(status.textContent);process.exit(2)},30000)
new vm.Script(script).runInNewContext({window,document,fetch,WebGL2RenderingContext:class{},crypto:webcrypto,AbortController,FileReader,Blob,console,setTimeout,clearTimeout})
while(retry.hidden)await new Promise(res=>setTimeout(res,60))
assert.equal(counts[failAt],3)
assert(!launched)
console.log(status.textContent)
fail=false
await retry.onclick()
await result
assert.equal(Object.keys(counts).length,24)
assert.equal(counts[failAt],5)
assert(Object.entries(counts).every(([key,n])=>key===failAt||n===1))
assert(retry.hidden)
console.log('Passed. Resumed a 503, rejected corrupt data and reproduced the game code and every original asset. All other chunks fetched exactly once.')
clearTimeout(timer)
