// Package a local download. No access to any remote service.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const sharp=require('sharp')
const {contact}=require('./contact.cjs')
const {temp,src,manifest,gallery}=require('./presentation.cjs')
const {final,hash,from}=require('./encoded.cjs')
const out=path.resolve(temp,'delivery')
const pack=path.join(out,'Meridian Screenshots'),evidence=path.join(temp,'checks','records')
const zip=path.join(out,'Meridian-Screenshots-4K.zip')
const small='Meridian-Gallery.html', contactName='Meridian-Screenshots.jpg'
const source='427d7e99ad3ded819861372763152ad7b3d851c0ee6bf39a8ce7bd8597d90f0f'
for(const d of [pack,evidence])fs.mkdirSync(d,{recursive:true})
const DATA=manifest(process.env.SET||'final')
const names=new Set(DATA.map(e=>e.name)),pics=new Set(DATA.map(e=>e.image))
assert.equal(names.size,DATA.length)
assert.equal(pics.size,DATA.length)
for(let {name,title,place,alt} of DATA){
 assert(title.length<36&&place.length<40&&alt.length>20&&alt.length<215)
 assert.match(name,/^Meridian_[0-9]{2}_[A-Za-z0-9_]+\.jpg$/)
}
const outputs=[zip,path.join(out,small),path.join(out,contactName)]
function stat(file){return fs.statSync(file).size}
function exactList(){
 const expected=Array.from(names).concat(['index.html'])
 assert.deepEqual(fs.readdirSync(pack).sort(),expected.sort())
 return expected
}
async function encodeFiles(){
 const report=[]
 for(let [index,frame] of DATA.entries()){
  const find=path.join(temp,frame.image)
  if(!fs.existsSync(find)&&process.env.PARTIAL)continue
  const jpeg=path.join(pack,frame.name), footprint=path.join(evidence,frame.name+'.json')
  let raw=from(frame.image)
  const recipe={frame,original:raw.sha256,start:97,limit:4880000}
  let entry=fs.existsSync(footprint)?JSON.parse(fs.readFileSync(footprint,'utf8')):null
  if(!entry || !fs.existsSync(jpeg)||JSON.stringify(recipe)!==JSON.stringify(entry.recipe)||hash(fs.readFileSync(jpeg))!==entry.sha256){
   if(process.env.TEST_ONLY)throw Error('invalid '+frame.name)
   const log=await final(frame,pack,{maximum:recipe.limit,start:recipe.start,moz:false})
   entry={...log,samples:raw.report.samples,recipe}
   fs.writeFileSync(footprint,JSON.stringify(entry))
  }
  assert.equal(entry.sourceHash,source)
  assert(entry.bytes<=recipe.limit&&entry.psnr>35)
  report.push(entry)
 }
 const len=report.reduce((a,b)=>a+b.bytes,0)
 console.log('JPEG files check',report.length,'of',DATA.length,'bytes',len,'minPSNR',Math.min(...report.map(a=>a.psnr)))
 if(report.length===DATA.length)fs.writeFileSync(path.join(temp,'checks','imageReport.json'),JSON.stringify(report,null,2))
 return report
}
async function assemble(){
 console.log('Assembling',pack)
 const report=await encodeFiles()
 if(report.length!==DATA.length)return
 await gallery(pack,DATA,3840,false)
 await gallery(out,DATA,1920,true,small)
 await contact(pack,DATA,path.join(out,contactName))
 await archiveFiles()
}
async function archiveFiles(){
 const expected=exactList()
 if(fs.existsSync(zip))fs.unlinkSync(zip)
 execFileSync('/usr/bin/zip',['-9','-X','-q',zip,...expected.map(s=>'Meridian Screenshots/'+s)],{cwd:out})
 await verifyZip(zip)
}
async function verifyZip(archive){
 const expected=exactList()
 const entries=execFileSync('unzip',['-Z1',archive]).toString().trim().split('\n')
 assert.deepEqual(entries.sort(),expected.map(f=>'Meridian Screenshots/'+f).sort())
 execFileSync('unzip',['-tqq',archive])
 const all=[]
 for(let name of expected) {
  const data=execFileSync('unzip',['-p',archive,'Meridian Screenshots/'+name],{maxBuffer:10000000})
  const reference=fs.readFileSync(path.join(pack,name))
  assert.equal(hash(data),hash(reference))
  if(!name.endsWith('.jpg'))continue
  const r=await sharp(data).metadata()
  assert.equal(r.width,3840);assert.equal(r.height,2160);assert.equal(r.space,'srgb')
  assert.equal(r.chromaSubsampling,'4:4:4');assert(r.hasProfile&&r.isProgressive)
  const {data:small0,info}=await sharp(data).resize(160,90).raw().toBuffer({resolveWithObject:true})
  assert.equal(info.channels,3)
  let mean=0,v=0
  for(let k=0;k<small0.length;k++){const c=small0[k];mean+=c;v+=c*c}
  mean/=small0.length;v=Math.sqrt(v/small0.length-mean*mean)
  assert(mean>14&&mean<236&&v>14)
  // Check for repeated or near-identical images in the release set.
  for(let ref of all){
   let dist=0
   for(let k=0;k<small0.length;k++)dist+=Math.abs(ref[k]-small0[k])
   assert(dist/small0.length>9)
  }
  all.push(small0)
 }
 assert.equal(all.length,DATA.length)
 const root=path.dirname(archive)
 for(let name of outputs){let p=path.join(root,path.basename(name));console.log(path.basename(name),stat(p))}
 const html=fs.readFileSync(path.join(root,small),'utf8')
 for(const markup of [html,fs.readFileSync(path.join(pack,'index.html'),'utf8')]){
  const clean=markup.replace(/data:image\/[A-Za-z0-9+]+;base64,[a-zA-Z0-9+/=]+/g,'[image]')
  assert(!clean.includes('__SHOTS__')&&!clean.includes(process.cwd())&&!clean.includes('qa/'))
  assert(!clean.includes('file:')&&!clean.includes('127.0.0.1'))
 }
 let desc=JSON.parse(html.match(/const shots=(\[.*\]);\r?\n/)[1])
 assert.equal(desc.length,DATA.length)
 for(let [i,it] of desc.entries()){
  assert.equal(it.title,DATA[i].title)
  assert(it.name.includes('1080p'))
  const m=await sharp(Buffer.from(it.src.split(',')[1],'base64')).metadata()
  assert.equal(m.width,1920);assert.equal(m.height,1080)
 }
 console.log('Integrity OK')
}
let command=process.argv[2]||'encode'
const invoke=command==='preview'?assemble:command==='zip'?archiveFiles:command==='verify'?()=>verifyZip(zip):encodeFiles
invoke().catch(e=>{console.error(e.stack);process.exitCode=1})
