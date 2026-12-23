import {walkTest} from './foot.js?profiles'
export async function audit(page,opts){
 const profiles=[]
 for(const hz of opts.rates||[24,30,35,50,60,72,90,120,144]){
   for(const from of [0,1]){
     profiles.push([1/hz,1,0,from])
     profiles.push([1/hz,1,1,from])
   }
 }
 const rows=await walkTest(page,false,profiles)
 const failed=rows.filter(x=>!x.ok)
 return {rows,failed,summary:{count:rows.length,total:rows.reduce((s,c)=>s+c.frames,0),failed:failed.length}}
}
