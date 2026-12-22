// UV reconstruction from CC0 surface measurements. Use metres for the
// specimen meshes and integer coordinates for the raw texture samples.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
export const dir=process.env.NURSERY||'qa/works/tmp/flora'
export const species={
 prayer:'calathea_orbifolia_01',flame:'anthurium_botany_01',russet:'shrub_04',
 sumac:'searsia_lucida',nettle:'nettle_plant',vinca:'periwinkle_plant',moss:'moss_01'
}
export function source(name,map='Alpha'){
 if(name==='vinca'&&map==='Alpha')map='opacity'
 const file=dir+'/'+species[name]+'-'+map+'-2k.jpg'
 return execFileSync('ffmpeg',['-v','error','-threads','2','-i',file,'-pix_fmt',map==='Alpha'||map==='opacity'?'gray':'rgb24','-f','rawvideo','-'],{maxBuffer:16<<20})
}
export const D=2048,P=266,S=D/P
export function islands(name){
 const a=source(name),groups=[],labels=new Int32Array(a.length),stack=new Int32Array(a.length)
 if(a.length!==D*D)throw Error('Wrong size')
 for(let i=0;i<a.length;i++){
   if(labels[i]||a[i]<136)continue
   let n=1,minX=D,minY=D,maxX=0,maxY=0
   const id=groups.length+1
   stack[0]=i
   labels[i]=id
   for(let k=0;k<n;k++){
     const j=stack[k],x=j%D,y=(j-x)/D
     minX=Math.min(minX,x);maxX=Math.max(maxX,x)
     minY=Math.min(minY,y);maxY=Math.max(maxY,y)
     for(let v of [j-1,j+1,j-D,j+D]){
       if(labels[v]||!(a[v]>=136)||Math.abs(x-v%D)>1)continue
       stack[n++]=v
       labels[v]=id
     }
   }
   groups.push({id,n,minX,minY,maxX,maxY})
 }
 groups.sort((a,b)=>b.n-a.n)
 return {a,groups:groups.filter(g=>g.n>300),labels}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 for(let n of process.argv.slice(2)){
   const {groups}=islands(n)
   console.log(n,groups.slice(0,19).map(({minX,minY,maxX,maxY},i)=>i+'@'+[minX,minY,maxX,maxY].map(v=>Math.round(v/S)).join(',')).join(' '))
 }
}
