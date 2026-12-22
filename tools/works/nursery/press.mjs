// Pack the reoriented albedo, tangents, coverage, roughness and measured
// profiles of the selected blades into one mipmapped texture and one
// small vertex table. Always derive positions from the same UV island.
import {selection,outline,cuts,sheetWidth as W,sheetHeight as H} from './profile.mjs'
import {dir,source,islands,D} from './read.mjs'
import {writeFileSync,copyFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const {floor,round,min,max}=Math
const bank=new Uint8Array(W*H*2*3)
const geom=[]
const quantize=x=>max(0,min(255,round(x)))
function sample(data,c,x,y){
 const i=floor(x),j=floor(y),a=x-i,b=y-j
 const lo=(i+j*D)*3+c,hi=lo+D*3
 return (1-b)*((1-a)*data[lo]+a*data[lo+3])+b*((1-a)*data[hi]+a*data[hi+3])
}
function pack(name,d,spec){
 const id=geom.length
 const {step:n,ox,oy,rows,scan,u,v}=outline(spec,d,id)
 geom.push(Array.from(rows,t=>round(t*1e6)/1e6))
 const texel=i=>3*(ox+(i%n)+(oy+floor(i/n))*W)
 const tagged=new Uint8Array(n*n),queue=new Uint32Array(n*n)
 let count=0
 const half=H*W*3
 for(let i=0;i<queue.length;i++){
    const x=i%n,y=floor(i/n),k=texel(i)
    let p=0,r=0,g=0,b=0,t=0,f=0,gloss=0
    for(let dx of [.25,.75])for(let dy of [.25,.75]){
      const {a,e,mask}=scan(x+dx-.5,y+dy-.5)
      if(!mask)continue
      const nx=sample(d.shell,0,a,e)-127.5,ny=127.5-sample(d.shell,1,a,e)
      t+=-nx*v+ny*u
      f+=nx*u+ny*v
      gloss+=sample(d.detail,1,a,e)
      r+=sample(d.paint,0,a,e)
      g+=sample(d.paint,1,a,e)
      b+=sample(d.paint,2,a,e)
      p++
    }
    if(!p)continue
    bank[k]=quantize(r/p)
    bank[k+1]=quantize(g/p)
    bank[k+2]=quantize(b/p)
    bank[k+half]=quantize(127.5+t/p)
    bank[k+half+1]=quantize(127.5+f/p)
    bank[k+half+2]=quantize(.25*(158*p+.38*gloss))
    tagged[i]=1;queue[count++]=i
 }
 if(count<n*n*.176)throw Error('Empty coverage '+name+' '+id)
 // Extend the surface and valid derivatives beyond the measured edge.
 // Only the coverage plane has a black border.
 for(let j=0;j<count;j++){
   const q=queue[j],x=q%n,src=texel(q)
   for(let z of [q-n,q+n,q-1,q+1]){
      if(z<0||z>=n*n||tagged[z]||Math.abs(z%n-x)>1)continue
      const dest=texel(z)
      bank[dest]=bank[src];bank[dest+1]=bank[src+1];bank[dest+2]=bank[src+2]
      bank[dest+half]=bank[src+half];bank[dest+half+1]=bank[src+half+1]
      tagged[z]=1;queue[count++]=z
   }
 }
}
for(const [name,list,map='Diffuse'] of selection){
 console.log(geom.length,name,map)
 const d=islands(name)
 d.paint=source(name,map)
 d.detail=source(name,'arm')
 d.shell=source(name,'nor_gl')
 for(let spec of list)pack(name,d,spec)
}
if(geom.length!==36||cuts!==32||geom.some(v=>v.length!==136||!v.every(Number.isFinite)))throw Error('Check bed')
const file=dir+'/underleaf.webp'
execFileSync('ffmpeg',['-v','error','-threads','2','-y','-f','rawvideo','-pix_fmt','rgb24',
 '-s',W+'x'+2*H,'-i','-','-c:v','libwebp','-quality','97','-compression_level','6',file],{input:bank})
console.log(statSync(file).size,'bytes of texture')
const code='// Generated from measured leaf contours by tools/works/nursery/press.mjs.\n'+
 'export const contours=new Float32Array([\n'+geom.map(a=>' '+a.join(',')).join(',\n')+'\n])\n'
writeFileSync(dir+'/venation.js',code)
if(process.argv.includes('install')){
 copyFileSync(file,'assets/underleaf.webp')
 copyFileSync(dir+'/venation.js','src/works/venation.js')
}
