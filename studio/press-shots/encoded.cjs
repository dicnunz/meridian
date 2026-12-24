const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const {createHash}=require('node:crypto')
const sharp=require('sharp')
const {temp,src,file}=require('./presentation.cjs')
sharp.cache(false);sharp.concurrency(1)
const hash=data=>createHash('sha256').update(data).digest('hex')
const source='427d7e99ad3ded819861372763152ad7b3d851c0ee6bf39a8ce7bd8597d90f0f'
const from=id=>JSON.parse(file(src+'/receipts/'+id.replace(/\.png$/,'')+'.json'))
const read=async data=>(await sharp(data).removeAlpha().raw().toBuffer({resolveWithObject:true})).data
function resolution(meta){
 assert.equal(meta.width,3840);assert.equal(meta.height,2160);assert.equal(meta.space,'srgb')
}
async function obtain(frame,requireSamples=true){
 const raw=fs.readFileSync(temp+'/'+frame.image)
 const d=from(frame.image)
 assert.equal(d.source,source)
 assert.equal(d.sha256,hash(raw))
 const report=d.report
 assert(!report.lost&&!report.error&&!report.errorsInShader&&report.w===3840&&report.h===2160)
 assert(!requireSamples||report.samples>=4)
 assert(report.first.every((x,i)=>Math.abs(x-report.eye[i])<1e-4))
 const meta=await sharp(raw).metadata()
 resolution(meta);assert.equal(meta.format,'png')
 return{raw,d}
}
async function encode(raw,frame,quality,moz=true){
 const description=(frame.title+' | '+frame.place+' | '+frame.alt).replace(/[’]/g,"'").replace(/[—–]/g,'-').normalize("NFD").replace(/[\u0300-\u036f]/g,'').replace(/[^\x00-\x7F]/g,'')
 const output=await sharp(raw).withIccProfile('srgb').withExif({IFD0:{ImageDescription:description,Software:'Meridian'}}).jpeg({mozjpeg:moz,quality,chromaSubsampling:'4:4:4',progressive:true,optimiseCoding:true,optimiseScans:true}).toBuffer()
 return output
}
function compare(a,b){
 assert.equal(a.length,b.length)
 let sq=0,sum=0,high=0,peak=0
 for(let i=0;i<a.length;i++){
  const x=Math.abs(b[i]-a[i]);sum+=x;sq+=x*x
  if(x>=10)high++
  if(x>peak)peak=x
 }
 return {psnr:+(10*Math.log10(65025*a.length/sq)).toFixed(2),mae:+(sum/a.length).toFixed(3),excess:+(100*high/a.length).toFixed(4),peak}
}
async function score(raw,data){
 const meta=await sharp(data).metadata()
 resolution(meta);assert.equal(meta.format,'jpeg');assert.equal(meta.isProgressive,true);assert.equal(meta.chromaSubsampling,'4:4:4')
 assert.equal(meta.hasProfile,true);assert.equal(meta.channels,3);assert.equal(meta.hasAlpha,false)
 return compare(await read(raw),await read(data))
}
async function final(frame,root,options={}){
 const {maximum=4900000,start=97,moz=false}=options
 const {raw,d}=await obtain(frame,options.requireSamples??true)
 let q=start,out
 for(;q>=87;q--){
  out=await encode(raw,frame,q,moz)
  if(out.length<=maximum)break
 }
 assert(q>86)
 const metrics=await score(raw,out)
 const receipt={image:frame.image,sha256:hash(out),sourceHash:d.source,pngHash:d.sha256,quality:q,bytes:out.length,...metrics}
 fs.writeFileSync(path.join(root,frame.name),out)
 console.log(frame.name,q,out.length,metrics.psnr,metrics.mae)
 return receipt
}
module.exports={hash,from,obtain,encode,score,final}
if(require.main===module){
 (async()=>{
  const image=process.argv[2]||'Proof/intake.png'
  const frame={image,title:'Trial image',place:'Haven Water and Power',alt:'Sunlight falls across a row of steam engines.'}
  const {raw}=await obtain(frame,false)
  for(const moz of [false,true])for(const q of [94,96]){
   const start=Date.now(),data=await encode(raw,frame,q,moz)
   console.log('encode',q,moz,data.length,Date.now()-start,await score(raw,data))
  }
 })().catch(e=>{console.error(e.stack);process.exitCode=1})
}
