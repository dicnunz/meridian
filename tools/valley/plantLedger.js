// Count leaf triangles and the root envelope represented by each call.
export async function audit(page){
 const rows=await page.evaluate(()=>{
  const a=[]
  for(const o of check.scene.userData.pumphouse.all){
    const g=o.geometry
    const blades=g.attributes.leafRoot
    if(!blades)continue
    const {cut,medium,rungs}=g.userData
    const bounds=[g.boundingBox.min,g.boundingBox.max].flatMap(v=>v.toArray().map(x=>+x.toFixed(2)))
    let min=1e5,max=0,x0=0
    const bins={}
    for(let k=0;k<blades.count;k++){
     const x=blades.getX(k),y=blades.getY(k),z=blades.getZ(k)
     const d=Math.hypot(x-4.53,y-1.72,z-19.42)
     min=Math.min(min,d)
     max=Math.max(max,d)
     if(x<0)x0++
     const bin=[Math.floor(x/5),Math.floor(y/4)].join('/')
     bins[bin]=(bins[bin]||0)+1
    }
    a.push({name:o.name.replace('Waterworks ',''),n:blades.count,bounds,x0,min,max,bins,
      hi:cut/3,mid:medium/3,far:(rungs?.at(-1).count??g.index.count-cut-medium)/3,
      levels:rungs?.map(row=>row.count/3)})
  }
  return a
 })
 return {rows,summary:rows.length}
}
