import {voices} from './table.js'
import {clip} from './samples.js'

export function instruments(ctx,samples){
 const bank={}
 const tasks=voices()
 if(samples.length!==tasks.length)throw Error('Truncated sound bank')
 for(const [i,v] of tasks.entries()){
   const x=samples[i]
   if(!x?.length||x.length>256000)throw Error('No pressure trace at '+i)
   ;(bank[v.name]??=[]).push(clip(ctx,x))
 }
 return bank
}

export async function stock(ctx){
 if(typeof Worker==='function'&&typeof OUTDOOR_SOURCE==='string'){
   const link=URL.createObjectURL(new Blob([OUTDOOR_SOURCE],{type:'text/javascript'}))
   let worker,timer
   try{
     const raw=await new Promise((resolve,reject)=>{
        worker=new Worker(link,{name:'Meridian lake and sky'})
        timer=setTimeout(()=>reject(Error('worker busy')),12000)
        worker.onmessage=({data})=>resolve(data)
        worker.onerror=e=>{e.preventDefault();reject(e)}
        worker.postMessage(true)
     })
     return instruments(ctx,raw)
   }catch{}
   finally{
     clearTimeout(timer)
     worker?.terminate()
     URL.revokeObjectURL(link)
   }
 }
 const pause=()=>new Promise(resolve=>typeof requestIdleCallback==='function'?
            requestIdleCallback(resolve,{timeout:273}):setTimeout(resolve,0))
 const samples=[]
 for(const {index,create} of voices()){
   await pause()
   samples.push(create(index))
 }
 return instruments(ctx,samples)
}
