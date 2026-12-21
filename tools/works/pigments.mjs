// Inputs are the CC0 scans verified by source.mjs. Use a common layout
// for three independently compressed images. At runtime, roughness is
// unpacked to alpha. Scales are survey metres, set per piece in the game.
import {spawnSync} from 'node:child_process'
import {catalogue} from './library.mjs'
import fs from 'node:fs'
const dim=960, width=dim*4,height=dim*3
const diffuse=Buffer.alloc(3*width*height),bump=Buffer.alloc(diffuse.length)
const finish=Buffer.alloc(width*height/4)
function run(args,input=null){
 const o=spawnSync('ffmpeg',['-nostdin','-loglevel','error','-y','-threads','1','-filter_threads','1',...args],
 {input,maxBuffer:48*1024*1024})
 if(o.status!==0)throw Error(o.stderr.toString())
 return o.stdout
}
const read=(name,field,gray=false)=>run(['-i','qa/works/maps/'+name+'_1k_'+field+'.jpg','-vf',
 'scale='+dim+':'+dim+':flags=lanczos, vflip','-pix_fmt',gray?'gray':'rgb24','-f','rawvideo','pipe:1'])
const clamp=(x)=>Math.max(0,Math.min(255,Math.round(x)))
const report={}
for(const [layer,name] of catalogue.entries()){
 const col=read(name,'Diffuse'),normal=read(name,'nor_gl'),ao=read(name,'AO',true)
 const depth=read(name,'Displacement',true),r=read(name,'Rough',true)
 const dc=[0,0,0,0,0], hist=new Uint32Array(256)
 for(const n of depth)hist[n]++
 function pct(f){
   let t=f*dim*dim
   for(let i=0;i<256;i++)if((t-=hist[i])<0)return i
   return 255
 }
 const lo=pct(.008),hi=pct(.993)
 const bias=16, scale=223/Math.max(19,hi-lo)
 const left=(layer%4)*dim,top=(layer>>2)*dim
 const begin=((layer>>1)&1)*dim*dim/2+(layer&1)*dim/2
 for(let y=0;y<dim;y++)for(let x=0;x<dim;x++){
   const i=(y*dim+x), k=((y+top)*width+x+left)*3
   for(let j=0;j<3;j++){
     let s=col[3*i+j]*(.538+.462*ao[i]/255)
     diffuse[k+j]=clamp(s)
     dc[j]+=s
   }
   // Preserve a little more than unit slope on rough stone by using the
   // full XY range. Limit high frequency quantisation on gentle bumps.
   const G=(normal[3*i+1]-128), R=(normal[3*i]-128)
   bump[k]=clamp(128+1.58*R)
   bump[k+1]=clamp(128+1.58*G)
   bump[k+2]=clamp(bias+(depth[i]-lo)*scale)
   dc[3]+=bump[k+2]
   dc[4]+=r[i]
   if(!(x&1)&&!(y&1)){
     // Four half-resolution images in each colour channel.
     const a=(layer>>2)
     const s=(r[i]+r[i+dim]+r[i+1]+r[i+dim+1])*.25
     finish[3*(begin+(y>>1)*dim+(x>>1))+a]=clamp(s)
   }
 }
 console.log(layer,name,report[name]=dc.map(x=>+(x/(dim*dim)).toFixed(1)))
}
function write(name,data,w,h,q){
 if(data.length!==w*h*3)throw Error('Atlas layout')
 const path='assets/'+name+'.webp'
 run(['-f','rawvideo','-pix_fmt','rgb24','-s',w+'x'+h,'-i','pipe:0','-frames:v','1','-c:v','libwebp','-quality',String(q),'-compression_level','5',path],data)
 console.log(path,(fs.statSync(path).size/1048576).toFixed(3),'MiB')
}
fs.writeFileSync('qa/works/swatch.json',JSON.stringify(report,null,2))
// Roughness image is a 2x2 arrangement in three channels.
write('foundry',diffuse,width,height,88)
write('toolmark',bump,width,height,89)
write('burnish',finish.subarray(0,3*dim*dim),dim,dim,93)
