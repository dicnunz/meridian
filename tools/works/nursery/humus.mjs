// Three planes hold four continuous photographic surfaces. Replicate
// the opposite edges into the gutters before building the mip chain.
import {dir} from './read.mjs'
import {execFileSync} from 'node:child_process'
import {copyFileSync,statSync} from 'node:fs'
const keys=['yellow_flower_mulch','concrete_moss','worn_mossy_plasterwall','mossy_rock']
const side=448,step=480,pad=(step-side)/2,size=2*step
const plane=size*size*3
const bank=new Uint8Array(plane*3)
const clamp=t=>Math.max(0,Math.min(255,Math.round(t)))
const feed=(key,map)=>{
 const bytes=execFileSync('ffmpeg',['-v','error','-threads','1','-i',dir+'/'+key+'-'+map+'-1k.jpg',
    '-vf','scale='+side+':'+side+':flags=lanczos,vflip','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:2<<20})
 if(bytes.length!==side*side*3)throw Error(key+' '+map)
 return bytes
}
for(let [j,key] of keys.entries()){
 const albedo=feed(key,'Diffuse')
 const bumps=feed(key,'nor_gl')
 const orm=feed(key,'arm')
 const depth=feed(key,'Displacement')
 const band=depth.filter((a,i)=>!(i%3)).sort()
 const lo=band[Math.round(.012*band.length)],hi=band[Math.round(.988*band.length)]
 const sums=Array(9).fill(0)
 for(let y=0;y<step;y++)for(let x=0;x<step;x++){
   const i=3*((j%2)*step+x+size*((j>>1)*step+y))
   const a=3*((x+side-pad)%side+side*((y+side-pad)%side))
   for(let k=0;k<3;k++)bank[i+k]=clamp(albedo[a+k]*(.649+.351*orm[a]/255))
   for(let k=0;k<2;k++)bank[plane+i+k]=clamp(128+1.534*(bumps[a+k]-128))
   bank[plane+i+2]=clamp(18+(depth[a]-lo)*219/Math.max(66,hi-lo))
   bank[2*plane+i]=orm[a+1]
   bank[2*plane+i+1]=orm[a]
   bank[2*plane+i+2]=clamp(.479*orm[a+1]+.521*orm[a])
   for(let k=0;k<9;k++)sums[k]+=bank[Math.floor(k/3)*plane+i+k%3]
 }
 console.log(key,lo,hi,sums.map(v=>+(v/(step*step)).toFixed(2)).join(' '))
}
const path=dir+'/humus.webp'
execFileSync('ffmpeg',['-v','error','-threads','2','-y','-f','rawvideo','-pix_fmt','rgb24',
 '-s',size+'x'+size*3,'-i','-','-c:v','libwebp','-quality','94','-compression_level','6',path],{input:bank})
console.log(path,statSync(path).size)
if(process.argv.includes('install'))copyFileSync(path,'assets/humus.webp')
