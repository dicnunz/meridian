// Each quad receives an independent rectangle. The longest edge goes
// across a shelf. UVs begin and end at texel centres, including charts
// which collapse to a line or to a single sample. Light is bilinear and
// never minified with the adjacent face's chart. No face is rasterised
// twice just because two bricks share an elevation.
import { stride } from './casting.js'
export const atlasSize=3072
export const defaultDensity=18
const densityByRun={
 quay:.52,tiles:1.43,drains:.82,piers:.712,roof:.316,masonry:.943,ties:.63,sashes:.54
}
export const cuts=part=>part.options.net?[part.options.net,...(part.options.extraNets||[])]:[]
export function parcelLight(parts,size=atlasSize,density=defaultDensity,strict=true){
 const bins=Array.from({length:size+1},()=>[])
 const units=[],bolts=[]
 let drapery=0
 let area=0,peak=0
 for(const part of parts){
  if(part.options.custody||part.options.noBake||part.options.glass||part.options.liquid||part.options.animated)continue
  const data=part.data,chart=part.chart
  const square=densityByRun[part.name]||part.options.sampling||1
  const entries=new Uint16Array(part.count*5)
  part.regions=entries
  const cloth=cuts(part)
  for(let cut of cloth)bolts.push([part,cut])
  for(let i=0;i<part.count;i++){
   if(cloth.length&&cloth.some(c=>i>=c.at&&i<c.at+c.nx*c.ny))continue
   const k=i*stride*4
   const x=(data[k]+data[k+2*stride])*.5
   const y=(data[k+1]+data[k+2*stride+1])*.5
   const z=(data[k+2]+data[k+2*stride+2])*.5
   const ny=data[k+4]
   const normalAxis=Math.abs(data[k+4])>.812
   let scale=density*square
   // Below the lip of the old quay most stonework is in the lake.
   // The new curved footbridge is walkable all the way down. Retain
   // tile resolution for the tops of its tapered planks at both ends.
   if(part.name==='gangway'){
     if(y< -2.11)scale*=.237
     else if(ny>.947&&chart[i*2]>1.84)scale=density*densityByRun.tiles
   }else if(y<-.817)scale*=.237
   if(y>9.78&&part.name!=='roof')scale*=.613
   if(y>11.18&&normalAxis&&ny>0.)scale*=.493
   if(part.name==='tiles'&&(ny<.81||y<-.014))scale*=.081
   if(part.name==='masonry'&&(Math.abs(x)>10.87||Math.abs(z)>25.26))scale*=.741
   if(part.name==='drains'&&y<-.157)scale*=.617
   if(part.name==='piers'&&Math.abs(x)>10.74)scale*=.733
   if(part.name==='roof'&&y>12.24&&ny>0.)scale*=.644
   let w=Math.max(1,Math.round(chart[i*2]*scale)+1)
   let h=Math.max(1,Math.round(chart[i*2+1]*scale)+1)
   if(w>size||h>size)throw Error('oversize sheet for '+part.name+' '+w+'x'+h)
   area+=w*h
   const tall=w<h
   const row=tall?w:h
   peak=Math.max(peak,row)
   bins[row].push(units.length)
   units.push({part,i,w,h})
  }
 }
 let y=0,overflow=false
 const shelves=[]
 for(let h=peak;h>=1;h--){
   const b=bins[h]
   if(!b.length)continue
   // Fitting the longest faces first keeps short pieces for the end
   // of a row. Tie-break on the original face, not the host platform.
   b.sort((l,r)=>{
     const a=units[l],b=units[r]
     return Math.max(b.w,b.h)-Math.max(a.w,a.h)||l-r
   })
   for(let item of b){
    const block=units[item]
    const {part,i,w,h:h0}=block
    const rotate=w<h0
    const width=Math.max(w,h0)
    let shelf=null
    for(let j=shelves.length-1;j>=0;j--){
      const s=shelves[j]
      if(s.h>h*1.36+1)break
      if(s.x+width<=size&&(!shelf||shelf.x<s.x))shelf=s
      if(shelf&&shelf.x+width===size)break
    }
    if(!shelf){
      shelf={x:0,y,h};shelves.push(shelf)
      y+=h
      if(y>size)overflow=true
    }
    const x=shelf.x,row=shelf.y
    const out=part.regions
    const ix=i*5
    out[ix]=x;out[ix+1]=row;out[ix+2]=w;out[ix+3]=h0;out[ix+4]=+rotate
    const data=part.data
    for(let j=0;j<4;j++){
     const k=(i*4+j)*stride+12
     const a=j===1||j===2?w-1:0,c=j>1?h0-1:0
     data[k]=(x+(rotate?c:a)+.5)/size
     data[k+1]=(row+(rotate?a:c)+.5)/size
    }
    shelf.x+=width
   }
 }
 // Keep each flexible sheet in a single continuous UV chart. Each
 // quad supplies a centre sample, shared bilinearly across its edges.
 let roll=0,extra=0
 for(let [part,{at,nx,ny}] of bolts){
   if(roll+nx>size){roll=0;y+=extra;extra=0}
   extra=Math.max(extra,ny)
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const f=at+i+j*nx
     part.regions.set([roll+i,y+j,1,1,0],f*5)
     for(let k=0;k<4;k++){
       const u=(4*f+k)*stride+12
       part.data[u]=(roll+Math.max(.5,Math.min(nx-.5,i+(k>=2?1:0))))/size
       part.data[u+1]=(y+Math.max(.5,Math.min(ny-.5,j+(k===1||k===2?1:0))))/size
     }
   }
   area+=nx*ny
   drapery+=nx*ny
   roll+=nx
 }
 y+=extra
 const start=y
 // The indexed tools reuse the same vertices at every detail level.
 // Allocate each vertex one texel, sampled before interpolation.
 let vertices=0,facets=0
 for(const part of parts){
    if(!part.options.custody)continue
    part.first=vertices
    facets+=part.options.levels[0]/3
    for(let k=0;k<part.count;k++){
      const idx=k*stride+12
      part.data[idx]=(vertices%size+.5)/size
      part.data[idx+1]=(start+Math.floor(vertices/size)+.5)/size
      ++vertices
    }
 }
 y+=Math.ceil(vertices/size)
 area+=vertices
 overflow=overflow||y>size
 if(overflow&&strict) throw Error('Light sheet '+size+' needs '+y+' rows at '+density+' /m')
 return {faces:units.length+drapery,vertices,facets,area,rows:y,empty:y*size-area,overflow,size,density}
}
