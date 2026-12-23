// Cross-check the driven pulley, the collar, the two unequal links,
// the brass weights, and the flexible section of the joiner separately.
import {transform} from './wattTravel.js'
import {belt as B,watt as W} from '../../src/works/wattPlan.js'
import {offset,rates} from '../../src/works/crank.js'
import {stride} from '../../src/works/casting.js'
import {M} from '../../src/works/material.js'
export function strapFaces(parts){
 const data=[]
 for(let m of parts){
    const d=m.data
    for(let i=0;i<d.length;i+=stride){
       if(d[i+11]!==M.belting.id)continue
       for(let k=0;k<stride;k++)data.push(d[i+k])
    }
 }
 return {name:'belting',options:{},data:new Float32Array(data),indices:new Uint16Array()}
}
export function prove(parts,props,dst,n,t,loss,scores){
 const cache=new Map()
 for(let i=0;i<n;i++){
    const q=i*7,p=i*13
    if(parts==='belting'){
       const station=Math.round((props[q+2]+14.4)/9.6)
       const s=(t*rates[station]+offset[station]+Math.PI*.5)*B.R
       const slide=props[q+3]-12*(s%B.L)/B.L
       scores.strap=Math.max(scores.strap,Math.abs(slide-dst[p+9])*B.L/12,Math.abs(dst[p+10]-props[q+4]))
       scores.stitch++
       continue
    }
    const anchor=props[q+6],id=Math.round((anchor+14.4)/9.6),code=-props[q+5]
    const side=props[q]>W.x?1:-1,key=(id*32+code)*2+(side===1)
    if(!cache.has(key))cache.set(key,transform(code,side,id,t,loss))
    const v=cache.get(key)([props[q],props[q+1],props[q+2]-anchor])
    const diff=Math.hypot(v[0]-dst[p],v[1]-dst[p+1],v[2]-dst[p+2]+anchor)
    if(code===12)scores.join=Math.max(scores.join,diff)
    else scores.error=Math.max(scores.error,diff)
    scores.n++
 }
}
