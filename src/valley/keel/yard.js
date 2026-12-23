import {vessel} from './rigging.js'
const moulds=[]
const key=(grade,pattern,raised)=>grade*10+pattern+(raised?0:5)
export function buildHull(grade,pattern,raised){
   const k=key(grade,pattern,raised)
   return moulds[k]??=vessel(grade,pattern,raised)
}
export function castHull(geometry,k){
   // Never swap out a live hull for a duplicate arriving from the worker.
   moulds[k]??=geometry
}
// Build one variant per shipment. An early camera movement can still
// build a missing variant synchronously, including in file-only viewers.
export function* rigBoats(){
   for(let i of [0,1,2,3,4]){
      const parts=[]
      for(let grade of [1,2,3]){
        const moving=true
        parts.push([vessel(grade,i,moving),i===0?null:vessel(grade,i,false),key(grade,i,true)])
      }
      yield parts
   }
}
