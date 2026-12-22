// Capture in the browser first so this test never assumes the native
// placement tool reproduces the actual animated positions exactly.
import {execFileSync} from 'node:child_process'
import {openSync,closeSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const dir='qa/works/tmp/flora'
const source='tools/works/nursery/'
mkdirSync(dir,{recursive:true})
const raw=process.argv.includes('--raw')
const capture=[source+'canopy.mjs','--contacts',raw?'--raw':'--strict']
execFileSync(process.execPath,capture,{stdio:'inherit'})
const include=process.env.EMBREE_INCLUDE||'/tmp/meridian-embree/usr/include'
const target=dir+'/contacts'
execFileSync(process.env.CXX||'g++',['-O3','-Wall','-Wextra','-std=c++20','-I'+include,
 '-fopenmp',source+'contacts.cpp','-l:libembree4.so.4','-o',target],{stdio:'inherit'})
const input=openSync(dir+'/contacts.raw','r')
try{
 const text=execFileSync(target,raw?[]:['plant'],{stdio:[input,'pipe','inherit'],encoding:'utf8',
   env:{...process.env,OMP_NUM_THREADS:'4'}})
 console.log(text.trim())
 const lines=text.trim().split('\n')
 assert.equal(lines.length,2)
 for(const line of lines){
    if(raw)continue
    assert.match(line,/flowers 0 vessels 0 crowns 0$/)
    const count=Number(line.split(' ')[1])
    assert(count>=(line.startsWith('crown ')?477:6534))
 }
}finally{closeSync(input)}
